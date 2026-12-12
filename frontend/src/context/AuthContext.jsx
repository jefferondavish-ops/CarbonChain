import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
const Ctx = createContext(null); export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); const [loading, setLoading] = useState(true);
  const save = (token, u, remember) => { localStorage.removeItem('cc_token'); sessionStorage.removeItem('cc_token'); (remember ? localStorage : sessionStorage).setItem('cc_token', token); setUser(u); };
  useEffect(() => { (localStorage.getItem('cc_token') || sessionStorage.getItem('cc_token')) ? api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => {}).finally(() => setLoading(false)) : setLoading(false); }, []);
  const login = async (email, password, remember) => { const { data } = await api.post('/auth/login', { email, password, remember }); save(data.token, data.user, remember); return data.user; };
  const finishWallet = (data) => save(data.token, data.user, false);
  const logout = () => { localStorage.removeItem('cc_token'); sessionStorage.removeItem('cc_token'); setUser(null); };
  const refresh = async () => setUser((await api.get('/auth/me')).data.user);
  return <Ctx.Provider value={{ user, loading, login, finishWallet, logout, refresh }}>{children}</Ctx.Provider>;
}
