import asyncio

import pytest
from pydantic import SecretStr
from sqlalchemy.ext.asyncio import AsyncEngine

from app.core.config import Settings
from app.db.engine import create_database_engine

pytestmark = [
    pytest.mark.unit,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_create_database_engine() -> None:
    settings = Settings(
        environment="test",
        db_password=SecretStr("test-only-password"),
    )

    engine = create_database_engine(settings)

    try:
        assert isinstance(engine, AsyncEngine)
        assert engine.url.drivername == "postgresql+psycopg"
        assert engine.url.database == "lab"
        assert engine.dialect.is_async
        assert engine.sync_engine.hide_parameters is True
    finally:
        asyncio.run(engine.dispose())
