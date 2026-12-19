from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db
from models import Dish, Restaurant
from schemas import DishCreate, RestaurantCreate, RestaurantResponse, RestaurantUpdate

router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])


def compute_restaurant_rating(dishes: list[Dish] | list[DishCreate]) -> int | None:
    ratings = [d.rating for d in dishes if d.rating is not None]
    if not ratings:
        return None
    return round(sum(ratings) / len(ratings))


def normalize_restaurant_name(name: str) -> str:
    return " ".join(name.casefold().split())


def merge_cuisines(existing: str, incoming: str) -> str:
    cuisines: list[str] = []
    seen: set[str] = set()

    for cuisine in (existing, incoming):
        for item in cuisine.split(","):
            normalized = " ".join(item.split())
            key = normalized.casefold()
            if normalized and key not in seen:
                cuisines.append(normalized)
                seen.add(key)

    return ", ".join(cuisines)


@router.get("", response_model=list[RestaurantResponse])
async def list_restaurants(
    favorite: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[Restaurant]:
    stmt = select(Restaurant).order_by(Restaurant.id)

    if favorite is not None:
        stmt = stmt.where(Restaurant.is_favorite.is_(favorite))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Restaurant.name.ilike(pattern),
                Restaurant.cuisine.ilike(pattern),
            )
        )

    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
async def get_restaurant(
    restaurant_id: int,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    restaurant = await db.get(Restaurant, restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant


@router.post("", response_model=RestaurantResponse, status_code=status.HTTP_201_CREATED)
async def create_restaurant(
    payload: RestaurantCreate,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    result = await db.execute(select(Restaurant))
    restaurants = result.scalars().all()
    normalized_name = normalize_restaurant_name(payload.name)
    restaurant = next(
        (
            candidate
            for candidate in restaurants
            if normalize_restaurant_name(candidate.name) == normalized_name
        ),
        None,
    )

    if restaurant:
        restaurant.cuisine = merge_cuisines(restaurant.cuisine, payload.cuisine)
        restaurant.dishes.extend(
            Dish(name=dish.name, rating=dish.rating, comment=dish.comment)
            for dish in payload.dishes
        )
        restaurant.is_favorite = restaurant.is_favorite or payload.is_favorite
        combined_rating = compute_restaurant_rating(restaurant.dishes)
        if combined_rating is not None:
            restaurant.rating = combined_rating
        elif payload.rating is not None:
            restaurant.rating = payload.rating
        if response is not None:
            response.status_code = status.HTTP_200_OK
    else:
        dish_models = [
            Dish(name=dish.name, rating=dish.rating, comment=dish.comment)
            for dish in payload.dishes
        ]
        computed_rating = compute_restaurant_rating(payload.dishes)
        restaurant = Restaurant(
            name=payload.name,
            cuisine=payload.cuisine,
            rating=computed_rating if computed_rating is not None else payload.rating,
            is_favorite=payload.is_favorite,
            dishes=dish_models,
        )
        db.add(restaurant)

    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Restaurant could not be created") from exc
    await db.refresh(restaurant)
    return restaurant


@router.patch("/{restaurant_id}", response_model=RestaurantResponse)
async def update_restaurant(
    restaurant_id: int,
    payload: RestaurantUpdate,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    restaurant = await db.get(Restaurant, restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    updates = payload.model_dump(exclude_unset=True)
    if "dishes" in updates and updates["dishes"] is not None:
        new_dishes = [
            Dish(name=d["name"], rating=d["rating"], comment=d["comment"])
            for d in updates.pop("dishes")
        ]
        restaurant.dishes = new_dishes
        restaurant.rating = compute_restaurant_rating(new_dishes)

    for field, value in updates.items():
        setattr(restaurant, field, value)

    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Restaurant could not be updated") from exc
    await db.refresh(restaurant)
    return restaurant


@router.delete("/{restaurant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_restaurant(
    restaurant_id: int,
    db: AsyncSession = Depends(get_db),
) -> None:
    restaurant = await db.get(Restaurant, restaurant_id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    await db.delete(restaurant)
    await db.commit()