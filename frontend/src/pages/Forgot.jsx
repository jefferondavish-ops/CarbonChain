import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Logo } from '../components/ui';
import api, { errMsg } from '../services/api';
export default function Forgot() {
  const [email, setEmail] = useState(''); const [token, setToken] = useState(''); const [pw, setPw] = useState(''); const [step, setStep] = useState(1);
  const req = async (e) => { e.preventDefault(); try { const { data } = await api.post('/auth/forgot-password', { email }); toast.info(data.message); if (data.devResetToken) setToken(data.devResetToken); setStep(2); } catch (x) { toast.error(errMsg(x)); } };
  const reset = async (e) => { e.preventDefault(); try { await api.post('/auth/reset-password', { token, password: pw }); toast.success('Password updated. Please login.'); setStep(3); } catch (x) { toast.error(errMsg(x)); } };
  return (
    <div className="login-wrap" style={{ justifyContent: 'center' }}><div className="login-card" style={{ width: 'min(480px,100%)' }}>
      <div className="d-flex justify-content-center mb-3"><Logo size={44} /></div><h4 className="text-center fw-bold">Forgot Password</h4>
      {step === 1 && <form onSubmit={req} className="mt-3"><input className="form-control mb-3" type="email" placeholder="Account email" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="btn btn-cc w-100">Send reset token</button></form>}
      {step === 2 && <form onSubmit={reset} className="mt-3"><div className="alert alert-warning small">No email server is configured in this prototype. In development the token is returned by the API and filled in below.</div>
        <input className="form-control mb-2 mono" placeholder="Reset token" value={token} onChange={(e) => setToken(e.target.value)} /><input className="form-control mb-3" type="password" placeholder="New password (min 8)" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn btn-cc w-100">Set new password</button></form>}
      {step === 3 && <p className="text-center mt-3">Done. <Link to="/login" className="text-g fw-bold">Back to login</Link></p>}
      {step < 3 && <p className="text-center mt-3 mb-0"><Link to="/login" className="text-g">Back to login</Link></p>}
    </div></div>);
}
