import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { Badge, Empty, Kpi, Modal, statusBadge } from '../components/ui';
export default function Verifier() {
  const [tab, setTab] = useState('pending'); const [pending, setP] = useState([]); const [done, setD] = useState([]); const [sel, setSel] = useState(null); const [comment, setC] = useState('');
  const load = () => { api.get('/emissions/pending').then((r) => setP(r.data)); api.get('/emissions/verified').then((r) => setD(r.data)); }; useEffect(load, []);
  const decide = async (decision) => { try { await api.post(`/emissions/${sel._id}/verify`, { decision, comment }); toast.success('Record ' + decision); setSel(null); setC(''); load(); } catch (x) { toast.error(errMsg(x)); } };
  const A = [['electricity', 'Electricity'], ['diesel', 'Diesel'], ['petrol', 'Petrol'], ['naturalGas', 'Natural gas'], ['manufacturing', 'Manufacturing']];
  return (
    <div className="page"><h1 className="page-title">Verification Dashboard</h1><p className="page-sub">Review submitted emissions. Approval makes a record eligible; credit issuance is a separate step.</p>
      <div className="row g-3 mb-3"><div className="col-md-4"><Kpi tone="yellow" icon="bi-hourglass-split" label="Pending" value={pending.length} /></div><div className="col-md-4"><Kpi tone="green" icon="bi-check2-circle" label="Approved" value={done.filter((d) => d.status === 'approved').length} /></div><div className="col-md-4"><Kpi tone="red" icon="bi-x-circle" label="Rejected" value={done.filter((d) => d.status === 'rejected').length} /></div></div>
      <ul className="nav nav-pills mb-3">{[['pending', 'Pending'], ['done', 'Verified records']].map(([k, l]) => <li className="nav-item" key={k}><button className={'nav-link ' + (tab === k ? 'active bg-success' : 'text-dark')} onClick={() => setTab(k)}>{l}</button></li>)}</ul>
      <div className="cc-card"><div className="table-responsive"><table className="table table-cc"><thead><tr><th>Company</th><th>Period</th><th>Total CO₂e</th><th>Credits earned</th><th>Required</th><th>Source</th><th>{tab === 'pending' ? '' : 'Status'}</th></tr></thead><tbody>
        {(tab === 'pending' ? pending : done).map((r) => <tr key={r._id}><td>{r.company?.name}</td><td>{r.period}</td><td>{r.totalEmission} kg</td><td>{r.creditsEarned}</td><td>{r.creditsRequired}</td><td>{r.source}</td><td>{tab === 'pending' ? <button className="btn btn-sm btn-cc" onClick={() => setSel(r)}>Review</button> : <Badge kind={statusBadge(r.status)}>{r.status}</Badge>}</td></tr>)}</tbody></table>
        {!(tab === 'pending' ? pending : done).length && <Empty>Nothing here</Empty>}</div></div>
      {sel && <Modal onClose={() => setSel(null)}><h4 className="fw-bold">{sel.company?.name} · {sel.period}</h4><p className="text-muted small">{sel.company?.description}{sel.company?.walletAddress && <> · wallet <span className="mono">{sel.company.walletAddress}</span></>}</p>
        <table className="table table-sm table-cc"><thead><tr><th>Activity</th><th>Quantity</th><th>CO₂e (kg)</th></tr></thead><tbody>{A.map(([k, l]) => <tr key={k}><td>{l}</td><td>{sel.activities[k]}</td><td>{sel.breakdown[k]}</td></tr>)}<tr className="fw-bold"><td>Total</td><td /><td>{sel.totalEmission}</td></tr></tbody></table>
        <p>Credit eligibility: <b>{sel.creditsEarned > 0 ? `${sel.creditsEarned} credits earned` : `${sel.creditsRequired} credits required (not eligible for issuance)`}</b></p><p className="small text-muted">{sel.description}</p>
        <textarea className="form-control mb-3" rows={3} placeholder="Verification comment (required to reject)" value={comment} onChange={(e) => setC(e.target.value)} />
        <div className="d-flex justify-content-end gap-2"><button className="btn btn-outline-danger" onClick={() => decide('rejected')}>Reject</button><button className="btn btn-cc" onClick={() => decide('approved')}>Approve</button></div></Modal>}
    </div>);
}
