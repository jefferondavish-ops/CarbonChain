import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { Badge, Empty, statusBadge } from '../components/ui';
const FIELDS = [['electricity', 'Electricity', 'kWh', 0.82], ['diesel', 'Diesel', 'litres', 2.68], ['petrol', 'Petrol', 'litres', 2.31], ['naturalGas', 'Natural Gas', 'units', 2.03], ['manufacturing', 'Manufacturing', 'units', 1.5]];
export default function Emissions() {
  const blank = { period: new Date().toISOString().slice(0, 7), electricity: '', diesel: '', petrol: '', naturalGas: '', manufacturing: '', description: '' };
  const [f, setF] = useState(blank); const [calc, setCalc] = useState(null); const [list, setList] = useState([]); const [busy, setBusy] = useState(false); const [up, setUp] = useState(null);
  const load = () => api.get('/emissions/mine').then((r) => setList(r.data)); useEffect(() => { load(); }, []);
  const num = Object.fromEntries(FIELDS.map(([k]) => [k, f[k] === '' ? 0 : Number(f[k])]));
  useEffect(() => { const t = setTimeout(() => { if (FIELDS.every(([k]) => !Number.isNaN(num[k]) && num[k] >= 0)) api.post('/emissions/calculate', num).then((r) => setCalc(r.data)).catch(() => setCalc(null)); }, 250); return () => clearTimeout(t); }, [f]); // eslint-disable-line
  const submit = async (e) => { e.preventDefault(); if (!/^\d{4}-\d{2}$/.test(f.period)) return toast.error('Choose a reporting period');
    if (FIELDS.some(([k]) => f[k] === '' || Number(f[k]) < 0 || Number.isNaN(Number(f[k])))) return toast.error('Enter a non-negative value for every activity (use 0 if none)');
    setBusy(true); try { await api.post('/emissions', { ...f }); toast.success('Submitted for verification'); setF(blank); load(); } catch (x) { toast.error(errMsg(x)); } setBusy(false); };
  const upload = async () => { if (!up) return toast.error('Choose a CSV file'); const fd = new FormData(); fd.append('file', up);
    try { const { data } = await api.post('/emissions/upload', fd); toast.success(`Imported ${data.imported}, rejected ${data.rejected}`); data.errors.slice(0, 5).forEach((x) => toast.warn(`${x.row ? 'Row ' + x.row : x.period}: ${x.error}`)); load(); } catch (x) { toast.error(errMsg(x)); } };
  return (
    <div className="page"><h1 className="page-title">Emission Entry & Calculator</h1><p className="page-sub">Submit activity data. CO₂e = Σ activity × emission factor (baseline 5,000 kg, 1 credit = 1,000 kg)</p>
      <div className="row g-3">
        <div className="col-lg-7"><form className="cc-card" onSubmit={submit}><h5>New Emission Record</h5><div className="row g-2">
          <div className="col-md-4"><label className="form-label small">Reporting period</label><input type="month" className="form-control" value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })} /></div>
          {FIELDS.map(([k, l, u, ef]) => <div className="col-md-4" key={k}><label className="form-label small">{l} ({u}) · {ef} kg/{u === 'kWh' ? 'kWh' : u === 'litres' ? 'L' : 'unit'}</label><input type="number" min="0" step="any" className="form-control" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>)}
          <div className="col-12"><label className="form-label small">Project description</label><textarea className="form-control" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div></div>
          <button className="btn btn-cc mt-3" disabled={busy}>{busy ? 'Submitting…' : 'Submit for Verification'}</button></form>
          <div className="cc-card mt-3"><h5>Bulk upload (CSV)</h5><p className="small text-muted">Required columns: <span className="mono">period,electricity,diesel,petrol,naturalGas,manufacturing,description</span> (period = YYYY-MM)</p>
            <div className="d-flex gap-2"><input type="file" accept=".csv" className="form-control" onChange={(e) => setUp(e.target.files[0])} /><button className="btn btn-cc" onClick={upload}>Upload</button></div></div></div>
        <div className="col-lg-5"><div className="cc-card"><h5>Calculation Breakdown</h5>
          {calc ? <><table className="table table-sm table-cc">{FIELDS.map(([k, l]) => <tr key={k}><td>{l}</td><td className="text-end">{calc.breakdown[k].toLocaleString()} kg</td></tr>)}
            <tr className="fw-bold"><td>Total emissions</td><td className="text-end">{calc.totalEmission.toLocaleString()} kg CO₂e</td></tr><tr><td>Baseline</td><td className="text-end">{calc.baseline.toLocaleString()} kg</td></tr></table>
            <div className="row g-2"><div className="col-6"><div className="p-3 rounded-3 k-green"><div className="small">Credits earned</div><div className="fs-4 fw-bold">{calc.creditsEarned.toFixed(2)}</div></div></div>
              <div className="col-6"><div className="p-3 rounded-3 k-red"><div className="small">Credits required</div><div className="fs-4 fw-bold">{calc.creditsRequired.toFixed(2)}</div></div></div></div>
            <p className="small text-muted mt-2 mb-0">Submission status: <b>Pending</b> until a Carbon Verifier reviews it. Approval alone does not mint credits.</p></> : <Empty>Enter activity values</Empty>}</div></div>
        <div className="col-12"><div className="cc-card"><h5>My Submissions</h5><div className="table-responsive"><table className="table table-cc"><thead><tr><th>Period</th><th>Total CO₂e (kg)</th><th>Earned</th><th>Required</th><th>Source</th><th>Status</th><th>Credits issued</th></tr></thead><tbody>
          {list.map((r) => <tr key={r._id}><td>{r.period}</td><td>{r.totalEmission.toLocaleString()}</td><td>{r.creditsEarned}</td><td>{r.creditsRequired}</td><td>{r.source}</td><td><Badge kind={statusBadge(r.status)}>{r.status}</Badge></td><td>{r.issued ? 'Yes' : '—'}</td></tr>)}</tbody></table>{!list.length && <Empty>No submissions yet</Empty>}</div></div></div>
      </div></div>);
}
