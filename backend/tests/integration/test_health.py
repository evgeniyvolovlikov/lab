from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


@pytest.fixture
def client(isolated_settings: None) -> Iterator[TestClient]:
    # Import after environment isolation; the application factory comes in the next step.
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


def test_health_status_code(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200


def test_health_response(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.json() == {"status": "ok", "source": "backend"}


def test_health_content_type(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.headers["content-type"] == "application/json"
