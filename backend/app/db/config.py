from sqlalchemy.engine import URL

from app.core.config import Settings


def build_database_url(settings: Settings) -> URL:
    if settings.db_password is None:
        raise ValueError("Database password is not configured")

    return URL.create(
        drivername="postgresql+psycopg",
        username=settings.db_user,
        password=settings.db_password.get_secret_value(),
        host=settings.db_host,
        port=settings.db_port,
        database=settings.db_name,
    )
