from fastapi import APIRouter, Depends, HTTPException, Query, status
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


@router.post("", response_model=RestaurantResponse, status_code=status.HTTP_201_CREATED)
async def create_restaurant(
    payload: RestaurantCreate,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    dish_models = [
        Dish(name=d.name, rating=d.rating, comment=d.comment)
        for d in payload.dishes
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