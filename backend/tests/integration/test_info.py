import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.dependencies import get_app_settings
from app.main import create_app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_info_returns_application_settings() -> None:
    app = create_app(
        Settings(
            app_name="Test API",
            app_version="2.0.0",
            environment="test",
        )
    )

    with TestClient(app) as client:
        response = client.get("/api/info")

    assert response.status_code == 200
    assert response.json() == {
        "name": "Test API",
        "version": "2.0.0",
    }


def test_info_uses_overridden_dependency() -> None:
    app = create_app(Settings(app_name="Original API", environment="test"))

    def override_settings() -> Settings:
        return Settings(
            app_name="Mock API",
            app_version="3.0.0",
            environment="test",
        )

    with TestClient(app) as client:
        app.dependency_overrides[get_app_settings] = override_settings

        try:
            response = client.get("/api/info")

            assert response.status_code == 200
            assert response.json() == {
                "name": "Mock API",
                "version": "3.0.0",
            }
            assert app.title == "Original API"
        finally:
            del app.dependency_overrides[get_app_settings]

        response = client.get("/api/info")

        assert response.status_code == 200
        assert response.json()["name"] == "Original API"


def test_dependency_override_is_isolated_between_apps() -> None:
    first = create_app(Settings(app_name="First API", environment="test"))
    second = create_app(Settings(app_name="Second API", environment="test"))

    def override_settings() -> Settings:
        return Settings(app_name="Mock API", environment="test")

    first.dependency_overrides[get_app_settings] = override_settings

    try:
        with TestClient(first) as first_client, TestClient(second) as second_client:
            first_response = first_client.get("/api/info")
            second_response = second_client.get("/api/info")

        assert first_response.status_code == 200
        assert second_response.status_code == 200
        assert first_response.json()["name"] == "Mock API"
        assert second_response.json()["name"] == "Second API"
    finally:
        del first.dependency_overrides[get_app_settings]
