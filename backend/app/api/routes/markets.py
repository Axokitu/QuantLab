import asyncio\n\nfrom fastapi import APIRouter, File, HTTPException, Query, UploadFile

from app.services.market_data import MarketDataError, analyze_price_csv\nfrom app.services.market_provider import MarketProviderError, fetch_market_history

router = APIRouter(prefix="/markets", tags=["markets"])
MAX_UPLOAD_BYTES = 2 * 1024 * 1024


@router.post("/analyze-csv")
async def analyze_csv(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a .csv file.")
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="CSV file exceeds the 2 MiB upload limit.")
    try:
        result = analyze_price_csv(raw)
    except MarketDataError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"data_status": "user_import", **result}


@router.get("/history")
async def market_history(
    symbol: str = Query(..., min_length=1, max_length=24),
    period: str = Query("1y"),
) -> dict:
    try:
        return await asyncio.to_thread(fetch_market_history, symbol, period)
    except MarketProviderError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
