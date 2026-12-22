"""CSV parsing and summary calculations for imported market prices."""

from __future__ import annotations

import csv
import io
import math
from datetime import date
from typing import Any

from app.quant.returns import annualized_volatility, calculate_returns

MAX_ROWS = 20_000


class MarketDataError(ValueError):
    """Raised when an uploaded market-data CSV is invalid."""


def analyze_price_csv(raw: bytes) -> dict[str, Any]:
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise MarketDataError("The CSV must be encoded as UTF-8.") from exc

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise MarketDataError("The CSV is empty or has no header row.")

    columns = {name.strip().lower(): name for name in reader.fieldnames if name}
    if "date" not in columns or "close" not in columns:
        raise MarketDataError("Required columns: date, close. An optional symbol column is supported.")

    rows: list[tuple[date, float, str]] = []
    for line_number, row in enumerate(reader, start=2):
        if len(rows) >= MAX_ROWS:
            raise MarketDataError(f"CSV exceeds the {MAX_ROWS:,}-row limit.")
        raw_date = (row.get(columns["date"]) or "").strip()
        raw_close = (row.get(columns["close"]) or "").strip()
        symbol = (row.get(columns["symbol"]) or "ASSET").strip().upper() if "symbol" in columns else "ASSET"
        try:
            parsed_date = date.fromisoformat(raw_date[:10])
            close = float(raw_close.replace(",", "."))
        except (ValueError, TypeError) as exc:
            raise MarketDataError(f"Invalid date or close value on CSV line {line_number}.") from exc
        if not math.isfinite(close) or close <= 0:
            raise MarketDataError(f"Close prices must be finite and positive (line {line_number}).")
        rows.append((parsed_date, close, symbol or "ASSET"))

    if len(rows) < 2:
        raise MarketDataError("At least two valid price observations are required.")

    rows.sort(key=lambda item: item[0])
    if len({item[0] for item in rows}) != len(rows):
        raise MarketDataError("Duplicate dates are not allowed.")
    symbols = {item[2] for item in rows}
    if len(symbols) != 1:
        raise MarketDataError("Upload one asset per CSV file.")

    prices = [item[1] for item in rows]
    simple, logarithmic = calculate_returns(prices)
    total_return = prices[-1] / prices[0] - 1.0
    volatility = annualized_volatility(logarithmic)

    return {
        "symbol": rows[0][2],
        "observations": len(rows),
        "start_date": rows[0][0].isoformat(),
        "end_date": rows[-1][0].isoformat(),
        "first_close": prices[0],
        "last_close": prices[-1],
        "total_return": total_return,
        "annualized_volatility": volatility,
        "annualization_periods": 252,
        "prices": [{"date": row[0].isoformat(), "close": row[1]} for row in rows],
        "returns": [
            {
                "date": rows[index + 1][0].isoformat(),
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
