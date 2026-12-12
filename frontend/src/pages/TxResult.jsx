import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { Badge, Loading } from '../components/ui';
import { ethFromInr, explorerTx, inr } from '../services/chain';
export default function TxResult() {
  const { id } = useParams(); const [t, setT] = useState(null); const [hide, setHide] = useState(false); useEffect(() => { api.get('/transactions/' + id).then((r) => setT(r.data)); }, [id]);
  if (!t) return <Loading />; const url = explorerTx(t.txHash);
  const receipt = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' })); a.download = `receipt-${t.txHash.slice(0, 10)}.json`; a.click(); };
  const row = (k, v) => <tr><th className="fw-semibold" style={{ width: '38%' }}>{k}</th><td className="text-break">{v}</td></tr>;
  return (
    <div className="page"><div className="d-flex justify-content-between flex-wrap gap-2"><div><h1 className="page-title">Transaction Result</h1><div className="text-muted"><Link to="/marketplace" className="text-muted text-decoration-none">Marketplace</Link> › Buy Credits › <span className="text-g">Transaction Success</span></div></div>
      {!hide && <div className="ok-box p-3 d-flex gap-3 align-items-center"><i className="bi bi-check-circle-fill text-success fs-2" /><div><b>Transaction Successful!</b><div className="small">Carbon credits have been transferred on the blockchain.</div></div><button className="btn-close ms-3" onClick={() => setHide(true)} /></div>}</div>
      <div className="row g-3 mt-1">
        <div className="col-lg-5"><div className="cc-card ok-box text-center py-4"><i className="bi bi-check-circle-fill text-success" style={{ fontSize: '5rem' }} /><h2 className="fw-bold">Transaction Successful!</h2><p>The carbon credit purchase has been completed and recorded on the blockchain.</p>
          <div className="bg-white bg-opacity-50 rounded-3 p-2 d-flex justify-content-around mb-3"><div><b>{t.quantity} Carbon Credits</b><div className="small text-muted">Purchased Successfully</div></div><div className="text-start"><div className="small text-muted">Project</div><b>{t.project}</b></div></div>
          {url ? <a className="btn btn-cc w-100 mb-2" href={url} target="_blank" rel="noreferrer">View on Explorer <i className="bi bi-box-arrow-up-right" /></a> : <button className="btn btn-cc w-100 mb-2" disabled title="No block explorer on a local Ganache network">View on Explorer (n/a on local network)</button>}
          <button className="btn btn-outline-cc w-100 mb-2" onClick={receipt}><i className="bi bi-download me-2" />Download Receipt</button><Link to="/marketplace" className="btn btn-outline-cc w-100"><i className="bi bi-arrow-left me-2" />Back to Marketplace</Link></div></div>
        <div className="col-lg-7"><div className="cc-card"><h5><i className="bi bi-file-text text-g me-2" />Transaction Details</h5><table className="table table-cc"><tbody>
          {row('Transaction Hash', <span className="mono">{t.txHash}</span>)}{row('Status', <Badge kind="ok" icon="bi-check-circle-fill">Confirmed</Badge>)}{row('Block Number', t.blockNumber)}
          {row('From (Buyer)', <span className="mono">{t.buyerWallet}</span>)}{row('Seller', <span className="mono">{t.sellerWallet}</span>)}{row('To (Smart Contract)', <span className="mono">{t.contractAddress}</span>)}
          {row('Credits Transferred', `${t.quantity} Credits`)}{row('Price per Credit', `${inr(t.pricePerCredit)} (≈ ${ethFromInr(t.pricePerCredit).toFixed(5)} ETH)`)}{row('Total Value', `${inr(t.totalPrice)} (paid ${t.totalEth} ETH)`)}
          {row('Gas Used / Fee', `${t.gasUsed} / ${Number(t.feeEth).toFixed(6)} ETH`)}{row('Timestamp', new Date(t.chainTimestamp || t.createdAt).toLocaleString())}
          {t.fraud?.checked && row('AI screening', t.fraud.isSuspicious ? <Badge kind="bad">Flagged for admin review</Badge> : <Badge kind="ok">Normal</Badge>)}</tbody></table></div></div></div></div>);
}
