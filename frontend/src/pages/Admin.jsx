import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { Badge, Kpi, statusBadge } from '../components/ui';
import { Link } from 'react-router-dom';
export default function Admin() {
  const [s, setS] = useState({}); const [users, setU] = useState([]); const [h, setH] = useState({});
  const load = () => { api.get('/admin/stats').then((r) => setS(r.data)); api.get('/admin/users').then((r) => setU(r.data)); api.get('/health').then((r) => setH(r.data)); }; useEffect(load, []);
  const setStatus = async (id, status) => { try { const { data } = await api.patch(`/admin/users/${id}/status`, { status }); data.warning ? toast.warn(data.warning) : toast.success('Updated'); load(); } catch (x) { toast.error(errMsg(x)); } };
  const pend = users.filter((u) => u.status === 'pending');
  return (
    <div className="page"><h1 className="page-title">Admin Dashboard</h1><p className="page-sub">Users, approvals, platform activity and monitoring</p>
      <div className="row g-3 mb-3">{[['green', 'bi-people', 'Registered users', s.users], ['yellow', 'bi-hourglass-split', 'Pending approvals', s.pendingUsers], ['blue', 'bi-building', 'Approved companies', s.companies], ['purple', 'bi-patch-check', 'Carbon verifiers', s.verifiers],
        ['green', 'bi-clipboard-data', 'Emission submissions', s.emissions], ['blue', 'bi-stack', 'Credit issuance records', s.credits], ['purple', 'bi-arrow-left-right', 'Marketplace transactions', s.transactions], ['red', 'bi-exclamation-triangle', 'Open fraud alerts', s.openAlerts]]
        .map(([t, i, l, v]) => <div className="col-6 col-xl-3" key={l}><Kpi tone={t} icon={i} label={l} value={v ?? '…'} /></div>)}</div>
      <div className="row g-3"><div className="col-lg-8"><div className="cc-card mb-3"><h5>Pending Approvals</h5><table className="table table-cc"><tbody>{pend.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td className="text-end"><button className="btn btn-sm btn-cc" onClick={() => setStatus(u._id, 'active')}>Approve</button></td></tr>)}{!pend.length && <tr><td className="text-muted">None pending</td></tr>}</tbody></table></div>
        <div className="cc-card"><h5>User Management</h5><div className="table-responsive"><table className="table table-cc"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>{users.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td><Badge kind={statusBadge(u.status)}>{u.status}</Badge></td>
          <td className="text-end">{u.role !== 'admin' && (u.status === 'suspended' ? <button className="btn btn-sm btn-outline-cc" onClick={() => setStatus(u._id, 'active')}>Reactivate</button> : <button className="btn btn-sm btn-outline-danger" onClick={() => setStatus(u._id, 'suspended')}>Suspend</button>)}</td></tr>)}</tbody></table></div></div></div>
        <div className="col-lg-4"><div className="cc-card mb-3"><h5>System Monitoring</h5>{[['API', h.api], ['MongoDB / Express', h.api], ['Blockchain node', h.blockchain], ['Smart contract configured', h.contract], ['AI service', h.ai]].map(([l, ok]) => <div className="d-flex justify-content-between py-2 border-bottom" key={l}><span>{l}</span><span className={ok ? 'text-success' : 'text-danger'}><span className={'dot me-1' + (ok ? '' : ' off')} />{ok ? 'OK' : 'Down'}</span></div>)}</div>
          <div className="cc-card"><h5>Reports</h5><p className="small text-muted">Review flagged transactions and confirm or dismiss alerts. An anomaly is not automatically fraud.</p><Link to="/fraud" className="btn btn-cc w-100">Open Fraud Alerts</Link></div></div></div></div>);
}
