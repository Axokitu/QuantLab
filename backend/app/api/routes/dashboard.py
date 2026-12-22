from fastapi import APIRouter

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary")
def dashboard_summary() -> dict:
    # Deliberately illustrative values: no live market feed is connected yet.
    return {
        "data_status": "illustrative",
        "as_of": "Sample workspace",
        "tracked_assets": 8,
        "saved_research": 3,
        "active_models": 2,
        "watchlist": [
            {"symbol": "SPY", "name": "S&P 500 ETF", "change_pct": 0.82},
            {"symbol": "EFA", "name": "Developed Markets ETF", "change_pct": -0.24},
            {"symbol": "AGG", "name": "US Aggregate Bond ETF", "change_pct": 0.11},
            {"symbol": "GLD", "name": "Gold ETF", "change_pct": 0.46},
        ],
        "activity": [
            {"title": "Sample portfolio created", "detail": "Illustrative workspace event", "time": "Today"},
            {"title": "Correlation study saved", "detail": "Illustrative workspace event", "time": "Yesterday"},
            {"title": "Monte Carlo model drafted", "detail": "Illustrative workspace event", "time": "2 days ago"},
        ],
    }
