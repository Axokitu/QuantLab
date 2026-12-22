from fastapi.testclient import TestClient

from app.api.routes import markets
from app.main import app
from app.services.market_provider import MarketProviderError, fetch_market_history

client = TestClient(app)


def test_market_history_rejects_invalid_symbol_before_network_call() -> None:
    try:
        fetch_market_history("AAPL;DROP TABLE", "1y")
    except MarketProviderError as exc:
        assert "ticker symbol" in str(exc)
    else:
        raise AssertionError("Invalid ticker should be rejected")


def test_market_history_endpoint_returns_provider_data(monkeypatch) -> None:
    expected = {
        "data_status": "provider",
        "provider": "Yahoo Finance via yfinance",
        "symbol": "AAPL",
        "observations": 2,
        "prices": [
            {"date": "2025-01-02", "close": 100.0},
            {"date": "2025-01-03", "close": 101.0},
        ],
    }

    def fake_fetch(symbol: str, period: str) -> dict:
        assert symbol == "AAPL"
        assert period == "1y"
        return expected

    monkeypatch.setattr(markets, "fetch_market_history", fake_fetch)
    response = client.get("/api/v1/markets/history", params={"symbol": "AAPL", "period": "1y"})
    assert response.status_code == 200
    assert response.json() == expected


def test_market_history_endpoint_reports_provider_errors(monkeypatch) -> None:
    def fake_fetch(symbol: str, period: str) -> dict:
        raise MarketProviderError("No daily history found.")

    monkeypatch.setattr(markets, "fetch_market_history", fake_fetch)
    response = client.get("/api/v1/markets/history", params={"symbol": "UNKNOWN", "period": "1y"})
    assert response.status_code == 422
