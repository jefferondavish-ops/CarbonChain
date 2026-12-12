import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Logo } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import api, { errMsg } from '../services/api';
export default function Login() {
  const { login, finishWallet } = useAuth(); const w = useWallet(); const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '', remember: false }); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); if (!f.email || !f.password) return toast.error('Enter email and password'); setBusy(true);
    try { await login(f.email, f.password, f.remember); nav('/'); } catch (x) { toast.error(errMsg(x)); } setBusy(false); };
  const wallet = async () => { try {
    await w.connect(); const address = (await window.ethereum.request({ method: 'eth_accounts' }))[0];
    const { data } = await api.post('/auth/wallet-nonce', { address }); const signature = await w.signMessage(data.message);
    finishWallet((await api.post('/auth/wallet-login', { address, signature })).data); nav('/');
  } catch (x) { toast.error(x.code === 'ACTION_REJECTED' ? 'Signature rejected in MetaMask' : errMsg(x)); } };
  return (
    <div className="login-wrap">
      <div className="login-left"><Logo light size={42} />
        <h1>AI-Driven Blockchain-Based<span>Carbon Asset Exchange</span></h1>
        <p className="fs-5">A Secure and Transparent Platform for<br />Carbon Credit Trading and Management</p>
        <div className="globe"><div><i className="bi bi-cloud-arrow-down" /><b>CO₂</b></div></div>
        <div className="feat">{[['bi-cpu', 'AI\nFraud Detection'], ['bi-link-45deg', 'Blockchain\nSmart Contracts'], ['bi-leaf', 'Emission\nAccounting'], ['bi-bar-chart-fill', 'Carbon\nCredit Trading']].map(([i, t]) => <div key={t}><div className="fi"><i className={'bi ' + i} /></div>{t.split('\n').map((l) => <div key={l}>{l}</div>)}</div>)}</div>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="d-flex justify-content-center mb-2"><Logo size={48} /></div>
        <h3 className="text-center fw-bold mb-1">Login to Your Account</h3><p className="text-center text-muted small mb-4">Access the Carbon Asset Exchange and Management System</p>
        <div className="ig"><i className="bi bi-envelope" /><input type="email" placeholder="Email Address" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="ig"><i className="bi bi-lock" /><input type={show ? 'text' : 'password'} placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /><i role="button" className={'bi ' + (show ? 'bi-eye' : 'bi-eye-slash')} onClick={() => setShow(!show)} /></div>
        <div className="d-flex justify-content-between mb-3"><label className="d-flex gap-2 align-items-center"><input type="checkbox" className="form-check-input mt-0" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} />Remember Me</label><Link to="/forgot" className="text-g fw-semibold text-decoration-none">Forgot Password?</Link></div>
        <button className="btn btn-cc w-100 py-2" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        <div className="divider">or</div>
        <button type="button" className="btn btn-outline-cc w-100 py-2" onClick={wallet}><span className="me-2">🦊</span>Login with MetaMask</button>
        <p className="text-center mt-4 mb-0">Don't have an account? <Link to="/register" className="text-g fw-bold">Register Now</Link></p>
      </form>
    </div>);
}
