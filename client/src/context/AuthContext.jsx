import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('token')) { setReady(true); return; }
    api('/auth/me')
      .then((d) => { setUser(d.user); setFavorites(d.favorites); })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setReady(true));
  }, []);

  const enter = (d) => { localStorage.setItem('token', d.token); setUser(d.user); setFavorites(d.favorites); };
  const login = async (email, password) => enter(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (name, email, password) => enter(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  const logout = () => { localStorage.removeItem('token'); setUser(null); setFavorites([]); };
  const toggleFavorite = useCallback(async (id) => {
    const d = await api('/favorites/' + id, { method: 'POST' });
    setFavorites(d.favorites);
  }, []);

  return <Ctx.Provider value={{ user, favorites, ready, login, register, logout, toggleFavorite }}>{children}</Ctx.Provider>;
}
