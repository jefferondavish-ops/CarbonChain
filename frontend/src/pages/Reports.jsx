import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../services/api';
import { Badge, Kpi, Loading } from '../components/ui';
export default function Reports() {
  const [f, setF] = useState(null); const [err, setErr] = useState(''); const [rec, setRec] = useState(null);
  useEffect(() => { api.get('/forecast').then((r) => setF(r.data)).catch((x) => setErr(errMsg(x))); api.get('/recommendation').then((r) => setRec(r.data)); }, []);
  const data = f ? f.periods.map((p, i) => ({ period: p, Actual: f.actual[i], Predicted: f.backtest.find((b) => b.index === i)?.predicted })).concat([{ period: 'Next', Predicted: f.forecast }]) : [];
  const urg = { High: 'bad', Medium: 'warn', Low: 'ok' };
  return (
    <div className="page"><h1 className="page-title">Reports</h1><p className="page-sub">Emission forecasting (Linear Regression ŷₜ = β₀ + β₁t) and rule-based credit recommendation — two independent components</p>
      <div className="row g-3 mb-3"><div className="col-lg-8"><div className="cc-card"><h5>Actual vs Predicted Emissions (chronological one-step-ahead)</h5>
        {err ? <p className="text-muted">{err}</p> : !f ? <Loading /> : <><ResponsiveContainer width="100%" height={300}><LineChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="period" /><YAxis domain={['auto', 'auto']} /><Tooltip /><Legend /><Line dataKey="Actual" stroke="#1e8e3e" strokeWidth={2} /><Line dataKey="Predicted" stroke="#6f42c1" strokeDasharray="5 5" /></LineChart></ResponsiveContainer>
          <div className="row g-2 mt-1"><div className="col"><Kpi tone="green" icon="bi-graph-up" label="Next-period forecast" value={`${f.forecast} kg`} sub={`Trend: ${f.trend} (slope ${f.slope} kg/month)`} /></div></div>
          {f.metrics ? <div className="row g-2 mt-1"><div className="col-4"><Kpi tone="blue" icon="bi-123" label="MAE" value={f.metrics.MAE} /></div><div className="col-4"><Kpi tone="purple" icon="bi-123" label="RMSE" value={f.metrics.RMSE} /></div><div className="col-4"><Kpi tone="yellow" icon="bi-123" label="R²" value={f.metrics.R2} /></div></div>
            : <p className="small text-muted mt-2">MAE / RMSE / R² need at least 5 historical records (≥2 one-step predictions).</p>}
          {f.metrics && <small className="text-muted">Metrics use {f.metrics.n} one-step predictions from this company's own history; not production validation.</small>}</>}</div></div>
        <div className="col-lg-4"><div className="cc-card"><h5>Credit Recommendation</h5>{rec ? <><div className="text-center py-3"><div className="display-4 fw-bold text-g">{rec.action}</div><Badge kind={urg[rec.urgency]}>{rec.urgency} urgency</Badge><p className="mt-3 mb-1">Current balance: <b>{rec.balance.toFixed(2)}</b> credits</p></div>
          <ul className="small text-muted mb-0"><li>balance &lt; 0 → Buy (high)</li><li>0 ≤ balance &lt; 10 → Buy (medium)</li><li>10 ≤ balance ≤ 50 → Hold</li><li>balance &gt; 50 → Sell</li></ul><p className="small mt-2 mb-0">{rec.method}</p></> : <Loading />}</div></div></div></div>);
}
