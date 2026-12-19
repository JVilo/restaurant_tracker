import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_restaurant_with_only_name(client: AsyncClient) -> None:
    response = await client.post("/api/restaurants", json={"name": "  Cafe  "})

    assert response.status_code == 201
    assert response.json() == {
        "id": 1,
        "name": "Cafe",
        "cuisine": "",
        "rating": None,
        "is_favorite": False,
        "dishes": [],
    }


@pytest.mark.asyncio
async def test_create_merges_same_restaurant_and_appends_dishes(client: AsyncClient) -> None:
    first_response = await client.post(
        "/api/restaurants",
        json={
            "name": "Noodle House",
            "cuisine": "Japanese",
            "dishes": [{"name": "Ramen", "rating": 4, "comment": "Good"}],
        },
    )
    existing_id = first_response.json()["id"]

    second_response = await client.post(
        "/api/restaurants",
        json={
            "name": "  noodle   house  ",
            "cuisine": "Japanese, Korean, JAPANESE",
            "dishes": [{"name": "Ramen", "rating": 2, "comment": "Less good this time"}],
        },
    )
    list_response = await client.get("/api/restaurants")

    assert second_response.status_code == 200
    assert second_response.json()["id"] == existing_id
    assert second_response.json()["name"] == "Noodle House"
    assert second_response.json()["cuisine"] == "Japanese, Korean"
    assert second_response.json()["rating"] == 3
    assert [dish["name"] for dish in second_response.json()["dishes"]] == ["Ramen", "Ramen"]
    assert len(list_response.json()) == 1


@pytest.mark.parametrize(
    ("name", "message"),
    [
        ("A", "at least 2 characters"),
        ("   ", "at least 2 characters"),
        ("---", "at least one letter or number"),
    ],
)
@pytest.mark.asyncio
async def test_create_rejects_invalid_name(
    client: AsyncClient,
    name: str,
    message: str,
) -> None:
    response = await client.post("/api/restaurants", json={"name": name})

    assert response.status_code == 422
    assert message in response.json()["detail"]


@pytest.mark.asyncio
async def test_delete_restaurant(client: AsyncClient) -> None:
    create_response = await client.post("/api/restaurants", json={"name": "Noodle House"})
    restaurant_id = create_response.json()["id"]

    delete_response = await client.delete(f"/api/restaurants/{restaurant_id}")
    list_response = await client.get("/api/restaurants")

    assert delete_response.status_code == 204
    assert delete_response.content == b""
    assert list_response.status_code == 200
    assert list_response.json() == []


@pytest.mark.asyncio
async def test_delete_missing_restaurant_returns_not_found(client: AsyncClient) -> None:
    response = await client.delete("/api/restaurants/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Restaurant not found"}


@pytest.mark.asyncio
async def test_get_restaurant_includes_dishes(client: AsyncClient) -> None:
    create_response = await client.post(
        "/api/restaurants",
        json={
            "name": "Noodle House",
            "dishes": [{"name": "Mushroom noodles", "rating": 5, "comment": "Excellent"}],
        },
    )
    restaurant_id = create_response.json()["id"]

    response = await client.get(f"/api/restaurants/{restaurant_id}")

    assert response.status_code == 200
    assert response.json()["dishes"] == [
        {"id": 1, "name": "Mushroom noodles", "rating": 5, "comment": "Excellent"}
    ]


@pytest.mark.asyncio
async def test_get_missing_restaurant_returns_not_found(client: AsyncClient) -> None:
    response = await client.get("/api/restaurants/999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Restaurant not found"}
