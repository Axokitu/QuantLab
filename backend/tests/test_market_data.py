from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.quant.returns import annualized_volatility, calculate_returns

client = TestClient(app)


def test_return_calculations() -> None:
    simple, logarithmic = calculate_returns([100.0, 110.0, 99.0])
    assert simple == [0.1, -0.1]
    assert len(logarithmic) == 2
    assert annualized_volatility(logarithmic) is not None


def test_market_csv_analysis_sorts_dates_and_calculates_metrics() -> None:
    csv = b"date,close,symbol\n2025-01-03,110,ABC\n2025-01-02,100,ABC\n2025-01-06,121,ABC\n"
    response = client.post("/api/v1/markets/analyze-csv", files={"file": ("prices.csv", csv, "text/csv")})
    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "ABC"
    assert data["observations"] == 3
    assert data["prices"][0]["date"] == "2025-01-02"
    assert data["total_return"] == approx(0.21)
    assert len(data["returns"]) == 2


def test_market_csv_rejects_missing_columns() -> None:
    response = client.post(
        "/api/v1/markets/analyze-csv",
        files={"file": ("bad.csv", b"timestamp,value\n2025-01-01,10", "text/csv")},
    )
    assert response.status_code == 422
