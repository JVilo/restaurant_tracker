from pydantic import BaseModel, ConfigDict, Field, field_validator


def validate_restaurant_name(value: str | None) -> str | None:
    if value is None:
        return None
    name = value.strip()
    if len(name) < 2:
        raise ValueError("Restaurant name must contain at least 2 characters")
    if not any(char.isalnum() for char in name):
        raise ValueError("Restaurant name must contain at least one letter or number")
    return name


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
    name: str = Field(..., max_length=120)
    cuisine: str = Field(default="", max_length=80)
    rating: int | None = Field(default=None, ge=1, le=5)
    is_favorite: bool = False
    dishes: list[DishCreate] = Field(default_factory=list)

    _validate_name = field_validator("name")(validate_restaurant_name)

    @field_validator("cuisine")
    @classmethod
    def normalize_cuisine(cls, value: str) -> str:
        return value.strip()


class RestaurantUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    cuisine: str | None = Field(default=None, max_length=80)
    rating: int | None = Field(default=None, ge=1, le=5)
    is_favorite: bool | None = None
    dishes: list[DishCreate] | None = None

    _validate_name = field_validator("name")(validate_restaurant_name)

    @field_validator("cuisine")
    @classmethod
    def normalize_cuisine(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None


class RestaurantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    cuisine: str
    rating: int | None
    is_favorite: bool
    dishes: list[DishResponse]