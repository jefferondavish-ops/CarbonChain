import { useEffect, useState } from 'react';
import api from '../services/api';
import { Badge, Empty, Hash, statusBadge } from '../components/ui';
import { explorerTx, inr, short } from '../services/chain';
export default function Transactions() {
  const [d, setD] = useState({ items: [], pages: 1 }); const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => api.get('/transactions', { params: { q: q || undefined, status: status || undefined, page, limit: 10 } }).then((r) => setD(r.data)), 250); return () => clearTimeout(t); }, [q, status, page]);
  return (
    <div className="page"><h1 className="page-title">Transaction History</h1><p className="page-sub">On-chain purchases are linked to the explorer when one is configured. Rows without a hash are synthetic demo data.</p>
      <div className="row g-2 mb-3"><div className="col-md-5"><input className="form-control" placeholder="Search hash, wallet or project" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <div className="col-md-3"><select className="form-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="pending">Pending</option></select></div></div>
      <div className="cc-card"><div className="table-responsive"><table className="table table-cc"><thead><tr><th>ID</th><th>Tx Hash</th><th>Buyer</th><th>Seller</th><th>Credits</th><th>Price</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>
        {d.items.map((t) => <tr key={t._id}><td className="mono">{t._id.slice(-6)}</td><td><Hash h={t.txHash} url={explorerTx(t.txHash)} /></td><td>{t.buyerCompany?.name || short(t.buyerWallet)}</td><td>{t.sellerCompany?.name || short(t.sellerWallet)}</td><td>{t.quantity}</td><td>{inr(t.pricePerCredit)}</td><td>{inr(t.totalPrice)}</td><td><Badge kind={statusBadge(t.status)}>{t.status}</Badge></td><td>{new Date(t.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table>
        {!d.items.length && <Empty>No transactions</Empty>}</div>
        <div className="d-flex justify-content-between align-items-center"><small className="text-muted">{d.total || 0} records</small><div className="btn-group"><button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button><button className="btn btn-sm btn-outline-secondary disabled">{page} / {d.pages || 1}</button><button className="btn btn-sm btn-outline-secondary" disabled={page >= (d.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div></div></div></div>);
}
