from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings

pytestmark = [pytest.mark.unit, pytest.mark.usefixtures("isolated_settings")]


def test_defaults() -> None:
    settings = Settings()

    assert settings.app_name == "LAB API"
    assert settings.app_version == "0.1.0"
    assert settings.environment == "development"
    assert settings.debug is False


def test_reads_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_APP_NAME", "Test API")
    monkeypatch.setenv("LAB_ENVIRONMENT", "test")

    settings = Settings()

    assert settings.app_name == "Test API"
    assert settings.environment == "test"


def test_env_bool_coercion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_DEBUG", "true")

    assert Settings().debug is True


def test_invalid_environment_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_ENVIRONMENT", "staging")

    with pytest.raises(ValidationError):
        Settings()


def test_reads_dotenv_and_prioritizes_environment(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / ".env").write_text(
        'LAB_APP_NAME="Тест API"\nLAB_ENVIRONMENT=test\nLAB_DEBUG=true\n',
        encoding="utf-8",
    )
    monkeypatch.setenv("LAB_DEBUG", "false")

    settings = Settings()

    assert settings.app_name == "Тест API"
    assert settings.environment == "test"
    assert settings.debug is False


def test_get_settings_returns_cached_instance() -> None:
    first = get_settings()
    second = get_settings()

    assert isinstance(first, Settings)
    assert first is second
    assert get_settings.cache_info().misses == 1
    assert get_settings.cache_info().hits == 1


def test_get_settings_preserves_cached_values(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_APP_NAME", "First API")
    first = get_settings()

    monkeypatch.setenv("LAB_APP_NAME", "Second API")
    second = get_settings()

    assert first is second
    assert second.app_name == "First API"


def test_get_settings_reloads_after_cache_clear(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_APP_NAME", "First API")
    first = get_settings()

    monkeypatch.setenv("LAB_APP_NAME", "Second API")
    get_settings.cache_clear()
    second = get_settings()

    assert first is not second
    assert second.app_name == "Second API"


def test_get_settings_does_not_cache_validation_error(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LAB_ENVIRONMENT", "staging")

    with pytest.raises(ValidationError):
        get_settings()

    assert get_settings.cache_info().currsize == 0

    monkeypatch.setenv("LAB_ENVIRONMENT", "test")
    assert get_settings().environment == "test"
