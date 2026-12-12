import { useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
export default function Profile() {
  const { user, refresh } = useAuth(); const w = useWallet(); const [f, setF] = useState({ name: user.name, contact: user.contact || '', walletAddress: user.walletAddress || '' });
  const save = async (e) => { e.preventDefault(); if (f.walletAddress && !/^0x[a-fA-F0-9]{40}$/.test(f.walletAddress)) return toast.error('Invalid wallet address'); try { await api.put('/auth/profile', f); await refresh(); toast.success('Profile saved'); } catch (x) { toast.error(errMsg(x)); } };
  return (
    <div className="page"><h1 className="page-title">Profile</h1><form className="cc-card mt-3" style={{ maxWidth: 640 }} onSubmit={save}>
      <label className="form-label">Name</label><input className="form-control mb-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><label className="form-label">Email</label><input className="form-control mb-2" value={user.email} disabled />
      <label className="form-label">Contact</label><input className="form-control mb-2" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
      <label className="form-label">Wallet address (required to issue / trade credits)</label><div className="input-group mb-3"><input className="form-control mono" value={f.walletAddress} onChange={(e) => setF({ ...f, walletAddress: e.target.value })} placeholder="0x…" />{w.account && <button type="button" className="btn btn-outline-cc" onClick={() => setF({ ...f, walletAddress: w.account })}>Use connected</button>}</div>
      <button className="btn btn-cc">Save</button></form></div>);
}
