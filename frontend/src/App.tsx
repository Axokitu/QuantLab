import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity, ArrowUpRight, BarChart3, Bell, BookOpen,
  BriefcaseBusiness, ChevronDown, CircleHelp, Command, Database, FlaskConical,
  LayoutDashboard, LineChart, Search, Settings2, ShieldCheck, Sparkles,
  WalletCards, Zap,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DashboardSummary, getDashboardSummary } from "./services/api";
import Markets from "./pages/Markets";
import Portfolios from "./pages/Portfolios";

const chartData = [
  { date: "Jan 06", value: 100 }, { date: "Jan 07", value: 101.2 },
  { date: "Jan 08", value: 100.7 }, { date: "Jan 09", value: 102.4 },
  { date: "Jan 10", value: 101.8 }, { date: "Jan 13", value: 103.1 },
  { date: "Jan 14", value: 102.6 }, { date: "Jan 15", value: 104.2 },
  { date: "Jan 16", value: 103.7 }, { date: "Jan 17", value: 105.4 },
  { date: "Jan 20", value: 104.9 }, { date: "Jan 21", value: 106.3 },
];

const navGroups = [
  { label: "WORKSPACE", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "Markets", icon: LineChart }, { name: "Analytics", icon: BarChart3 }] },
  { label: "RESEARCH", items: [{ name: "Portfolios", icon: WalletCards }, { name: "Strategies", icon: Activity }, { name: "Simulations", icon: FlaskConical }, { name: "Research library", icon: BookOpen }] },
];

