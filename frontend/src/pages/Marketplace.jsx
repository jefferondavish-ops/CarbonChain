import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { Badge, Empty, Hash, Modal, statusBadge } from '../components/ui';
import { useWallet } from '../context/WalletContext';
import { browserProvider, ethFromInr, explorerTx, getContract, inr, inrToWeiPerUnit, short, toUnits, walletError, CONTRACT_ADDRESS } from '../services/chain';
import { ethers } from 'ethers';

function BuyModal({ l, onClose }) {
  const w = useWallet(); const nav = useNavigate(); const [qty, setQty] = useState(Math.min(l.quantity, 1)); const [pre, setPre] = useState(null); const [fee, setFee] = useState(null); const [state, setState] = useState('idle');
  const total = qty * l.priceInr;
  useEffect(() => { if (!(qty > 0 && qty <= l.quantity)) return; const t = setTimeout(async () => {
    api.post('/market/precheck', { listingId: l._id, quantity: qty }).then((r) => setPre(r.data.fraud)).catch(() => setPre(null));
    try { const k = await getContract(); const units = toUnits(qty); const est = await k.purchaseCredit.estimateGas(l.tokenId, units, { value: BigInt(l.priceWeiPerUnit) * BigInt(units) }); const fd = await browserProvider().getFeeData(); setFee(ethers.formatEther(est * (fd.gasPrice || 0n))); } catch { setFee(null); } }, 400); return () => clearTimeout(t); }, [qty]); // eslint-disable-line
  const confirm = async () => {
    if (!w.account) return toast.error('Connect MetaMask first'); if (!w.supported) return toast.error('Switch MetaMask to a supported network');
    if (!(qty > 0 && qty <= l.quantity)) return toast.error('Invalid quantity');
    try { const k = await getContract(); const units = toUnits(qty); setState('signing');
      const tx = await k.purchaseCredit(l.tokenId, units, { value: BigInt(l.priceWeiPerUnit) * BigInt(units) }); setState('pending'); toast.info('Transaction pending… ' + short(tx.hash));
      await tx.wait(); const { data } = await api.post('/market/confirm', { txHash: tx.hash, listingId: l._id }); toast.success('Transaction successful'); nav('/tx/' + data._id);
    } catch (x) { setState('idle'); toast.error(walletError(x) || errMsg(x)); } };
  return (
    <Modal onClose={state === 'idle' ? onClose : () => {}}>
      <div className="d-flex justify-content-between mb-3"><h4 className="fw-bold"><i className="bi bi-cart3 text-g me-2" />Buy Carbon Credits</h4><button className="btn-close" onClick={onClose} disabled={state !== 'idle'} /></div>
      <div className="row g-3"><div className="col-md-5"><div className="projbox"><i className="bi bi-cloud-check text-g" style={{ fontSize: '3rem' }} /><h5 className="fw-bold mb-0">{l.company?.name}</h5><div className="small mb-2">{l.project}</div><Badge kind="ok" icon="bi-patch-check-fill">Verified Project</Badge><p className="small mt-2 mb-0">Credits issued from verifier-approved emission reductions.</p></div></div>
        <div className="col-md-7"><table className="table table-borderless"><tbody>
          <tr><td>Available Credits</td><td className="text-end fw-bold">{l.quantity} Credits</td></tr><tr><td>Price per Credit</td><td className="text-end fw-bold">{inr(l.priceInr)}</td></tr>
          <tr><td>Quantity to Buy</td><td className="text-end"><input type="number" className="form-control d-inline-block" style={{ width: 130 }} min="0.01" step="0.01" max={l.quantity} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></td></tr>
          <tr><td className="fw-bold fs-5">Total Price</td><td className="text-end fw-bold fs-5">{inr(total)}</td></tr></tbody></table>
          <div className="small text-muted">≈ {ethFromInr(total).toFixed(5)} ETH · Seller {short(l.sellerWallet)} · Buyer {short(w.account)}<br />Contract {short(CONTRACT_ADDRESS)} · {w.network || 'No network'} · Est. fee {fee ? `${Number(fee).toFixed(6)} ETH` : 'n/a'}</div>
          {pre?.available && <div className={'small mt-2 ' + (pre.is_suspicious ? 'text-danger' : 'text-success')}>{pre.is_suspicious ? '⚠ AI screening flags this trade as unusual. You may still proceed; an alert will go to the admin for review.' : '✓ AI screening: normal'}</div>}
          {pre && !pre.available && <div className="small text-muted mt-2">AI screening unavailable — purchase is still allowed.</div>}</div></div>
      <div className="info-blue my-3"><i className="bi bi-currency-exchange fs-3" /><span>This purchase is executed through a smart contract on the blockchain using MetaMask. You will confirm the final transaction in the MetaMask window.</span></div>
      <div className="d-flex justify-content-center gap-3"><button className="btn btn-outline-cc px-4" onClick={onClose} disabled={state !== 'idle'}>Cancel</button>
        <button className="btn btn-cc px-4" onClick={confirm} disabled={state !== 'idle'}>{state === 'signing' ? 'Waiting for MetaMask…' : state === 'pending' ? 'Mining…' : <><span className="me-2">🦊</span>Confirm with MetaMask</>}</button></div>
    </Modal>);
}
function ListModal({ c, onClose, done }) {
  const w = useWallet(); const [price, setPrice] = useState(110); const [busy, setBusy] = useState(false);
  const go = async () => { if (!w.account) return toast.error('Connect MetaMask first'); if (!(price > 0)) return toast.error('Enter a positive price'); setBusy(true);
    try { const k = await getContract(); const tx = await k.listForSale(c.tokenId, inrToWeiPerUnit(Number(price))); toast.info('Listing transaction pending…'); await tx.wait(); await api.post('/market/listings', { tokenId: c.tokenId, priceInr: Number(price), txHash: tx.hash }); toast.success('Listed on marketplace'); done(); }
    catch (x) { toast.error(walletError(x) || errMsg(x)); } setBusy(false); };
  return <Modal onClose={onClose}><h4 className="fw-bold">Create Listing</h4><p>CA-{1000 + c.tokenId} · {c.project} · {c.quantity} credits (entire batch is listed)</p>
    <label className="form-label">Price per credit (₹) ≈ {ethFromInr(price).toFixed(6)} ETH</label><input type="number" className="form-control mb-3" value={price} onChange={(e) => setPrice(e.target.value)} />
    <div className="d-flex gap-2 justify-content-end"><button className="btn btn-outline-cc" onClick={onClose}>Cancel</button><button className="btn btn-cc" disabled={busy} onClick={go}>{busy ? 'Waiting…' : 'List with MetaMask'}</button></div></Modal>;
}
export default function Marketplace() {
  const [tab, setTab] = useState('browse'); const [ls, setLs] = useState(null); const [mine, setMine] = useState([]); const [assets, setAssets] = useState([]); const [trades, setTrades] = useState([]);
  const [q, setQ] = useState(''); const [max, setMax] = useState(''); const [buy, setBuy] = useState(null); const [sell, setSell] = useState(null); const w = useWallet();
  const load = () => { api.get('/market/listings', { params: { q, maxPrice: max || undefined } }).then((r) => setLs(r.data)); api.get('/market/listings/mine').then((r) => setMine(r.data)); api.get('/credits/mine').then((r) => setAssets(r.data)); api.get('/transactions', { params: { limit: 5 } }).then((r) => setTrades(r.data.items)); };
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [q, max]); // eslint-disable-line
  return (
    <div className="page"><h1 className="page-title">Carbon Asset Exchange (Marketplace)</h1><p className="page-sub">Create carbon credits from verified emissions and trade them on the blockchain</p>
      <ul className="nav nav-pills mb-3">{[['browse', 'Browse'], ['mine', 'My Listings'], ['trades', 'Completed Trades']].map(([k, l]) => <li className="nav-item" key={k}><button className={'nav-link ' + (tab === k ? 'active bg-success' : 'text-dark')} onClick={() => setTab(k)}>{l}</button></li>)}</ul>
      {tab === 'browse' && <><div className="row g-2 mb-3"><div className="col-md-6"><input className="form-control" placeholder="Search by company or project" value={q} onChange={(e) => setQ(e.target.value)} /></div><div className="col-md-3"><input type="number" className="form-control" placeholder="Max price per credit (₹)" value={max} onChange={(e) => setMax(e.target.value)} /></div></div>
        <div className="row g-3">{ls?.map((l) => <div className="col-md-6 col-xl-4" key={l._id}><div className="listing"><div className="d-flex justify-content-between"><b>{l.company?.name}</b><span className="mono small">CA-{1000 + l.tokenId}</span></div><div className="text-muted small mb-2">{l.project}</div>
          <div className="d-flex justify-content-between"><span>Quantity</span><b>{l.quantity}</b></div><div className="d-flex justify-content-between"><span>Price / credit</span><b>{inr(l.priceInr)}</b></div><div className="d-flex justify-content-between"><span>Total value</span><b>{inr(l.priceInr * l.quantity)}</b></div>
          <div className="d-flex justify-content-between small text-muted"><span>Seller</span><span className="mono">{short(l.sellerWallet)}</span></div>
          <button className="btn btn-cc w-100 mt-2" disabled={l.sellerWallet === w.account?.toLowerCase()} onClick={() => setBuy(l)}>{l.sellerWallet === w.account?.toLowerCase() ? 'Your listing' : 'Buy Credits'}</button></div></div>)}</div>
        {ls && !ls.length && <Empty>No open listings. Issue credits and list one from “My Carbon Assets” below.</Empty>}</>}
      {tab === 'mine' && <div className="cc-card"><table className="table table-cc"><thead><tr><th>Asset</th><th>Project</th><th>Qty</th><th>Price</th><th>Total</th><th>Status</th></tr></thead><tbody>{mine.map((l) => <tr key={l._id}><td>CA-{1000 + l.tokenId}</td><td>{l.project}</td><td>{l.quantity}</td><td>{inr(l.priceInr)}</td><td>{inr(l.priceInr * l.quantity)}</td><td><Badge kind={statusBadge(l.status)}>{l.status}</Badge></td></tr>)}</tbody></table>{!mine.length && <Empty>You have no listings</Empty>}</div>}
      {tab === 'trades' && <div className="cc-card"><table className="table table-cc"><thead><tr><th>Tx</th><th>Project</th><th>Credits</th><th>Total</th><th>Date</th></tr></thead><tbody>{trades.map((t) => <tr key={t._id}><td><Hash h={t.txHash} url={explorerTx(t.txHash)} /></td><td>{t.project}</td><td>{t.quantity}</td><td>{inr(t.totalPrice)}</td><td>{new Date(t.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
      <div className="row g-3 mt-1"><div className="col-lg-7"><div className="cc-card"><h5><i className="bi bi-stack text-g me-2" />My Carbon Assets</h5><table className="table table-cc"><thead><tr><th>Asset ID</th><th>Project / Source</th><th>Credits</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {assets.map((c) => <tr key={c._id}><td>CA-{1000 + c.tokenId}</td><td>{c.project}</td><td>{c.quantity}</td><td><Badge kind={statusBadge(c.status)}>{c.status}</Badge></td><td>{c.status === 'available' || c.status === 'traded' ? <button className="btn btn-sm btn-cc" onClick={() => setSell(c)}>List</button> : <span className="text-muted">—</span>}</td></tr>)}</tbody></table>{!assets.length && <Empty>No assets</Empty>}</div></div>
        <div className="col-lg-5"><div className="cc-card"><h5><i className="bi bi-receipt text-g me-2" />Recent Exchanges</h5><table className="table table-cc"><thead><tr><th>Tx Hash</th><th>Credits</th></tr></thead><tbody>{trades.map((t) => <tr key={t._id}><td><Hash h={t.txHash} url={explorerTx(t.txHash)} /></td><td>{t.quantity}</td></tr>)}</tbody></table></div></div></div>
      {buy && <BuyModal l={buy} onClose={() => setBuy(null)} />}{sell && <ListModal c={sell} onClose={() => setSell(null)} done={() => { setSell(null); load(); }} />}
    </div>);
}
