# Architecture overview

QuantLab is split into four responsibilities:

1. **Frontend** — presentation, navigation, visualization, and user interactions.
2. **API** — HTTP boundary, request validation, and orchestration.
3. **Quant engine** — deterministic mathematical functions with no dependency on FastAPI or React.
4. **Data layer** — market-data providers, validation, normalization, and persistence.

## Dependency direction

The frontend calls the API. API routes call application services. Services call quant modules and data interfaces. Quant modules must not import API, database, or UI code.

## Initial milestone

The first milestone only provides:
- API health endpoint.
- Dashboard summary endpoint with explicitly illustrative values.
- React dashboard shell.
- Frontend API connectivity indicator.

No live data provider, database, trading integration, or investment recommendation is included yet.


## Market data import (first research module)

The first market-data endpoint accepts one CSV file (maximum 2 MiB / 20,000 observations)
with required `date` and `close` columns and an optional `symbol` column. Dates use
ISO format (`YYYY-MM-DD`). One asset is analyzed per file; rows are sorted by date and
duplicate dates are rejected.

The API returns the ordered price series, simple returns, logarithmic returns, total
period return, and annualized volatility. Volatility uses the sample standard deviation
of daily log returns multiplied by `sqrt(252)`. The 252-period convention assumes
daily trading observations and is disclosed in the response. No market data is fetched
from an external provider, and imports are currently analyzed in memory rather than saved.


## External market-data provider

The Markets API exposes `GET /api/v1/markets/history?symbol=AAPL&period=1y`. The current
adapter retrieves daily history with `yfinance` and uses auto-adjusted close prices.
The adapter is isolated in `app/services/market_provider.py`, separate from the
quantitative return calculations and HTTP route, so the data provider can be replaced
without changing the analytics layer.

The provider is intended for personal research use and is not an official Yahoo Finance
API. Its public endpoints are undocumented and may change or throttle requests. No
intraday or real-time quote claim is made. The optional CSV endpoint remains available
as a fallback. External market data is not persisted yet.


## Multi-asset analytics

The `GET /api/v1/markets/compare?symbols=AAPL,MSFT&period=1y` endpoint retrieves two to eight
daily histories through the provider adapter. It aligns the instruments on the intersection
of available trading dates before computing statistics, so each return pair uses the same
date interval. The quant module `app/quant/multi_asset.py` is deterministic and independent
of the provider and API.

The response includes:
- Indexed price series rebased to 100 on the first common date.
- Per-asset total return and annualized volatility on the common sample.
- A Pearson correlation matrix calculated from aligned daily simple returns.

At least three common price observations are required. A constant return series produces
a null correlation rather than a misleading numeric value. Correlations describe historical
linear co-movement only; they do not imply causation or predict future relationships.


## Portfolio optimization

The `POST /api/v1/portfolios/optimize` endpoint retrieves two to eight daily price histories,
aligns them on common dates, and passes the histories to the provider-independent
`app.quant.portfolio` calculation module.

The first implementation is a long-only, fully-invested Monte Carlo research model:
- Annualized arithmetic mean of daily simple returns (×252).
- Annualized sample covariance matrix of daily simple returns (×252).
- Dirichlet sampling of fully invested non-negative weights.
- Sampled minimum-variance and maximum-Sharpe candidates, plus an equal-weight benchmark.
- Approximate upper-envelope frontier grouped by volatility.

The model requires at least 30 common daily prices and supports 1,000–50,000 simulations.
The extrema are the best candidates found in the random sample; they are not guaranteed
global optima. The plotted frontier is an approximation, not an exact constrained solution.
Results are historical estimates for educational and research use, not forecasts or orders.
