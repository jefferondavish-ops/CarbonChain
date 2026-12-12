import { Link } from 'react-router-dom';
export const Logo = ({ light, size = 34 }) => (
  <div className={'logo' + (light ? ' light' : '')}>
    <svg width={size} height={size} viewBox="0 0 48 48"><path d="M8 40C6 20 18 6 42 6c0 24-12 36-30 34" fill="#2fbf5b"/><path d="M8 40C16 28 24 20 36 12" stroke="#0b5a2c" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>
    <span>Carbon<b>Chain</b></span>
  </div>);
export const Kpi = ({ tone, icon, label, value, sub, subClass }) => (
  <div className={'kpi k-' + tone}><div className="ic"><i className={'bi ' + icon} /></div><div><div className="l">{label}</div><div className="v">{value}</div>{sub && <div className={'s ' + (subClass || '')}>{sub}</div>}</div></div>);
export const Badge = ({ kind = 'info', icon, children }) => <span className={'badge-s b-' + kind}>{icon && <i className={'bi ' + icon} />}{children}</span>;
export const statusBadge = (s) => ({ pending: 'warn', approved: 'ok', rejected: 'bad', active: 'ok', suspended: 'bad', confirmed: 'ok', open: 'warn', available: 'ok', listed: 'info', traded: 'pur', retired: 'bad', sold: 'pur', dismissed: 'info' }[s] || 'info');
export const Loading = () => <div className="text-center p-5 text-muted"><div className="spinner-border text-success" /></div>;
export const Empty = ({ children }) => <div className="text-center text-muted p-4">{children}</div>;
export const Hash = ({ h, url }) => h ? (url ? <a className="mono" href={url} target="_blank" rel="noreferrer">{h.slice(0, 6)}...{h.slice(-4)} <i className="bi bi-box-arrow-up-right" /></a> : <span className="mono" title={h}>{h.slice(0, 6)}...{h.slice(-4)}</span>) : <span className="text-muted">—</span>;
export const QA = ({ to, tone, icon, children, onClick }) => to ? <Link to={to} className={'qa qa-' + tone}><i className={'bi ' + icon} />{children}</Link> : <button className={'qa qa-' + tone} onClick={onClick}><i className={'bi ' + icon} />{children}</button>;
export const Modal = ({ onClose, children }) => <div className="modal-bk" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal-c">{children}</div></div>;
