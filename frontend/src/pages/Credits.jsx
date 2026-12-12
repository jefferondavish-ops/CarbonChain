import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { Badge, Empty, Hash, statusBadge } from '../components/ui';
import { useWallet } from '../context/WalletContext';
import { getContract, explorerTx, walletError } from '../services/chain';
import { Link } from 'react-router-dom';
export default function Credits() {
  const [el, setEl] = useState([]); const [cr, setCr] = useState([]); const [busy, setBusy] = useState(''); const w = useWallet();
  const load = () => { api.get('/credits/eligible').then((r) => setEl(r.data)); api.get('/credits/mine').then((r) => setCr(r.data)); }; useEffect(load, []);
  const issue = async (id) => { setBusy(id); try { await api.post('/credits/issue', { emissionId: id }); toast.success('Credits issued on-chain'); load(); } catch (x) { toast.error(errMsg(x)); } setBusy(''); };
  const retire = async (c) => { if (!w.account) return toast.error('Connect MetaMask first'); if (!confirm(`Permanently retire ${c.quantity} credits?`)) return; setBusy(c._id);
    try { const k = await getContract(); const tx = await k.retireCredit(c.tokenId); toast.info('Transaction pending…'); await tx.wait(); await api.post(`/credits/${c.tokenId}/retire`); toast.success('Credit retired'); load(); } catch (x) { toast.error(walletError(x) || errMsg(x)); } setBusy(''); };
  return (
    <div className="page"><h1 className="page-title">My Credits</h1><p className="page-sub">Issue credits from verified emission reductions and manage your carbon assets</p>
      <div className="cc-card mb-3"><h5>Eligible for Issuance (verifier-approved, positive credits)</h5>
        <table className="table table-cc"><thead><tr><th>Period</th><th>Emissions</th><th>Credits</th><th /></tr></thead><tbody>
          {el.map((r) => <tr key={r._id}><td>{r.period}</td><td>{r.totalEmission} kg</td><td>{r.creditsEarned}</td><td className="text-end"><button className="btn btn-sm btn-cc" disabled={busy === r._id} onClick={() => issue(r._id)}>{busy === r._id ? 'Issuing…' : 'Issue Carbon Credit'}</button></td></tr>)}</tbody></table>
        {!el.length && <Empty>No approved records with positive credits waiting for issuance.</Empty>}
        <small className="text-muted">Requires a wallet address in <Link to="/profile">Profile</Link> and a deployed contract. The administrator account on the node signs issuance.</small></div>
      <div className="cc-card"><h5>My Carbon Assets</h5><div className="table-responsive"><table className="table table-cc"><thead><tr><th>Asset ID</th><th>Project / Source</th><th>Credits</th><th>Status</th><th>Issue Tx</th><th /></tr></thead><tbody>
        {cr.map((c) => <tr key={c._id}><td>CA-{1000 + c.tokenId}</td><td>{c.project}</td><td>{c.quantity}</td><td><Badge kind={statusBadge(c.status)}>{c.status}</Badge></td><td><Hash h={c.txHash} url={explorerTx(c.txHash)} /></td>
          <td className="text-end">{c.status !== 'retired' && <><Link to="/marketplace" className="btn btn-sm btn-cc me-1">List</Link><button className="btn btn-sm btn-outline-cc" disabled={busy === c._id} onClick={() => retire(c)}>Retire</button></>}</td></tr>)}</tbody></table>
        {!cr.length && <Empty>No credits yet</Empty>}</div></div></div>);
}
