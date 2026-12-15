from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from config.db import get_db
from models import Dish, Restaurant
from schemas import RestaurantCreate, RestaurantResponse, RestaurantUpdate

router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])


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
                Restaurant.location.ilike(pattern),
            )
        )

    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.post("", response_model=RestaurantResponse, status_code=status.HTTP_201_CREATED)
async def create_restaurant(
    payload: RestaurantCreate,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    restaurant = Restaurant(
        name=payload.name,
        cuisine=payload.cuisine,
        location=payload.location,
        rating=payload.rating,
        notes=payload.notes,
        is_favorite=payload.is_favorite,
        dishes=[
            Dish(name=d.name, rating=d.rating, comment=d.comment)
            for d in payload.dishes
        ],
    )
    db.add(restaurant)
    await db.commit()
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
        restaurant.dishes = [
            Dish(name=d["name"], rating=d["rating"], comment=d["comment"])
            for d in updates.pop("dishes")
        ]

    for field, value in updates.items():
        setattr(restaurant, field, value)

    await db.commit()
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