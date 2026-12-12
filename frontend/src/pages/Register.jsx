import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Logo } from '../components/ui';
import api, { errMsg } from '../services/api';
export default function Register() {
  const nav = useNavigate(); const [role, setRole] = useState('company'); const [f, setF] = useState({ name: '', email: '', password: '', contact: '', registrationNo: '', description: '', walletAddress: '' }); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault();
    if (!f.name.trim()) return toast.error('Name is required'); if (!/^\S+@\S+\.\S+$/.test(f.email)) return toast.error('Enter a valid email'); if (f.password.length < 8) return toast.error('Password needs at least 8 characters');
    if (f.walletAddress && !/^0x[a-fA-F0-9]{40}$/.test(f.walletAddress)) return toast.error('Wallet address is invalid');
    setBusy(true); try { const { data } = await api.post('/auth/register', { ...f, role }); toast.success(data.message); nav('/login'); } catch (x) { toast.error(errMsg(x)); } setBusy(false); };
  return (
    <div className="login-wrap" style={{ justifyContent: 'center' }}>
      <form className="login-card" style={{ width: 'min(640px,100%)' }} onSubmit={submit}>
        <div className="d-flex justify-content-center mb-2"><Logo size={44} /></div><h4 className="text-center fw-bold mb-3">Create Your Account</h4>
        <div className="btn-group w-100 mb-3">{[['company', 'Company'], ['verifier', 'Carbon Verifier']].map(([v, l]) => <button type="button" key={v} className={'btn ' + (role === v ? 'btn-cc' : 'btn-outline-cc')} onClick={() => setRole(v)}>{l}</button>)}</div>
        <div className="row g-2">
          <div className="col-md-6"><input className="form-control" placeholder={role === 'company' ? 'Company name' : 'Full name'} value={f.name} onChange={set('name')} /></div>
          <div className="col-md-6"><input className="form-control" type="email" placeholder="Email" value={f.email} onChange={set('email')} /></div>
          <div className="col-md-6"><input className="form-control" type="password" placeholder="Password (min 8)" value={f.password} onChange={set('password')} /></div>
          <div className="col-md-6"><input className="form-control" placeholder="Contact number" value={f.contact} onChange={set('contact')} /></div>
          {role === 'company' && <><div className="col-12"><input className="form-control" placeholder="Company registration details" value={f.registrationNo} onChange={set('registrationNo')} /></div>
            <div className="col-12"><textarea className="form-control" rows={2} placeholder="Business description" value={f.description} onChange={set('description')} /></div>
            <div className="col-12"><input className="form-control mono" placeholder="Wallet address (optional) 0x…" value={f.walletAddress} onChange={set('walletAddress')} /></div></>}
        </div>
        <p className="small text-muted mt-2">New accounts must be approved by an administrator before they can sign in.</p>
        <button className="btn btn-cc w-100 py-2" disabled={busy}>{busy ? 'Submitting…' : 'Register'}</button>
        <p className="text-center mt-3 mb-0">Already registered? <Link to="/login" className="text-g fw-bold">Login</Link></p>
      </form>
    </div>);
}
