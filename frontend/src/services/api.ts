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
