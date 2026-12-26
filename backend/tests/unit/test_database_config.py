import pytest
from pydantic import SecretStr, ValidationError

from app.core.config import Settings
from app.db.config import build_database_url

pytestmark = [
    pytest.mark.unit,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_database_defaults() -> None:
    settings = Settings()

    assert settings.db_host == "127.0.0.1"
    assert settings.db_port == 5432
    assert settings.db_name == "lab"
    assert settings.db_user == "lab"
    assert settings.db_password is None


def test_database_settings_from_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("LAB_DB_HOST", "postgres")
    monkeypatch.setenv("LAB_DB_PORT", "5433")
    monkeypatch.setenv("LAB_DB_NAME", "lab_test")
    monkeypatch.setenv("LAB_DB_USER", "lab_test")
    monkeypatch.setenv("LAB_DB_PASSWORD", "test-only-password")

    settings = Settings()

    assert settings.db_host == "postgres"
    assert settings.db_port == 5433
    assert settings.db_name == "lab_test"
    assert settings.db_user == "lab_test"

    assert isinstance(settings.db_password, SecretStr)
    assert settings.db_password.get_secret_value() == "test-only-password"
    assert "test-only-password" not in repr(settings)


@pytest.mark.parametrize("port", ["0", "65536", "invalid"])
def test_invalid_database_port(
    monkeypatch: pytest.MonkeyPatch,
    port: str,
) -> None:
    monkeypatch.setenv("LAB_DB_PORT", port)

    with pytest.raises(ValidationError):
        Settings()


def test_empty_database_password_is_rejected(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("LAB_DB_PASSWORD", "")

    with pytest.raises(ValidationError):
        Settings()


def test_build_database_url() -> None:
    password = "test@password:/?#%"

    settings = Settings(
        db_host="postgres",
        db_port=5433,
        db_name="lab_test",
        db_user="lab_test",
        db_password=SecretStr(password),
    )

    url = build_database_url(settings)

    assert url.drivername == "postgresql+psycopg"
    assert url.host == "postgres"
    assert url.port == 5433
    assert url.database == "lab_test"
    assert url.username == "lab_test"
    assert url.password == password
    assert password not in str(url)
    assert "***" in str(url)


def test_build_database_url_requires_password() -> None:
    with pytest.raises(
        ValueError,
        match="Database password is not configured",
    ):
        build_database_url(Settings())
