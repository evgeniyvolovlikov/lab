import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import cast

from fastapi import FastAPI
from sqlalchemy.ext.asyncio import AsyncEngine

from app.core.config import Settings
from app.db.engine import check_database_connection, create_database_engine

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = cast(Settings, app.state.settings)
    engine: AsyncEngine | None = None

    try:
        if settings.environment != "test" or settings.db_password is not None:
            engine = create_database_engine(settings)
            await check_database_connection(engine)
            app.state.db_engine = engine
            logger.info("Database connection established")

        app.state.started = True
        logger.info("Application started")
        yield
    finally:
        app.state.started = False
        app.state.db_engine = None

        if engine is not None:
            await engine.dispose()
            logger.info("Database engine disposed")

        logger.info("Application stopped")
