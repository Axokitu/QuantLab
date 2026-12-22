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
