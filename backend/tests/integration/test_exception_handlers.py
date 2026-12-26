import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.exceptions import ConflictError, ResourceNotFoundError
from app.main import create_app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.usefixtures("isolated_settings"),
]


@pytest.fixture
def app() -> FastAPI:
    application = create_app(Settings(environment="test", debug=False))

    @application.get("/test/not-found")
    def not_found() -> None:
        raise ResourceNotFoundError("Internal resource identifier")

    @application.get("/test/conflict")
    def conflict() -> None:
        raise ConflictError("Internal conflict details")

    @application.get("/test/unexpected")
    def unexpected() -> None:
        raise RuntimeError("Internal implementation details")

    @application.get("/test/items/{item_id}")
    def item(item_id: int) -> dict[str, int]:
        return {"id": item_id}

    @application.get("/test/protected")
    def protected() -> None:
        raise HTTPException(
            status_code=401,
            detail="Unauthorized",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return application


@pytest.mark.parametrize(
    ("path", "expected_status", "expected_detail"),
    [
        ("/test/not-found", 404, "Not found"),
        ("/test/conflict", 409, "Conflict"),
        ("/missing", 404, "Not Found"),
    ],
)
def test_expected_errors(
    app: FastAPI,
    path: str,
    expected_status: int,
    expected_detail: str,
) -> None:
    with TestClient(app) as client:
        response = client.get(path)

    assert response.status_code == expected_status
    assert response.json() == {"detail": expected_detail}


def test_unexpected_error_does_not_expose_details(
    app: FastAPI,
) -> None:
    with TestClient(
        app,
        raise_server_exceptions=False,
    ) as client:
        response = client.get("/test/unexpected")

    assert response.status_code == 500
    assert response.json() == {
        "detail": "Internal server error",
    }


def test_request_validation_is_preserved(
    app: FastAPI,
) -> None:
    with TestClient(app) as client:
        response = client.get("/test/items/not-an-integer")

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == [
        "path",
        "item_id",
    ]


def test_http_exception_headers_are_preserved(
    app: FastAPI,
) -> None:
    with TestClient(app) as client:
        response = client.get("/test/protected")

    assert response.status_code == 401
    assert response.json() == {"detail": "Unauthorized"}
    assert response.headers["WWW-Authenticate"] == "Bearer"
