import { useState, type FormEvent } from "react";
import { GitCompareArrows, LoaderCircle } from "lucide-react";
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { compareMarketHistory } from "../services/api";
import type { MultiAssetAnalysis } from "../services/api";

const COLORS = ["#829bff", "#53cda0", "#e5a65c", "#c39aef", "#e58d9a", "#55c4d8", "#c6d16e", "#d5a58b"];
const pct = (value: number) => `${(value * 100).toFixed(2)}%`;
const price = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

export default function MultiAssetAnalytics() {
  const [input, setInput] = useState("AAPL, MSFT, NVDA");
  const [period, setPeriod] = useState("1y");
  const [result, setResult] = useState<MultiAssetAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function runComparison(event: FormEvent) {
    event.preventDefault();
    const symbols = [...new Set(input.split(",").map(value => value.trim().toUpperCase()).filter(Boolean))];
    if (symbols.length < 2) {
      setError("Enter at least two different ticker symbols, separated by commas.");
      setResult(null);
      return;
    }
    if (symbols.length > 8) {
      setError("Compare up to 8 assets at a time.");
      setResult(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await compareMarketHistory(symbols, period));
    } catch (reason) {
      setResult(null);
      setError(reason instanceof Error ? reason.message : "Unable to compare these assets.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="multi-asset-section">
      <div className="multi-asset-heading">
        <div>
          <div className="eyebrow"><GitCompareArrows size={13}/> CROSS-ASSET RESEARCH</div>
          <h2>Multi-Asset Analytics</h2>
          <p>Compare normalized performance and study relationships between daily returns.</p>
        </div>
      </div>

      <form className="market-search-panel" onSubmit={runComparison}>
        <div className="market-search-title"><GitCompareArrows size={17}/><strong>Compare instruments</strong><span>2–8 ASSETS</span></div>
        <div className="market-search-controls">
          <label className="market-symbol-field"><span>Ticker symbols · comma-separated</span><input value={input} onChange={event => setInput(event.target.value)} placeholder="AAPL, MSFT, AIR.PA" /></label>
          <label className="market-period-field"><span>History</span><select value={period} onChange={event => setPeriod(event.target.value)}><option value="3mo">3 months</option><option value="6mo">6 months</option><option value="1y">1 year</option><option value="2y">2 years</option><option value="5y">5 years</option><option value="10y">10 years</option></select></label>
          <button className="market-upload market-search-button" type="submit" disabled={loading || !input.trim()}>{loading ? <LoaderCircle size={15} className="spin"/> : <GitCompareArrows size={15}/>} {loading ? "Comparing…" : "Compare assets"}</button>
        </div>
        <p className="market-hint">All assets are aligned on common trading dates. Prices are rebased to 100 at the start of the common period.</p>
      </form>

      {error && <div className="market-error" role="alert">{error}</div>}
      {!result && !loading && !error && <div className="multi-asset-empty">Enter at least two symbols to generate a comparative analysis and correlation matrix.</div>}
      {loading && <div className="multi-asset-empty">Retrieving histories and aligning trading dates…</div>}

      {result && <>
        <div className="multi-asset-result-meta">{result.symbols.join(" · ")} <span>{result.start_date} — {result.end_date} · {result.observations} common observations</span></div>
        <div className="multi-asset-chart">
          <div className="market-chart-head"><div><div className="panel-kicker">RELATIVE PERFORMANCE</div><h2>Indexed price history</h2><p>Starting value = 100 · auto-adjusted daily closes</p></div></div>
          <ResponsiveContainer width="100%" height="88%">
            <LineChart data={result.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#202a3b" strokeDasharray="3 5" vertical={false}/>
              <XAxis dataKey="date" tick={{ fill: "#718096", fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={35}/>
              <YAxis domain={["auto", "auto"]} tick={{ fill: "#718096", fontSize: 9 }} axisLine={false} tickLine={false} width={48}/>
              <Tooltip contentStyle={{ background: "#111a2b", border: "1px solid #29364b", borderRadius: 9, color: "#e8edf7", fontSize: 11 }} formatter={(value) => [price(Number(value)), "Index"]}/>
              <Legend wrapperStyle={{ fontSize: 10, color: "#aab7cd" }}/>
              {result.symbols.map((symbol, index) => <Line key={symbol} type="monotone" dataKey={symbol} name={symbol} stroke={COLORS[index % COLORS.length]} strokeWidth={2} dot={false} activeDot={{ r: 3 }}/>)}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="multi-asset-table-wrap">
          <div className="multi-asset-table-heading"><div><div className="panel-kicker">ASSET STATISTICS</div><h3>Performance and risk</h3></div></div>
          <table className="multi-asset-table">
            <thead><tr><th>Asset</th><th>Total return</th><th>Annualized volatility</th><th>First close</th><th>Last close</th></tr></thead>
            <tbody>{result.assets.map(asset => <tr key={asset.symbol}><td><strong>{asset.symbol}</strong></td><td className={asset.total_return >= 0 ? "positive" : "negative"}>{pct(asset.total_return)}</td><td>{pct(asset.annualized_volatility)}</td><td>{price(asset.first_close)}</td><td>{price(asset.last_close)}</td></tr>)}</tbody>
          </table>
        </div>

        <div className="multi-asset-table-wrap correlation-wrap">
          <div className="multi-asset-table-heading"><div><div className="panel-kicker">DEPENDENCE STRUCTURE</div><h3>Daily return correlation matrix</h3><p>+1 = move together · 0 = no linear relationship · −1 = move oppositely</p></div></div>
          <div className="correlation-scroll"><table className="correlation-table">
            <thead><tr><th></th>{result.correlation.symbols.map(symbol => <th key={symbol}>{symbol}</th>)}</tr></thead>
            <tbody>{result.correlation.matrix.map((row, rowIndex) => <tr key={result.correlation.symbols[rowIndex]}><th>{result.correlation.symbols[rowIndex]}</th>{row.map((value, colIndex) => <td key={result.correlation.symbols[colIndex]} className={value === null ? "corr-na" : value >= 0.7 ? "corr-high" : value <= -0.7 ? "corr-low" : ""}>{value === null ? "N/A" : value.toFixed(3)}</td>)}</tr>)}</tbody>
          </table></div>
          <p className="market-hint">Correlation is calculated from {result.return_observations} aligned daily simple-return observations. It measures historical linear co-movement, not causation or future behavior.</p>
        </div>
        <div className="market-method"><strong>Methodology</strong><br/>{result.methodology.alignment}. The chart uses {result.methodology.index}. Correlation uses the Pearson coefficient on {result.methodology.returns}.</div>
      </>}
    </section>
  );
}
