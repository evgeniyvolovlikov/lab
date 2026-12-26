import logging

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.usefixtures("isolated_settings"),
]


def test_application_lifecycle_is_logged(
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(
        logging.INFO,
        logger="app.core.lifespan",
    )

    app = create_app(Settings(environment="test"))

    with TestClient(app):
        assert "Application started" in caplog.messages
        assert "Application stopped" not in caplog.messages

    records = [
        (record.levelname, record.getMessage())
        for record in caplog.records
        if record.name == "app.core.lifespan"
    ]

    assert records == [
        ("INFO", "Application started"),
        ("INFO", "Application stopped"),
    ]
