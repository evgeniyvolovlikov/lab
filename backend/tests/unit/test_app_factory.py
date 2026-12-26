import pytest

from app.core.config import Settings, get_settings
from app.main import create_app

pytestmark = [
    pytest.mark.unit,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_create_app_uses_default_settings() -> None:
    settings = get_settings()
    app = create_app()

    assert app.title == settings.app_name
    assert app.version == settings.app_version
    assert app.debug == settings.debug


def test_create_app_uses_provided_settings() -> None:
    settings = Settings(
        app_name="Test API",
        app_version="2.0.0",
        environment="test",
        debug=True,
    )

    app = create_app(settings)

    assert app.title == "Test API"
    assert app.version == "2.0.0"
    assert app.debug is True


def test_create_app_returns_independent_instances() -> None:
    first = create_app(Settings(app_name="First API"))

    second = create_app(Settings(app_name="Second API"))

    assert first is not second
    assert first.title == "First API"
    assert second.title == "Second API"


def test_create_app_registers_health_endpoint() -> None:
    app = create_app()

    schema = app.openapi()

    assert "/api/health" in schema["paths"]
