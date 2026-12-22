import { useState } from "react";
import { Database, FileSpreadsheet, Upload } from "lucide-react";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { analyzeMarketCsv } from "../services/api";
import type { MarketAnalysis } from "../services/api";

const percent = (value: number | null) =>
  value === null ? "—" : `${(value * 100).toFixed(2)}%`;
const number = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

export default function Markets() {
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filename, setFilename] = useState("");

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
          <p className="market-hint">Import one asset's daily closing prices and calculate its historical return and risk metrics.</p>
        </div>
        <label className="market-upload">
          <Upload size={15}/>{loading ? "Analyzing…" : "Import CSV"}
          <input type="file" accept=".csv,text/csv" disabled={loading} onChange={event => handleFile(event.target.files?.[0])}/>
        </label>
      </div>

      {error && <div className="market-error" role="alert">{error}</div>}

      {!analysis ? (
        <section className="market-empty">
          <div className="market-empty-icon"><FileSpreadsheet size={22}/></div>
          <h2>{loading ? "Analyzing your data…" : "Start with a historical price series"}</h2>
          <p>Choose a CSV containing <strong>date</strong> and <strong>close</strong> columns. An optional <strong>symbol</strong> column names the asset. Dates should use YYYY-MM-DD format. One asset per file, up to 20,000 observations.</p>
          <p className="market-hint" style={{marginTop:12}}>Example: date,close,symbol · 2025-01-02,100.00,ABC</p>
        </section>
      ) : (
        <>
          <div className="notice">
            <div className="notice-icon"><FileSpreadsheet size={17}/></div>
            <div><strong>{analysis.symbol} · Imported dataset</strong><span>{filename} · {analysis.start_date} to {analysis.end_date} · {analysis.observations} observations</span></div>
            <span className="notice-tag">CSV IMPORT</span>
          </div>
          <section className="market-metrics">
            <Stat label="Total return" value={percent(analysis.total_return)} detail="Across the imported period"/>
            <Stat label="Annualized volatility" value={percent(analysis.annualized_volatility)} detail="Daily log returns · √252"/>
            <Stat label="First close" value={number(analysis.first_close)} detail={analysis.start_date}/>
            <Stat label="Latest close" value={number(analysis.last_close)} detail={analysis.end_date}/>
          </section>
          <section className="market-chart">
            <div className="market-chart-head"><div><div className="panel-kicker">PRICE HISTORY</div><h2>{analysis.symbol} · Closing prices</h2><p>{analysis.observations} observations · sorted chronologically</p></div><div className="market-hint">Imported data</div></div>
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
            Annualized volatility is the sample standard deviation of daily logarithmic returns multiplied by √252. This assumes daily trading observations; it is a convention, not a forecast.
          </section>
        </>
      )}
    </>
  );
}

function Stat({label,value,detail}:{label:string;value:string;detail:string}) {
  return <div className="market-stat"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
