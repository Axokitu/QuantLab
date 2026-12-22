"""External daily market data provider adapter.

Yahoo Finance access through yfinance is intended for personal research use.
The adapter is isolated so a documented/licensed provider can replace it later.
"""
from __future__ import annotations

import re
from typing import Any

from app.quant.returns import annualized_volatility, calculate_returns

ALLOWED_PERIODS = {"1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "max"}
SYMBOL_PATTERN = re.compile(r"^[A-Za-z0-9.^=_-]{1,24}$")


class MarketProviderError(ValueError):
    """Raised when an external market-data request cannot be fulfilled."""


def fetch_market_history(symbol: str, period: str = "1y") -> dict[str, Any]:
    clean_symbol = symbol.strip().upper()
    if not SYMBOL_PATTERN.fullmatch(clean_symbol):
        raise MarketProviderError("Enter a valid ticker symbol, for example AAPL or AIR.PA.")
    if period not in ALLOWED_PERIODS:
        raise MarketProviderError("Unsupported history period.")

    try:
        import yfinance as yf

        history = yf.Ticker(clean_symbol).history(
            period=period,
            interval="1d",
            auto_adjust=True,
            actions=False,
            raise_errors=True,
        )
    except Exception as exc:
        raise MarketProviderError(
            "The market-data provider could not be reached. Please retry later."
        ) from exc

    if history is None or history.empty or "Close" not in history:
        raise MarketProviderError(
            f"No daily price history was found for '{clean_symbol}'. Check the ticker symbol."
        )

    rows: list[tuple[str, float]] = []
    for timestamp, value in history["Close"].dropna().items():
        price = float(value)
        if price <= 0:
            continue
        rows.append((timestamp.date().isoformat(), price))

    if len(rows) < 2:
        raise MarketProviderError("The provider returned fewer than two valid daily prices.")

    prices = [row[1] for row in rows]
    simple, logarithmic = calculate_returns(prices)
    return {
        "data_status": "provider",
        "provider": "Yahoo Finance via yfinance",
        "price_basis": "auto-adjusted daily close",
        "symbol": clean_symbol,
        "observations": len(rows),
        "start_date": rows[0][0],
        "end_date": rows[-1][0],
        "first_close": prices[0],
        "last_close": prices[-1],
        "total_return": prices[-1] / prices[0] - 1.0,
        "annualized_volatility": annualized_volatility(logarithmic),
        "annualization_periods": 252,
        "prices": [{"date": row[0], "close": row[1]} for row in rows],
        "returns": [
            {
                "date": rows[index + 1][0],
                "simple": simple[index],
                "logarithmic": logarithmic[index],
            }
            for index in range(len(simple))
        ],
        "methodology": {
            "simple_return": "P_t / P_(t-1) - 1",
            "log_return": "ln(P_t / P_(t-1))",
            "volatility": "sample standard deviation of daily log returns × sqrt(252)",
        },
    }
