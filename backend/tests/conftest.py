import os
from collections.abc import Iterator
from pathlib import Path

import pytest

from app.core.config import get_settings


@pytest.fixture
def isolated_settings(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Iterator[None]:
    """Use an empty working directory and isolate LAB settings for one test."""
    monkeypatch.chdir(tmp_path)
    for name in tuple(os.environ):
        if name.upper().startswith("LAB_"):
            monkeypatch.delenv(name, raising=False)

    get_settings.cache_clear()
    try:
        yield
    finally:
        get_settings.cache_clear()
