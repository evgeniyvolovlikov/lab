from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_status_code() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200


def test_health_response() -> None:
    response = client.get("/api/health")
    assert response.json() == {"status": "ok", "source": "backend"}


def test_health_content_type() -> None:
    response = client.get("/api/health")
    assert response.headers["content-type"] == "application/json"
