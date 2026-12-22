# QuantLab

QuantLab is an open-source quantitative finance research workspace. The initial scaffold contains a React + TypeScript frontend and a Python + FastAPI backend.

> **Important:** The initial dashboard uses illustrative sample data only. It is not live market data and must not be used to make financial decisions.

## Requirements

- Python 3.11+
- Node.js 20+
- npm

## Run locally

### 1. Backend

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

The API is available at http://127.0.0.1:8000 and its docs at http://127.0.0.1:8000/docs.

### 2. Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally http://localhost:5173).

## Direct market data

The **Markets** workspace retrieves daily historical prices from Yahoo Finance through the
community-maintained `yfinance` Python package. Enter a ticker symbol (for example
`AAPL`, `AIR.PA`, `^FCHI`) and select a history period. No CSV or API key is required.
The returned history uses auto-adjusted daily closing prices. The Multi-Asset Analytics panel compares 2–8 tickers, aligns them on common trading dates, rebases each price series to 100, and calculates a Pearson correlation matrix from aligned daily simple returns. Comparisons require at least three common price dates.

Important provider limitations: `yfinance` is not affiliated with or endorsed by Yahoo,
uses publicly available endpoints that may change, and its maintainers state that Yahoo
Finance data access is intended for personal use. Check Yahoo's terms before any reuse or
redistribution. The provider may throttle requests or be temporarily unavailable.

## Market data import

Open **Markets** in the application and import a CSV containing one asset's historical closing prices.

Required columns:
- `date`: ISO date, for example `2025-01-02`
- `close`: strictly positive closing price

Optional column:
- `symbol`: asset identifier (defaults to `ASSET`)

Example:

```csv
date,close,symbol
2025-01-02,100.00,ABC
2025-01-03,101.50,ABC
2025-01-06,99.80,ABC
```

The optional CSV importer accepts up to 20,000 observations and 2 MiB per file. It sorts rows by date,
rejects duplicate dates, and analyzes one asset per file. It calculates simple returns,
logarithmic returns, total period return, and annualized volatility using the sample
standard deviation of daily log returns multiplied by `sqrt(252)`. The annualization
assumes daily trading observations.

Imports are analyzed in memory only; they are not yet saved to a database. The application
does not fetch live market prices.

### Run backend tests

From the `backend` directory, with the virtual environment activated:

```powershell
pytest
```

## Project structure

```text
quantlab/
├── backend/
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── quant/
│   │   │   ├── analytics/
│   │   │   ├── portfolio/
│   │   │   ├── backtesting/
│   │   │   └── simulation/
│   │   └── main.py
│   ├── tests/
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
└── docs/
```

## Development principles

- Keep quantitative calculations independent from HTTP and UI code.
- Document formulas, assumptions, units, and annualization conventions.
- Add deterministic tests for mathematical functions.
- Clearly distinguish historical observations, estimates, and simulations.
- Never silently substitute missing or adjusted data.
- No live trading or order execution is part of this project.

## License

MIT. See [LICENSE](LICENSE).
