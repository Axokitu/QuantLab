export type DashboardSummary = {
  data_status: "illustrative" | "live";
  as_of: string;
  tracked_assets: number;
  saved_research: number;
  active_models: number;
  watchlist: { symbol: string; name: string; change_pct: number }[];
  activity: { title: string; detail: string; time: string }[];
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await fetch(`${API_BASE}/dashboard/summary`);
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json() as Promise<DashboardSummary>;
}


export type MarketAnalysis = {
  data_status: "user_import" | "provider";
  provider?: string;
  price_basis?: string;
  symbol: string;
  observations: number;
  start_date: string;
  end_date: string;
  first_close: number;
  last_close: number;
  total_return: number;
  annualized_volatility: number | null;
  annualization_periods: number;
  prices: { date: string; close: number }[];
  returns: { date: string; simple: number; logarithmic: number }[];
  methodology: {
    simple_return: string;
    log_return: string;
    volatility: string;
  };
};

export async function analyzeMarketCsv(file: File): Promise<MarketAnalysis> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_BASE}/markets/analyze-csv`, {
    method: "POST",
    body: form,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail ?? `CSV analysis failed (${response.status})`);
  }
  return payload as MarketAnalysis;
}


export async function fetchMarketHistory(symbol: string, period: string): Promise<MarketAnalysis> {
  const params = new URLSearchParams({ symbol, period });
  const response = await fetch(`${API_BASE}/markets/history?${params.toString()}`);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail ?? `Market data request failed (${response.status})`);
  }
  return payload as MarketAnalysis;
}


export type MultiAssetAnalysis = {
  data_status: "provider";
  provider: string;
  period: string;
  symbols: string[];
  start_date: string;
  end_date: string;
  observations: number;
  return_observations: number;
  assets: {
    symbol: string;
    first_close: number;
    last_close: number;
    total_return: number;
    annualized_volatility: number;
    observations: number;
  }[];
  series: ({ date: string } & Record<string, number | string>)[];
  correlation: { symbols: string[]; matrix: (number | null)[][] };
  methodology: {
    alignment: string;
    index: string;
    returns: string;
    correlation: string;
    volatility: string;
  };
};

export async function compareMarketHistory(symbols: string[], period: string): Promise<MultiAssetAnalysis> {
  const params = new URLSearchParams({ symbols: symbols.join(","), period });
  const response = await fetch(`${API_BASE}/markets/compare?${params.toString()}`);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail ?? `Market comparison failed (${response.status})`);
  }
  return payload as MultiAssetAnalysis;
}


export type PortfolioCandidate = {
  expected_annual_return: number;
  annualized_volatility: number;
  sharpe_ratio: number | null;
  weights: Record<string, number>;
};

export type PortfolioOptimization = {
  data_status: "provider";
  provider: string;
  period: string;
  symbols: string[];
  start_date: string;
  end_date: string;
  observations: number;
  return_observations: number;
  simulations: number;
  risk_free_rate: number;
  annualized_expected_returns: Record<string, number>;
  annualized_covariance: number[][];
  minimum_variance: PortfolioCandidate;
  maximum_sharpe: PortfolioCandidate;
  equal_weight: PortfolioCandidate;
  frontier: { volatility: number; expected_return: number }[];
  scatter: { volatility: number; expected_return: number; sharpe_ratio: number | null }[];
  methodology: Record<string, string>;
};

export async function optimizePortfolio(
  symbols: string[],
  period: string,
  simulations: number,
  riskFreeRate: number,
): Promise<PortfolioOptimization> {
  const response = await fetch(`${API_BASE}/portfolios/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbols, period, simulations, risk_free_rate: riskFreeRate }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail ?? `Portfolio optimization failed (${response.status})`);
  }
  return payload as PortfolioOptimization;
}
