from pydantic import BaseModel, ConfigDict, Field


class DishBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    comment: str = Field(default="", max_length=300)


class DishCreate(DishBase):
    pass


class DishResponse(DishBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class RestaurantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    cuisine: str = Field(..., min_length=1, max_length=80)
    location: str = Field(default="", max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str = Field(default="", max_length=500)
    is_favorite: bool = False
    dishes: list[DishCreate] = Field(default_factory=list)


class RestaurantUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    cuisine: str | None = Field(default=None, min_length=1, max_length=80)
    location: str | None = Field(default=None, max_length=120)
    rating: int | None = Field(default=None, ge=1, le=5)
    notes: str | None = Field(default=None, max_length=500)
    is_favorite: bool | None = None
    dishes: list[DishCreate] | None = None


class RestaurantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    cuisine: str
    location: str
    rating: int | None
    notes: str
    is_favorite: bool
    dishes: list[DishResponse]