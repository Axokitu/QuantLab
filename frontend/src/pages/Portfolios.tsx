import { useState, type FormEvent } from "react";
import { LoaderCircle, SlidersHorizontal, Target } from "lucide-react";
import {
  CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { optimizePortfolio, type PortfolioOptimization, type PortfolioCandidate } from "../services/api";

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;
const format = (value: number | null) => value === null ? "N/A" : value.toFixed(3);

function Allocation({ title, portfolio, symbols }: { title: string; portfolio: PortfolioCandidate; symbols: string[] }) {
  return <div className="portfolio-allocation">
    <div className="portfolio-card-title">{title}</div>
    <div className="portfolio-allocation-metrics">
      <span>Expected return <strong>{pct(portfolio.expected_annual_return)}</strong></span>
      <span>Volatility <strong>{pct(portfolio.annualized_volatility)}</strong></span>
      <span>Sharpe <strong>{format(portfolio.sharpe_ratio)}</strong></span>
    </div>
    {symbols.map(symbol => <div className="portfolio-weight" key={symbol}>
      <div><span>{symbol}</span><strong>{pct(portfolio.weights[symbol] ?? 0)}</strong></div>
      <div className="portfolio-weight-track"><i style={{ width: `${(portfolio.weights[symbol] ?? 0) * 100}%` }}/></div>
    </div>)}
  </div>;
}

export default function Portfolios() {
  const [symbolsText, setSymbolsText] = useState("AAPL, MSFT, NVDA");
  const [period, setPeriod] = useState("5y");
  const [simulations, setSimulations] = useState("10000");
  const [riskFree, setRiskFree] = useState("2");
  const [result, setResult] = useState<PortfolioOptimization | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function run(event: FormEvent) {
    event.preventDefault();
    const symbols = [...new Set(symbolsText.split(",").map(value => value.trim().toUpperCase()).filter(Boolean))];
    const count = Number(simulations);
    const rate = Number(riskFree) / 100;
    if (symbols.length < 2 || symbols.length > 8) {
      setError("Enter between 2 and 8 different ticker symbols.");
      return;
    }
    if (!Number.isInteger(count) || count < 1000 || count > 50000) {
      setError("Simulation count must be between 1,000 and 50,000.");
      return;
    }
    if (!Number.isFinite(rate) || rate < -0.5 || rate > 1) {
      setError("Risk-free rate must be between -50% and 100%.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await optimizePortfolio(symbols, period, count, rate));
    } catch (reason) {
      setResult(null);
      setError(reason instanceof Error ? reason.message : "Optimization failed.");
    } finally {
      setLoading(false);
    }
  }

  return <section className="portfolio-workspace">
    <div className="eyebrow"><Target size={13}/> MEAN-VARIANCE RESEARCH</div>
    <div className="portfolio-intro"><h2>Portfolio Optimization</h2><p>Explore long-only allocations using historical return and covariance estimates.</p></div>
    <form className="market-search-panel" onSubmit={run}>
      <div className="market-search-title"><SlidersHorizontal size={17}/><strong>Optimization assumptions</strong><span>HISTORICAL MODEL</span></div>
      <div className="portfolio-form-grid">
        <label className="market-symbol-field"><span>Assets · comma-separated (2–8)</span><input value={symbolsText} onChange={event => setSymbolsText(event.target.value)} placeholder="AAPL, MSFT, AIR.PA"/></label>
        <label className="market-period-field"><span>History</span><select value={period} onChange={event => setPeriod(event.target.value)}><option value="1y">1 year</option><option value="2y">2 years</option><option value="5y">5 years</option><option value="10y">10 years</option></select></label>
        <label className="portfolio-number-field"><span>Simulations</span><input type="number" min="1000" max="50000" step="1000" value={simulations} onChange={event => setSimulations(event.target.value)}/></label>
        <label className="portfolio-number-field"><span>Risk-free rate (%)</span><input type="number" min="-50" max="100" step="0.25" value={riskFree} onChange={event => setRiskFree(event.target.value)}/></label>
      </div>
      <button className="market-upload portfolio-run-button" type="submit" disabled={loading}>{loading ? <LoaderCircle size={15} className="spin"/> : <Target size={15}/>} {loading ? "Simulating portfolios…" : "Run optimization"}</button>
      <p className="market-hint">Long-only constraints · fully invested · daily observations · 252 trading days per year. At least 30 common price dates are required.</p>
    </form>

    {error && <div className="market-error" role="alert">{error}</div>}
    {!result && !loading && !error && <div className="multi-asset-empty">Choose assets and assumptions, then run the model to explore simulated portfolio allocations.</div>}
    {loading && <div className="multi-asset-empty">Downloading aligned histories and simulating portfolio weights…</div>}
    {result && <>
      <div className="multi-asset-result-meta">{result.symbols.join(" · ")}<span>{result.start_date} — {result.end_date} · {result.observations} common prices · {result.simulations.toLocaleString("en-US")} portfolios</span></div>
      <div className="portfolio-chart-panel">
        <div className="portfolio-card-title">Simulated risk / return space</div>
        <p className="market-hint">Each point is a randomly generated fully invested allocation. The highlighted frontier is an approximate upper envelope.</p>
        <ResponsiveContainer width="100%" height={330}>
          <ScatterChart margin={{ top: 14, right: 18, bottom: 12, left: 8 }}>
            <CartesianGrid stroke="#202a3b" strokeDasharray="3 5"/>
            <XAxis type="number" dataKey="volatility" name="Volatility" tickFormatter={pct} tick={{ fill: "#8291a8", fontSize: 10 }} axisLine={false} tickLine={false} label={{ value: "Annualized volatility", position: "insideBottom", offset: -6, fill: "#8291a8", fontSize: 10 }}/>
            <YAxis type="number" dataKey="expected_return" name="Expected return" tickFormatter={pct} tick={{ fill: "#8291a8", fontSize: 10 }} axisLine={false} tickLine={false} width={58}/>
            <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#111a2b", border: "1px solid #29364b", borderRadius: 9, color: "#e8edf7", fontSize: 11 }} formatter={(value, name) => [pct(Number(value)), name === "volatility" ? "Volatility" : "Expected return"]}/>
            <Scatter name="Simulated portfolios" data={result.scatter} fill="#7189d9" fillOpacity={0.28} shape="circle"/>
            <Scatter name="Approximate frontier" data={result.frontier} fill="#53cda0" line={{ stroke: "#53cda0", strokeWidth: 2 }} lineType="joint" shape="diamond"/>
            <ReferenceLine x={result.minimum_variance.annualized_volatility} stroke="#e5a65c" strokeDasharray="4 4"/>
          </ScatterChart>
        </ResponsiveContainer>
        <div className="portfolio-legend"><span><i className="legend-dot"/> Simulated portfolios</span><span><i className="legend-frontier"/> Approximate frontier</span><span><i className="legend-min"/> Minimum variance</span></div>
      </div>
      <div className="portfolio-allocation-grid">
        <Allocation title="Minimum variance · sampled" portfolio={result.minimum_variance} symbols={result.symbols}/>
        <Allocation title="Maximum Sharpe · sampled" portfolio={result.maximum_sharpe} symbols={result.symbols}/>
        <Allocation title="Equal-weight benchmark" portfolio={result.equal_weight} symbols={result.symbols}/>
      </div>
      <div className="multi-asset-table-wrap">
        <div className="multi-asset-table-heading"><div><div className="panel-kicker">INPUT ESTIMATES</div><h3>Annualized expected returns</h3></div></div>
        <table className="multi-asset-table"><thead><tr><th>Asset</th><th>Historical estimate</th></tr></thead><tbody>{result.symbols.map(symbol => <tr key={symbol}><td><strong>{symbol}</strong></td><td>{pct(result.annualized_expected_returns[symbol])}</td></tr>)}</tbody></table>
      </div>
      <div className="market-method"><strong>Model assumptions and limitations</strong><br/>
        Expected returns: {result.methodology.expected_return}. Covariance: {result.methodology.covariance}. Constraints: {result.methodology.constraints}. {result.methodology.simulation}.<br/>
        The minimum-variance and maximum-Sharpe portfolios are the best candidates found in the random sample, not guaranteed global optima. The approximate frontier is not an exact efficient frontier. Historical estimates are sensitive to the selected period and are not forecasts.
      </div>
    </>}
  </section>;
}
