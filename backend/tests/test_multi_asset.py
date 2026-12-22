from fastapi.testclient import TestClient
from pytest import approx

from app.api.routes import markets
from app.main import app
from app.quant.multi_asset import analyze_multi_asset_prices

client = TestClient(app)


def test_multi_asset_alignment_index_and_correlation() -> None:
    result = analyze_multi_asset_prices({
        "AAA": [
            {"date": "2025-01-01", "close": 100},
            {"date": "2025-01-02", "close": 110},
            {"date": "2025-01-03", "close": 99},
            {"date": "2025-01-04", "close": 108.9},
        ],
        "BBB": [
            {"date": "2025-01-01", "close": 50},
            {"date": "2025-01-02", "close": 55},
            {"date": "2025-01-03", "close": 49.5},
            {"date": "2025-01-04", "close": 54.45},
        ],
    })
    assert result["observations"] == 4
    assert result["series"][0]["AAA"] == approx(100)
    assert result["series"][-1]["AAA"] == approx(108.9)
    assert result["correlation"]["matrix"][0][1] == approx(1.0)
    assert result["assets"][0]["total_return"] == approx(0.089)


def test_multi_asset_uses_only_common_dates() -> None:
    result = analyze_multi_asset_prices({
        "AAA": [
            {"date": "2025-01-01", "close": 100},
            {"date": "2025-01-02", "close": 101},
            {"date": "2025-01-03", "close": 102},
            {"date": "2025-01-04", "close": 103},
        ],
        "BBB": [
            {"date": "2025-01-02", "close": 50},
            {"date": "2025-01-03", "close": 51},
            {"date": "2025-01-04", "close": 52},
        ],
    })
    assert result["start_date"] == "2025-01-02"
    assert result["observations"] == 3


def test_multi_asset_requires_two_assets() -> None:
    try:
        analyze_multi_asset_prices({"AAA": [{"date": "2025-01-01", "close": 1}]})
    except ValueError as exc:
        assert "two assets" in str(exc)
    else:
        raise AssertionError("At least two assets should be required")


def test_compare_endpoint_uses_provider_and_returns_analytics(monkeypatch) -> None:
    def fake_fetch(symbol: str, period: str) -> dict:
        multiplier = 1 if symbol == "AAA" else 2
        return {"prices": [
            {"date": "2025-01-01", "close": 100 * multiplier},
            {"date": "2025-01-02", "close": 110 * multiplier},
            {"date": "2025-01-03", "close": 105 * multiplier},
        ]}

    monkeypatch.setattr(markets, "fetch_market_history", fake_fetch)
    response = client.get("/api/v1/markets/compare", params={"symbols": "AAA,BBB", "period": "1y"})
    assert response.status_code == 200
    assert response.json()["symbols"] == ["AAA", "BBB"]
    assert response.json()["observations"] == 3


def test_compare_endpoint_rejects_duplicate_single_asset() -> None:
    response = client.get("/api/v1/markets/compare", params={"symbols": "AAPL,AAPL"})
    assert response.status_code == 422
