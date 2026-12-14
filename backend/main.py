from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Restaurant Tracker")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DishItem(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    comment: str = Field(default="", max_length=300)


class RestaurantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    cuisine: str = Field(..., min_length=1, max_length=80)
    location: str = Field(default="", max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str = Field(default="", max_length=500)
    is_favorite: bool = False
    dishes: list[DishItem] = Field(default_factory=list)


class RestaurantUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    cuisine: str | None = Field(default=None, min_length=1, max_length=80)
    location: str | None = Field(default=None, max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str | None = Field(default=None, max_length=500)
    is_favorite: bool | None = None
    dishes: list[DishItem] | None = None


class RestaurantResponse(RestaurantCreate):
    id: int


restaurants_db: list[RestaurantResponse] = [
    RestaurantResponse(
        id=1,
        name="Pasta Corner",
        cuisine="Italian",
        location="City Center",
        rating=5,
        notes="Cozy spot, great service",
        is_favorite=True,
        dishes=[
            DishItem(
                name="Tagliatelle al Ragù",
                rating=5,
                comment="Fresh homemade pasta and rich sauce",
            )
        ],
    )
]
next_id = 2


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": "restaurant_tracker"}


@app.get("/api/restaurants", response_model=list[RestaurantResponse])
def list_restaurants(
    favorite: bool | None = Query(default=None),
    search: str | None = Query(default=None),
) -> list[RestaurantResponse]:
    items = restaurants_db

    if favorite is not None:
        items = [r for r in items if r.is_favorite is favorite]

    if search:
        term = search.strip().lower()
        items = [
            r
            for r in items
            if term in r.name.lower()
            or term in r.cuisine.lower()
            or term in r.location.lower()
        ]

    return items


@app.post(
    "/api/restaurants",
    response_model=RestaurantResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_restaurant(payload: RestaurantCreate) -> RestaurantResponse:
    global next_id
    created = RestaurantResponse(id=next_id, **payload.model_dump())
    next_id += 1
    restaurants_db.append(created)
    return created


@app.patch("/api/restaurants/{restaurant_id}", response_model=RestaurantResponse)
def update_restaurant(
    restaurant_id: int, payload: RestaurantUpdate
) -> RestaurantResponse:
    for index, existing in enumerate(restaurants_db):
        if existing.id == restaurant_id:
            updates = payload.model_dump(exclude_unset=True)
            updated = existing.model_copy(update=updates)
            restaurants_db[index] = updated
            return updated
    raise HTTPException(status_code=404, detail="Restaurant not found")


@app.delete(
    "/api/restaurants/{restaurant_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_restaurant(restaurant_id: int) -> None:
    for index, existing in enumerate(restaurants_db):
        if existing.id == restaurant_id:
            restaurants_db.pop(index)
            return
    raise HTTPException(status_code=404, detail="Restaurant not found")