"""Pure mathematical functions for historical price series."""

from __future__ import annotations

import math


def calculate_returns(prices: list[float]) -> tuple[list[float], list[float]]:
    """Return simple and logarithmic returns for consecutive positive prices."""
    if len(prices) < 2:
        return [], []
    if any(not math.isfinite(price) or price <= 0 for price in prices):
        raise ValueError("Prices must be finite and strictly positive.")

    simple = [(current / previous) - 1.0 for previous, current in zip(prices, prices[1:])]
    logarithmic = [math.log(current / previous) for previous, current in zip(prices, prices[1:])]
    return simple, logarithmic


def annualized_volatility(log_returns: list[float], periods_per_year: int = 252) -> float | None:
    """Sample standard deviation of log returns, annualized using sqrt(periods/year)."""
    if periods_per_year <= 0:
        raise ValueError("periods_per_year must be positive.")
    if len(log_returns) < 2:
        return None
    mean = sum(log_returns) / len(log_returns)
    variance = sum((value - mean) ** 2 for value in log_returns) / (len(log_returns) - 1)
    return math.sqrt(variance * periods_per_year)
