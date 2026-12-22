import { useState, type FormEvent } from "react";
import { Database, FileSpreadsheet, Search, Upload, Globe2 } from "lucide-react";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { analyzeMarketCsv, fetchMarketHistory } from "../services/api";
import type { MarketAnalysis } from "../services/api";
import MultiAssetAnalytics from "../components/MultiAssetAnalytics";

const percent = (value: number | null) =>
  value === null ? "—" : `${(value * 100).toFixed(2)}%`;
const number = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

export default function Markets() {
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null);
  const [symbol, setSymbol] = useState("AAPL");
  const [period, setPeriod] = useState("1y");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filename, setFilename] = useState("");

  async function loadFromInternet(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    setFilename("");
    try {
      const result = await fetchMarketHistory(symbol.trim(), period);
      setAnalysis(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to retrieve market data.");
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleFile(file?: File) {
    if (!file) return;
    setError("");
    setLoading(true);
    setFilename(file.name);
    try {
      const result = await analyzeMarketCsv(file);
      setAnalysis(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to analyze this CSV file.");
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="market-toolbar">
        <div>
          <div className="eyebrow"><Database size={13}/> HISTORICAL MARKET DATA</div>
          <p className="market-hint">Retrieve daily historical prices directly from the Internet, then calculate return and risk metrics.</p>
        </div>
      </div>

      <form className="market-search-panel" onSubmit={loadFromInternet}>
        <div className="market-search-title"><Globe2 size={17}/><strong>Market data provider</strong><span>YAHOO FINANCE</span></div>
        <div className="market-search-controls">
          <label className="market-symbol-field"><span>Asset symbol</span><input value={symbol} onChange={event => setSymbol(event.target.value)} placeholder="e.g. AAPL, MSFT, AIR.PA" maxLength={24}/></label>
          <label className="market-period-field"><span>History</span><select value={period} onChange={event => setPeriod(event.target.value)}><option value="1mo">1 month</option><option value="3mo">3 months</option><option value="6mo">6 months</option><option value="1y">1 year</option><option value="2y">2 years</option><option value="5y">5 years</option><option value="10y">10 years</option><option value="max">Maximum available</option></select></label>
          <button className="market-upload market-search-button" type="submit" disabled={loading || !symbol.trim()}><Search size={15}/>{loading ? "Loading…" : "Get market data"}</button>
        </div>
        <p className="market-hint">Examples: AAPL (Apple), MSFT (Microsoft), NVDA (NVIDIA), AIR.PA (Airbus), ^FCHI (CAC 40), ^GSPC (S&P 500).</p>
      </form>

      {error && <div className="market-error" role="alert">{error}</div>}

      {!analysis ? (
        <section className="market-empty">
          <div className="market-empty-icon"><Database size={22}/></div>
          <h2>{loading ? "Retrieving market data…" : "Search for a market instrument"}</h2>
          <p>Enter a ticker symbol and choose a historical period. QuantLab will retrieve the daily price history and calculate its metrics automatically.</p>
        </section>
      ) : (
        <>
          <div className="notice">
            <div className="notice-icon">{analysis.data_status === "provider" ? <Globe2 size={17}/> : <FileSpreadsheet size={17}/>}</div>
            <div><strong>{analysis.symbol} · {analysis.data_status === "provider" ? "Internet market data" : "Imported dataset"}</strong><span>{analysis.provider ?? filename} · {analysis.start_date} to {analysis.end_date} · {analysis.observations} observations</span></div>
            <span className="notice-tag">{analysis.data_status === "provider" ? "EXTERNAL DATA" : "CSV IMPORT"}</span>
          </div>
          <section className="market-metrics">
            <Stat label="Total return" value={percent(analysis.total_return)} detail="Across the selected period"/>
            <Stat label="Annualized volatility" value={percent(analysis.annualized_volatility)} detail="Daily log returns · √252"/>
            <Stat label="First close" value={number(analysis.first_close)} detail={analysis.start_date}/>
            <Stat label="Latest close" value={number(analysis.last_close)} detail={analysis.end_date}/>
          </section>
          <section className="market-chart">
            <div className="market-chart-head"><div><div className="panel-kicker">PRICE HISTORY</div><h2>{analysis.symbol} · Daily closing prices</h2><p>{analysis.observations} observations · {analysis.price_basis ?? "CSV-provided closing prices"}</p></div><div className="market-hint">{analysis.provider ? "Internet source" : "Imported data"}</div></div>
            <ResponsiveContainer width="100%" height="85%">
              <LineChart data={analysis.prices} margin={{top:8,right:12,left:0,bottom:0}}>
                <CartesianGrid stroke="#202a3b" strokeDasharray="3 5" vertical={false}/>
                <XAxis dataKey="date" tick={{fill:"#718096",fontSize:9}} axisLine={false} tickLine={false} minTickGap={35}/>
                <YAxis domain={["auto","auto"]} tick={{fill:"#718096",fontSize:9}} axisLine={false} tickLine={false} width={55}/>
                <Tooltip contentStyle={{background:"#111a2b",border:"1px solid #29364b",borderRadius:9,color:"#e8edf7",fontSize:11}} formatter={(value) => [number(Number(value)), "Close"]}/>
                <Line type="monotone" dataKey="close" stroke="#829bff" strokeWidth={2} dot={false} activeDot={{r:4}}/>
              </LineChart>
            </ResponsiveContainer>
          </section>
          <section className="market-method">
            <strong>Methodology</strong><br/>
            Simple return: <code>{analysis.methodology.simple_return}</code> · Log return: <code>{analysis.methodology.log_return}</code>.<br/>
            Annualized volatility is the sample standard deviation of daily logarithmic returns multiplied by √252. The external source supplies auto-adjusted prices; the adjustment method is described above. This assumes daily trading observations and is a convention, not a forecast.
          </section>
        </>
      )}

      <MultiAssetAnalytics />

      <details className="market-csv-fallback">
        <summary><FileSpreadsheet size={14}/> Import a CSV file instead (optional)</summary>
        <p className="market-hint">You can still use your own historical data if needed.</p>
        <label className="market-upload market-csv-button"><Upload size={15}/>Choose CSV<input type="file" accept=".csv,text/csv" disabled={loading} onChange={event => handleFile(event.target.files?.[0])}/></label>
      </details>
    </>
  );
}

function Stat({label,value,detail}:{label:string;value:string;detail:string}) {
  return <div className="market-stat"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