function App() {
  const [active, setActive] = useState("Overview");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    getDashboardSummary().then(setSummary).catch(() => setApiError(true));
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Activity size={19} strokeWidth={2.5} /></div>
          <div><div className="brand-name">quant<span>lab</span></div><div className="brand-caption">RESEARCH WORKSPACE</div></div>
        </div>
        <button className="workspace-switch"><div className="workspace-avatar">Q</div><div className="workspace-copy"><strong>Personal workspace</strong><small>Free research plan</small></div><ChevronDown size={15}/></button>
        <nav className="navigation">
          {navGroups.map(group => <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map(item => <button key={item.name} onClick={() => setActive(item.name)} className={`nav-item ${active === item.name ? "active" : ""}`}><item.icon size={17}/><span>{item.name}</span>{item.name === "Research library" && <span className="nav-count">3</span>}</button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="usage-card"><div className="usage-icon"><Zap size={15}/></div><strong>Your research space</strong><p>Your workspace is ready. Connect a data source when you are ready to begin.</p><div className="usage-line"><span/></div><small>Starter workspace</small></div>
          <button className="nav-item"><Settings2 size={17}/><span>Settings</span></button>
          <button className="nav-item"><CircleHelp size={17}/><span>Help & documentation</span></button>
          <div className="profile"><div className="profile-avatar">A</div><div className="profile-copy"><strong>Researcher</strong><small>Local environment</small></div><Command size={15} className="muted"/></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions"><div className="api-status"><span className={`status-dot ${apiError ? "offline" : ""}`}/>{apiError ? "API offline" : "Local API"}</div><button className="icon-button" aria-label="Search"><Search size={18}/></button><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><div className="top-avatar">A</div></div>
        </header>

        <div className="page-wrap">
          <div className="page-heading">
            <div><div className="eyebrow"><Sparkles size={13}/> QUANTITATIVE RESEARCH PLATFORM</div><h1>{active === "Overview" ? "Good evening." : active}</h1><p className="subtitle">{active === "Overview" ? "Your research workspace at a glance." : active === "Markets" ? "Explore historical market data, multi-asset performance and return correlations." : `Explore your ${active.toLowerCase()} workspace. The module is being built.`}</p></div>
            <button className="date-button"> <span className="live-dot"/> Sample workspace <ChevronDown size={14}/></button>
          </div>

          {active === "Markets" ? <Markets /> : active === "Portfolios" ? <Portfolios /> : active !== "Overview" ? <section className="coming-panel"><div className="coming-icon"><FlaskConical size={23}/></div><h2>{active} is on the roadmap</h2><p>This area will become available as QuantLab modules are implemented. The first milestone is reliable market data and quantitative analytics.</p><button className="primary-button" onClick={() => setActive("Overview")}>Back to overview</button></section> : <>
            <div className="notice"><div className="notice-icon"><ShieldCheck size={17}/></div><div><strong>Illustrative workspace</strong><span>All figures and charts on this screen are synthetic sample data — no live market feed is connected.</span></div><span className="notice-tag">DEMO DATA</span></div>

            <section className="metric-grid">
              <Metric title="Tracked assets" value={summary?.tracked_assets ?? "—"} note="Ready for your watchlist" icon={<Database size={17}/>} />
              <Metric title="Saved research" value={summary?.saved_research ?? "—"} note="Experiments in your library" icon={<BookOpen size={17}/>} />
              <Metric title="Active models" value={summary?.active_models ?? "—"} note="Quant models in development" icon={<FlaskConical size={17}/>} />
              <Metric title="Data connection" value={apiError ? "Offline" : "Local API"} note={apiError ? "Start the backend server" : "Backend responding"} icon={<Activity size={17}/>} />
            </section>

            <section className="content-grid">
              <div className="panel performance-panel">
                <div className="panel-heading"><div><div className="panel-kicker">ILLUSTRATIVE SERIES</div><h2>Portfolio research preview</h2><p>Indexed sample performance · Starting value = 100</p></div><button className="select-button">1M <ChevronDown size={13}/></button></div>
                <div className="chart-summary"><strong>106.3</strong><span className="positive"><ArrowUpRight size={15}/> +6.30%</span><small>synthetic sample</small></div>
                <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 4, left: -22, bottom: 0 }}><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6d8cff" stopOpacity={0.24}/><stop offset="100%" stopColor="#6d8cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#202a3b" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="date" tick={{ fill: "#718096", fontSize: 10 }} axisLine={false} tickLine={false} interval={2}/><YAxis domain={["dataMin - 2", "dataMax + 2"]} tick={{ fill: "#718096", fontSize: 10 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={{ background: "#111a2b", border: "1px solid #29364b", borderRadius: 9, color: "#e8edf7", fontSize: 12 }} formatter={(value) => [Number(value).toFixed(2), "Index"]}/><Area type="monotone" dataKey="value" stroke="#829bff" strokeWidth={2.2} fill="url(#chartFill)" activeDot={{ r: 4, fill: "#829bff", stroke: "#111a2b", strokeWidth: 2 }}/></AreaChart></ResponsiveContainer></div>
                <div className="chart-footer"><span><i className="legend-dot"/> Illustrative index</span><span>Not historical market performance</span></div>
              </div>

              <div className="panel watchlist-panel">
                <div className="panel-heading"><div><div className="panel-kicker">MARKET UNIVERSE</div><h2>Watchlist preview</h2><p>Example instruments</p></div><button className="more-button">•••</button></div>
                <div className="watchlist">{(summary?.watchlist ?? []).map(item => <div className="watch-row" key={item.symbol}><div className="ticker-icon">{item.symbol.slice(0,1)}</div><div className="ticker-copy"><strong>{item.symbol}</strong><small>{item.name}</small></div><span className={item.change_pct >= 0 ? "positive" : "negative"}>{item.change_pct >= 0 ? "+" : ""}{item.change_pct.toFixed(2)}%</span></div>)}</div>
                <button className="text-button" onClick={() => setActive("Markets")}>Explore market data <ArrowUpRight size={14}/></button>
              </div>
            </section>

            <section className="bottom-grid">
              <div className="panel activity-panel"><div className="panel-heading"><div><div className="panel-kicker">WORKSPACE</div><h2>Recent activity</h2></div><button className="text-button">View all</button></div>{(summary?.activity ?? []).map((item, index) => <div className="activity-row" key={item.title}><div className={`activity-symbol activity-${index}`}><BriefcaseBusiness size={15}/></div><div className="activity-copy"><strong>{item.title}</strong><small>{item.detail}</small></div><span>{item.time}</span></div>)}</div>
              <div className="research-card"><div className="research-glow"/><div className="research-content"><div className="research-icon"><FlaskConical size={18}/></div><div className="panel-kicker">YOUR NEXT EXPERIMENT</div><h2>Build your first portfolio model.</h2><p>Explore how expected returns, volatility and correlation shape portfolio risk.</p><button onClick={() => setActive("Portfolios")}>Explore Portfolio Lab <ArrowUpRight size={14}/></button></div><div className="research-orbit orbit-one"/><div className="research-orbit orbit-two"/></div>
            </section>
          </>}
          <footer className="footer"><span>QUANTLAB <b>0.1.0</b></span><span>Built for curiosity. Grounded in mathematics.</span><span><span className="footer-dot"/> Local environment</span></footer>
        </div>
      </main>
    </div>
  );
}

function Metric({ title, value, note, icon }: { title: string; value: string | number; note: string; icon: ReactNode }) {
  return <div className="metric-card"><div className="metric-top"><span>{title}</span><div className="metric-icon">{icon}</div></div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></div>;
}

export default App;
