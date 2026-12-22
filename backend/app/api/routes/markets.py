import asyncio

from fastapi import APIRouter, File, HTTPException, Query, UploadFile

from app.quant.multi_asset import analyze_multi_asset_prices
from app.services.market_data import MarketDataError, analyze_price_csv
from app.services.market_provider import MarketProviderError, fetch_market_history

router = APIRouter(prefix="/markets", tags=["markets"])
MAX_UPLOAD_BYTES = 2 * 1024 * 1024
MAX_MULTI_ASSETS = 8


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


@router.get("/compare")
async def compare_market_history(
    symbols: str = Query(..., min_length=3, max_length=240),
    period: str = Query("1y"),
) -> dict:
    requested = [item.strip().upper() for item in symbols.split(",") if item.strip()]
    unique_symbols = list(dict.fromkeys(requested))
    if len(unique_symbols) < 2:
        raise HTTPException(status_code=422, detail="Enter at least two different ticker symbols.")
    if len(unique_symbols) > MAX_MULTI_ASSETS:
        raise HTTPException(
            status_code=422,
            detail=f"A maximum of {MAX_MULTI_ASSETS} assets can be compared at once.",
        )

    results = await asyncio.gather(
        *(asyncio.to_thread(fetch_market_history, symbol, period) for symbol in unique_symbols),
        return_exceptions=True,
    )
    histories: dict[str, list[dict]] = {}
    for symbol, result in zip(unique_symbols, results):
        if isinstance(result, Exception):
            message = str(result) if isinstance(result, MarketProviderError) else "Provider request failed."
            raise HTTPException(status_code=422, detail=f"{symbol}: {message}") from result
        histories[symbol] = result["prices"]

    try:
        return {
            "data_status": "provider",
            "provider": "Yahoo Finance via yfinance",
            "period": period,
            **analyze_multi_asset_prices(histories),
        }
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
