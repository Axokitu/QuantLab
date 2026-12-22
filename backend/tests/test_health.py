from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "quantlab-api"}


def test_dashboard_marks_sample_data_as_illustrative() -> None:
    response = client.get("/api/v1/dashboard/summary")
    assert response.status_code == 200
    assert response.json()["data_status"] == "illustrative"
