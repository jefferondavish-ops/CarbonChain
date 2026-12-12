import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import { Badge, Kpi, Loading, QA, Hash, statusBadge } from '../components/ui';
import { useWallet } from '../context/WalletContext';
import { explorerTx, inr } from '../services/chain';
export default function Dashboard() {
  const [d, setD] = useState(null); const [h, setH] = useState({}); const w = useWallet();
  useEffect(() => { api.get('/dashboard').then((r) => setD(r.data)); api.get('/health').then((r) => setH(r.data)); }, []);
  if (!d) return <Loading />;
  const delta = d.prevEmission ? ((d.totalEmission - d.prevEmission) / d.prevEmission) * 100 : null;
  const data = d.series.map((s) => ({ period: s.period, actual: s.emission })); const last = data.length - 1;
  if (d.forecast && last >= 0) { data[last].forecast = data[last].actual; data.push({ period: 'Next', forecast: d.forecast.forecast }); }
  const sys = [['bi-link-45deg', 'Blockchain (Ethereum / Ganache)', h.blockchain, 'Connected', 'Offline'], ['bi-box', 'Smart Contract', h.contract, 'Active', 'Not deployed'],
    ['bi-cpu', 'AI Fraud Detection (Isolation Forest)', h.ai, 'Running', 'Offline'], ['bi-layers', 'Emission Forecast (Linear Regression)', h.ai, 'Ready', 'Offline']];
  return (
    <div className="page">
      <h1 className="page-title">Dashboard</h1><p className="page-sub">Overview of your emissions, carbon credits, and transactions</p>
      <div className="row g-3 mb-3">
        <div className="col-6 col-xl-3"><Kpi tone="green" icon="bi-cloud" label="Total Emissions" value={`${d.totalEmission.toLocaleString()} kg CO₂e`} sub={delta !== null && `${delta >= 0 ? '↑ +' : '↓ '}${delta.toFixed(1)}% (vs. last month)`} subClass={delta > 0 ? 'text-danger' : 'text-success'} /></div>
        <div className="col-6 col-xl-3"><Kpi tone="blue" icon="bi-leaf" label="Credits Earned" value={`${d.creditsEarned.toFixed(2)} Credits`} /></div>
        <div className="col-6 col-xl-3"><Kpi tone="purple" icon="bi-coin" label="Credits Traded" value={`${d.creditsTraded.toLocaleString()} Credits`} /></div>
        <div className="col-6 col-xl-3"><Kpi tone="yellow" icon="bi-cart3" label="Current Balance" value={`${d.balance.toFixed(2)} Credits`} sub={w.account ? 'MetaMask connected' : 'MetaMask not connected'} /></div>
      </div>
      <div className="row g-3 mb-3">
        <div className="col-lg-8"><div className="cc-card"><h5><i className="bi bi-bar-chart-fill text-g me-2" />Emission Trend & Forecast</h5>
          {d.series.length ? <ResponsiveContainer width="100%" height={300}><ComposedChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="period" /><YAxis /><Tooltip /><Legend />
            <Area dataKey="actual" name="Actual Emission" stroke="#1e8e3e" fill="#c9ecd3" strokeWidth={2} dot /><Line dataKey="forecast" name="AI Forecast (Linear Regression)" stroke="#2fbf5b" strokeDasharray="5 5" dot /></ComposedChart></ResponsiveContainer>
            : <p className="text-muted">No emission records yet. <Link to="/emissions">Add one</Link>.</p>}
          {d.forecast && <small className="text-muted">Next period forecast: <b>{d.forecast.forecast} kg CO₂e</b> · trend {d.forecast.trend}</small>}</div></div>
        <div className="col-lg-4 d-flex flex-column gap-3">
          <div className="cc-card"><h5><i className="bi bi-lightning-charge text-g me-2" />Quick Actions</h5><div className="row g-2">
            <div className="col-6"><QA to="/emissions" tone="g" icon="bi-plus-circle-fill">Add Emission Record</QA></div><div className="col-6"><QA to="/credits" tone="b" icon="bi-stack">Issue Carbon Credit</QA></div>
            <div className="col-6"><QA to="/marketplace" tone="p" icon="bi-arrow-left-right">Trade Credits</QA></div><div className="col-6"><QA to="/reports" tone="y" icon="bi-graph-up">View Reports</QA></div></div></div>
          <div className="cc-card"><div className="d-flex justify-content-between"><h5><i className="bi bi-shield-check text-g me-2" />AI Fraud Detection</h5><Link to="/fraud" className="text-g small fw-semibold">View Details →</Link></div>
            {d.openAlerts ? <p className="mb-0 text-danger fw-semibold"><i className="bi bi-exclamation-triangle me-2" />{d.openAlerts} suspicious transaction(s) pending review</p> : <div className="d-flex gap-3 align-items-center"><i className="bi bi-check-circle fs-1 text-success" /><div><b>No Suspicious Activity</b><div className="text-muted small">All recent transactions are valid.</div></div></div>}</div></div>
      </div>
      <div className="row g-3">
        <div className="col-lg-8"><div className="cc-card"><div className="d-flex justify-content-between"><h5><i className="bi bi-link-45deg text-g me-2" />Recent Blockchain Transactions</h5><Link to="/transactions" className="text-g small fw-semibold">View All →</Link></div>
          <table className="table table-cc"><thead><tr><th>Tx Hash (Short)</th><th>Credits</th><th>Amount (₹)</th><th>Status</th><th>Time</th></tr></thead><tbody>
            {d.recent.map((t) => <tr key={t._id}><td><Hash h={t.txHash} url={explorerTx(t.txHash)} /></td><td>{t.quantity}</td><td>{inr(t.totalPrice)}</td><td><Badge kind={statusBadge(t.status)} icon="bi-check-circle-fill">{t.status}</Badge></td><td>{new Date(t.createdAt).toLocaleString()}</td></tr>)}
            {!d.recent.length && <tr><td colSpan={5} className="text-center text-muted">No transactions yet</td></tr>}</tbody></table></div></div>
        <div className="col-lg-4"><div className="cc-card"><h5><i className="bi bi-layers text-g me-2" />System Status</h5>
          {sys.map(([i, l, ok, y, n]) => <div key={l} className="d-flex justify-content-between align-items-center py-2 border-bottom"><span><i className={'bi ' + i + ' me-2'} />{l}</span><span className={ok ? 'text-success' : 'text-danger'}><span className={'dot me-1' + (ok ? '' : ' off')} />{ok ? y : n}</span></div>)}</div></div>
      </div>
    </div>);
}
