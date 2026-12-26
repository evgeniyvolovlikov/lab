from unittest.mock import AsyncMock, MagicMock, Mock

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.ext.asyncio import AsyncEngine

from app.core.config import Settings
from app.main import create_app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_lifespan_without_database_in_test_environment() -> None:
    app = create_app(Settings(environment="test"))

    with TestClient(app):
        assert app.state.started is True
        assert app.state.db_engine is None


def test_lifespan_requires_password_in_development() -> None:
    app = create_app(Settings(environment="development"))

    with pytest.raises(
        ValueError,
        match="Database password is not configured",
    ):
        with TestClient(app):
            pytest.fail("Application should not start")

    assert app.state.started is False
    assert app.state.db_engine is None


def test_lifespan_manages_database_engine(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    engine = MagicMock(spec=AsyncEngine)
    create_engine = Mock(return_value=engine)
    check_connection = AsyncMock()

    monkeypatch.setattr(
        "app.core.lifespan.create_database_engine",
        create_engine,
    )
    monkeypatch.setattr(
        "app.core.lifespan.check_database_connection",
        check_connection,
    )

    settings = Settings(
        environment="test",
        db_password=SecretStr("test-only-password"),
    )

    app = create_app(settings)

    with TestClient(app):
        assert app.state.db_engine is engine
        assert app.state.started is True

        create_engine.assert_called_once_with(settings)
        check_connection.assert_awaited_once_with(engine)
        engine.dispose.assert_not_awaited()

    assert app.state.db_engine is None
    assert app.state.started is False

    engine.dispose.assert_awaited_once_with()


def test_lifespan_disposes_engine_on_connection_failure(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    engine = MagicMock(spec=AsyncEngine)

    check_connection = AsyncMock(
        side_effect=RuntimeError("Database unavailable"),
    )

    monkeypatch.setattr(
        "app.core.lifespan.create_database_engine",
        Mock(return_value=engine),
    )
    monkeypatch.setattr(
        "app.core.lifespan.check_database_connection",
        check_connection,
    )

    settings = Settings(
        environment="test",
        db_password=SecretStr("test-only-password"),
    )

    app = create_app(settings)

    with pytest.raises(RuntimeError, match="Database unavailable"):
        with TestClient(app):
            pytest.fail("Application should not start")

    assert app.state.db_engine is None
    assert app.state.started is False

    engine.dispose.assert_awaited_once_with()
