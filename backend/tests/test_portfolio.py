from pytest import approx

from app.quant.portfolio import optimize_portfolio


def make_histories() -> dict[str, list[dict[str, object]]]:
    histories = {"AAA": [], "BBB": [], "CCC": []}
    prices = {"AAA": 100.0, "BBB": 80.0, "CCC": 120.0}
    changes = {
        "AAA": [0.001, 0.003, -0.002, 0.004, -0.001, 0.002],
        "BBB": [0.002, -0.001, 0.003, -0.002, 0.001, 0.004],
        "CCC": [-0.001, 0.002, 0.001, 0.003, -0.002, 0.001],
    }
    for day in range(90):
        date = f"2025-{day // 28 + 1:02d}-{day % 28 + 1:02d}"
        for symbol in histories:
            change = changes[symbol][day % len(changes[symbol])]
            prices[symbol] *= 1 + change
            histories[symbol].append({"date": date, "close": prices[symbol]})
    return histories


def test_optimizer_returns_valid_long_only_portfolios() -> None:
    result = optimize_portfolio(make_histories(), simulations=1500, seed=7)
    assert result["observations"] == 90
    assert len(result["frontier"]) > 0
    for portfolio_name in ("minimum_variance", "maximum_sharpe", "equal_weight"):
        portfolio = result[portfolio_name]
        assert sum(portfolio["weights"].values()) == approx(1.0)
        assert all(0 <= weight <= 1 for weight in portfolio["weights"].values())
        assert portfolio["annualized_volatility"] >= 0


def test_optimizer_is_deterministic_for_fixed_seed() -> None:
    first = optimize_portfolio(make_histories(), simulations=1200, seed=123)
    second = optimize_portfolio(make_histories(), simulations=1200, seed=123)
    assert first["maximum_sharpe"] == second["maximum_sharpe"]


def test_optimizer_requires_minimum_common_history() -> None:
    short = {"AAA": [{"date": f"2025-01-{day:02d}", "close": 100 + day} for day in range(1, 10)],
             "BBB": [{"date": f"2025-01-{day:02d}", "close": 80 + day} for day in range(1, 10)]}
    try:
        optimize_portfolio(short)
    except ValueError as exc:
        assert "30 common" in str(exc)
    else:
        raise AssertionError("Short histories must be rejected")
