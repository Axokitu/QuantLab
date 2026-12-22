"""Deterministic multi-asset alignment, normalized performance and correlation."""

from __future__ import annotations

import math
from typing import Any


def analyze_multi_asset_prices(
    histories: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    """Align daily closes by date and calculate indexed prices and Pearson correlations."""
    if len(histories) < 2:
        raise ValueError("At least two assets are required.")

    price_maps: dict[str, dict[str, float]] = {}
    for symbol, rows in histories.items():
        prices: dict[str, float] = {}
        for row in rows:
            date = str(row["date"])
            price = float(row["close"])
            if not math.isfinite(price) or price <= 0:
                raise ValueError(f"Invalid price in {symbol}.")
            prices[date] = price
        if len(prices) < 3:
            raise ValueError(f"{symbol} has fewer than three usable observations.")
        price_maps[symbol] = prices

    common_dates = sorted(set.intersection(*(set(values) for values in price_maps.values())))
    if len(common_dates) < 3:
        raise ValueError("Assets do not have enough overlapping dates (at least three required).")

    aligned = {
        symbol: [values[date] for date in common_dates]
        for symbol, values in price_maps.items()
    }
    returns = {
        symbol: [current / previous - 1.0 for previous, current in zip(prices, prices[1:])]
        for symbol, prices in aligned.items()
    }

    def correlation(left: list[float], right: list[float]) -> float | None:
        mean_left = sum(left) / len(left)
        mean_right = sum(right) / len(right)
        centered_left = [value - mean_left for value in left]
        centered_right = [value - mean_right for value in right]
        sum_left = sum(value * value for value in centered_left)
        sum_right = sum(value * value for value in centered_right)
        denominator = math.sqrt(sum_left * sum_right)
        if denominator == 0:
            return None
        return sum(a * b for a, b in zip(centered_left, centered_right)) / denominator

    symbols = list(histories)
    matrix = [
        [1.0 if left == right else correlation(returns[left], returns[right]) for right in symbols]
        for left in symbols
    ]
    series = [
        {
            "date": date,
            **{
                symbol: aligned[symbol][index] / aligned[symbol][0] * 100.0
                for symbol in symbols
            },
        }
        for index, date in enumerate(common_dates)
    ]
    assets = []
    for symbol in symbols:
        prices = aligned[symbol]
        asset_returns = returns[symbol]
        mean = sum(asset_returns) / len(asset_returns)
        variance = sum((value - mean) ** 2 for value in asset_returns) / (len(asset_returns) - 1)
        assets.append({
            "symbol": symbol,
            "first_close": prices[0],
            "last_close": prices[-1],
            "total_return": prices[-1] / prices[0] - 1.0,
            "annualized_volatility": math.sqrt(variance * 252),
            "observations": len(prices),
        })

    return {
        "symbols": symbols,
        "start_date": common_dates[0],
        "end_date": common_dates[-1],
        "observations": len(common_dates),
        "return_observations": len(common_dates) - 1,
        "assets": assets,
        "series": series,
        "correlation": {"symbols": symbols, "matrix": matrix},
        "methodology": {
            "alignment": "Intersection of available daily dates across all selected assets",
            "index": "Close_t / first_close × 100",
            "returns": "P_t / P_(t-1) - 1",
            "correlation": "Pearson correlation of simple returns between consecutive common trading dates",
            "volatility": "Sample standard deviation of daily simple returns × sqrt(252)",
        },
    }
