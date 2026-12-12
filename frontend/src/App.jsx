import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import { Loading } from './components/ui';
import Login from './pages/Login'; import Register from './pages/Register'; import Forgot from './pages/Forgot';
import Dashboard from './pages/Dashboard'; import Emissions from './pages/Emissions'; import Credits from './pages/Credits'; import Marketplace from './pages/Marketplace';
import TxResult from './pages/TxResult'; import Transactions from './pages/Transactions'; import Fraud from './pages/Fraud'; import Reports from './pages/Reports';
import Verifier from './pages/Verifier'; import Admin from './pages/Admin'; import Profile from './pages/Profile'; import Settings from './pages/Settings';
function Guard({ roles, children }) { const { user } = useAuth(); return roles.includes(user.role) ? children : <Navigate to="/" replace />; }
const Home = () => { const { user } = useAuth(); return user.role === 'admin' ? <Admin /> : user.role === 'verifier' ? <Verifier /> : <Dashboard />; };
export default function App() {
  const { user, loading } = useAuth(); if (loading) return <Loading />;
  if (!user) return <Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/forgot" element={<Forgot />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  const C = ['company'];
  return (
    <Routes><Route element={<AppLayout />}>
      <Route index element={<Home />} />
      <Route path="emissions" element={<Guard roles={C}><Emissions /></Guard>} />
      <Route path="credits" element={<Guard roles={C}><Credits /></Guard>} />
      <Route path="marketplace" element={<Guard roles={C}><Marketplace /></Guard>} />
      <Route path="tx/:id" element={<Guard roles={C}><TxResult /></Guard>} />
      <Route path="reports" element={<Guard roles={C}><Reports /></Guard>} />
      <Route path="transactions" element={<Guard roles={['company', 'admin']}><Transactions /></Guard>} />
      <Route path="fraud" element={<Guard roles={['company', 'admin']}><Fraud /></Guard>} />
      <Route path="profile" element={<Profile />} /><Route path="settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route></Routes>);
}
