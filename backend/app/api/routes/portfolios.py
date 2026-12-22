import asyncio

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.quant.portfolio import optimize_portfolio
from app.services.market_provider import MarketProviderError, fetch_market_history

router = APIRouter(prefix="/portfolios", tags=["portfolios"])


class PortfolioOptimizationRequest(BaseModel):
    symbols: list[str] = Field(min_length=2, max_length=8)
    period: str = "5y"
    simulations: int = Field(default=10000, ge=1000, le=50000)
    risk_free_rate: float = Field(default=0.02, ge=-0.5, le=1.0)


@router.post("/optimize")
async def portfolio_optimization(request: PortfolioOptimizationRequest) -> dict:
    symbols = list(dict.fromkeys(symbol.strip().upper() for symbol in request.symbols if symbol.strip()))
    if len(symbols) < 2:
        raise HTTPException(status_code=422, detail="Enter at least two different ticker symbols.")
    if len(symbols) > 8:
        raise HTTPException(status_code=422, detail="A maximum of eight assets is supported.")

    results = await asyncio.gather(
        *(asyncio.to_thread(fetch_market_history, symbol, request.period) for symbol in symbols),
        return_exceptions=True,
    )
    histories: dict[str, list[dict]] = {}
    for symbol, result in zip(symbols, results):
        if isinstance(result, Exception):
            message = str(result) if isinstance(result, MarketProviderError) else "Provider request failed."
            raise HTTPException(status_code=422, detail=f"{symbol}: {message}") from result
        histories[symbol] = result["prices"]

    try:
        return {
            "data_status": "provider",
            "provider": "Yahoo Finance via yfinance",
            "period": request.period,
            **optimize_portfolio(
                histories,
                simulations=request.simulations,
                risk_free_rate=request.risk_free_rate,
            ),
        }
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
