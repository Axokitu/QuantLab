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
