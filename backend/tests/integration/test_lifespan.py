import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_application_lifespan() -> None:
    app = create_app(Settings(environment="test"))

    assert app.state.started is False

    with TestClient(app) as client:
        assert app.state.started is True
        assert client.get("/api/health").status_code == 200

    assert app.state.started is False


def test_lifespan_is_isolated_between_apps() -> None:
    first = create_app(Settings(environment="test"))
    second = create_app(Settings(environment="test"))

    with TestClient(first):
        assert first.state.started is True
        assert second.state.started is False

        with TestClient(second):
            assert first.state.started is True
            assert second.state.started is True

        assert first.state.started is True
        assert second.state.started is False

    assert first.state.started is False


def test_lifespan_cleanup_on_exception() -> None:
    app = create_app(Settings(environment="test"))

    with pytest.raises(RuntimeError, match="Test error"), TestClient(app):
        assert app.state.started is True
        raise RuntimeError("Test error")

    assert app.state.started is False
