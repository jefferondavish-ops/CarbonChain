import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import { Logo } from '../components/ui';
import { short } from '../services/chain';
const NAV = {
  company: [['/', 'bi-house-door', 'Dashboard'], ['/emissions', 'bi-cloud-upload', 'Emission Entry'], ['/credits', 'bi-coin', 'My Credits'], ['/marketplace', 'bi-cart3', 'Marketplace'],
    ['/transactions', 'bi-arrow-left-right', 'Transactions'], ['/fraud', 'bi-shield-check', 'AI Fraud Detection'], ['/reports', 'bi-graph-up-arrow', 'Reports'], ['/profile', 'bi-person', 'Profile'], ['/settings', 'bi-gear', 'Settings']],
  verifier: [['/', 'bi-clipboard-check', 'Verification'], ['/profile', 'bi-person', 'Profile'], ['/settings', 'bi-gear', 'Settings']],
  admin: [['/', 'bi-speedometer2', 'Admin Dashboard'], ['/fraud', 'bi-shield-check', 'AI Fraud Detection'], ['/transactions', 'bi-arrow-left-right', 'Transactions'], ['/profile', 'bi-person', 'Profile'], ['/settings', 'bi-gear', 'Settings']],
};
export default function AppLayout() {
  const { user, logout } = useAuth(); const w = useWallet(); const nav = useNavigate(); const [open, setOpen] = useState(false);
  const connect = () => w.connect().catch((e) => toast.error(e.message));
  return (
    <div className="shell">
      <aside className={'sidebar' + (open ? ' open' : '')} onClick={() => setOpen(false)}>
        <Logo light />
        <div className="userchip"><div className="avatar">{user.name[0]}</div><div><div className="fw-semibold">{user.company?.name || user.name}</div><span className="rolepill">{user.role === 'verifier' ? 'Carbon Verifier' : user.role}</span></div></div>
        <nav>{NAV[user.role].map(([to, ic, l]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-i' + (isActive ? ' active' : '')}><i className={'bi ' + ic} />{l}</NavLink>)}</nav>
        <div className="walletbox"><div className="mb-2">Connected Wallet</div>
          {w.account ? <div className="addr"><i className="bi bi-wallet2 fs-4" /><div><div>MetaMask</div><div className="mono">{short(w.account, 6, 4)} <span className="dot" /></div>{!w.supported && <div className="text-warning small">Unsupported network</div>}</div></div>
            : <button className="btn btn-sm btn-cc w-100" onClick={(e) => { e.stopPropagation(); connect(); }}><span className="dot off me-2" />Connect MetaMask</button>}</div>
      </aside>
      <div className="main">
        <header className="topbar"><button className="burger" onClick={() => setOpen(!open)}><i className="bi bi-list" /></button>
          <div><h6>AI-Driven Blockchain-Based Carbon Asset Exchange</h6><small>Carbon Credit Trading | Smart Contracts | AI Fraud Detection</small></div>
          <div className="d-flex align-items-center gap-3"><i className="bi bi-bell fs-5" />
            <div className="dropdown"><button className="btn text-white dropdown-toggle border-0" data-bs-toggle="dropdown"><span className="avatar d-inline-grid me-2" style={{ width: 34, height: 34 }}>{user.name[0]}</span>{user.name}</button>
              <ul className="dropdown-menu dropdown-menu-end"><li><button className="dropdown-item" onClick={() => nav('/profile')}>Profile</button></li><li><button className="dropdown-item" onClick={() => { logout(); nav('/login'); }}>Logout</button></li></ul></div></div>
        </header>
        <Outlet />
      </div>
    </div>);
}
