"""Long-only mean-variance portfolio research calculations."""

from __future__ import annotations

import math
from typing import Any

import numpy as np


def optimize_portfolio(
    histories: dict[str, list[dict[str, Any]]],
    *,
    simulations: int = 10000,
    risk_free_rate: float = 0.02,
    seed: int = 42,
) -> dict[str, Any]:
    """Estimate annualized moments and simulate fully-invested long-only portfolios."""
    if len(histories) < 2:
        raise ValueError("At least two assets are required.")
    if len(histories) > 8:
        raise ValueError("A maximum of eight assets is supported.")
    if not 1000 <= simulations <= 50000:
        raise ValueError("Simulation count must be between 1,000 and 50,000.")
    if not math.isfinite(risk_free_rate) or not -0.5 <= risk_free_rate <= 1.0:
        raise ValueError("Risk-free rate must be between -50% and 100%.")

    symbols = list(histories)
    maps: dict[str, dict[str, float]] = {}
    for symbol, rows in histories.items():
        prices: dict[str, float] = {}
        for row in rows:
            date = str(row["date"])
            close = float(row["close"])
            if not math.isfinite(close) or close <= 0:
                raise ValueError(f"Invalid price in {symbol}.")
            prices[date] = close
        maps[symbol] = prices

    common_dates = sorted(set.intersection(*(set(values) for values in maps.values())))
    if len(common_dates) < 30:
        raise ValueError("At least 30 common daily prices are required for optimization.")

    price_matrix = np.array([[maps[symbol][date] for symbol in symbols] for date in common_dates], dtype=float)
    daily_returns = price_matrix[1:] / price_matrix[:-1] - 1.0
    if not np.isfinite(daily_returns).all():
        raise ValueError("Historical returns contain invalid values.")

    expected_returns = daily_returns.mean(axis=0) * 252.0
    covariance = np.cov(daily_returns, rowvar=False, ddof=1) * 252.0
    covariance = np.atleast_2d(covariance)
    if not np.isfinite(covariance).all():
        raise ValueError("Could not estimate a valid covariance matrix.")

    rng = np.random.default_rng(seed)
    weights = rng.dirichlet(np.ones(len(symbols)), size=simulations)
    equal_weight = np.full(len(symbols), 1.0 / len(symbols))
    weights = np.vstack([weights, equal_weight])

    portfolio_returns = weights @ expected_returns
    variances = np.einsum("ij,jk,ik->i", weights, covariance, weights)
    portfolio_volatility = np.sqrt(np.maximum(variances, 0.0))
    sharpe = np.divide(
        portfolio_returns - risk_free_rate,
        portfolio_volatility,
        out=np.full_like(portfolio_returns, -np.inf),
        where=portfolio_volatility > 1e-12,
    )
    min_variance_index = int(np.argmin(portfolio_volatility))
    max_sharpe_index = int(np.argmax(sharpe))

    def pack(index: int) -> dict[str, Any]:
        return {
            "expected_annual_return": float(portfolio_returns[index]),
            "annualized_volatility": float(portfolio_volatility[index]),
            "sharpe_ratio": None if not math.isfinite(float(sharpe[index])) else float(sharpe[index]),
            "weights": {symbol: float(weights[index, i]) for i, symbol in enumerate(symbols)},
        }

    frontier = []
    bins = np.linspace(float(portfolio_volatility.min()), float(portfolio_volatility.max()), 26)
    for lower, upper in zip(bins[:-1], bins[1:]):
        candidates = np.where((portfolio_volatility >= lower) & (portfolio_volatility <= upper))[0]
        if candidates.size:
            best = int(candidates[np.argmax(portfolio_returns[candidates])])
            frontier.append({
                "volatility": float(portfolio_volatility[best]),
                "expected_return": float(portfolio_returns[best]),
            })

    return {
        "symbols": symbols,
        "start_date": common_dates[0],
        "end_date": common_dates[-1],
        "observations": len(common_dates),
        "return_observations": len(daily_returns),
        "simulations": simulations,
        "risk_free_rate": risk_free_rate,
        "annualized_expected_returns": {
            symbol: float(expected_returns[i]) for i, symbol in enumerate(symbols)
        },
        "annualized_covariance": covariance.tolist(),
        "minimum_variance": pack(min_variance_index),
        "maximum_sharpe": pack(max_sharpe_index),
        "equal_weight": pack(len(weights) - 1),
        "frontier": frontier,
        "scatter": [
            {
                "volatility": float(portfolio_volatility[i]),
                "expected_return": float(portfolio_returns[i]),
                "sharpe_ratio": None if not math.isfinite(float(sharpe[i])) else float(sharpe[i]),
            }
            for i in range(min(simulations, 5000))
        ],
        "methodology": {
            "expected_return": "Arithmetic mean of daily simple returns × 252",
            "covariance": "Sample covariance matrix of daily simple returns × 252",
            "constraints": "Long-only weights; each portfolio is fully invested (weights sum to 1)",
            "simulation": "Dirichlet random portfolio sampling; extrema are best portfolios found in the sample",
            "frontier": "Approximate upper envelope of simulated portfolios grouped by volatility",
        },
    }
