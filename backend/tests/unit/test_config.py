import pytest
from pydantic import ValidationError
from pydantic_settings import SettingsConfigDict

from app.core.config import Settings


class IsolatedSettings(Settings):
    """Настройки для тестов: без чтения .env, только окружение и дефолты."""

    model_config = SettingsConfigDict(env_file=None, env_prefix="LAB_")


def test_defaults() -> None:
    settings = IsolatedSettings()
    assert settings.app_name == "LAB API"
    assert settings.app_version == "0.1.0"
    assert settings.environment == "development"
    assert settings.debug is False


def test_reads_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_APP_NAME", "Test API")
    monkeypatch.setenv("LAB_ENVIRONMENT", "test")

    settings = IsolatedSettings()

    assert settings.app_name == "Test API"
    assert settings.environment == "test"


def test_env_bool_coercion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_DEBUG", "true")

    settings = IsolatedSettings()

    assert settings.debug is True


def test_invalid_environment_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_ENVIRONMENT", "staging")

    with pytest.raises(ValidationError):
        IsolatedSettings()
