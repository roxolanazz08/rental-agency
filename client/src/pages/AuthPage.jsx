import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (isLogin) await login(f.email, f.password); else await register(f.name, f.email, f.password);
      navigate('/');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <h1>{isLogin ? 'Вхід' : 'Реєстрація клієнта'}</h1>
      <form onSubmit={submit}>
        {!isLogin && <label>Ім’я<input className="form-control" required minLength="2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>}
        <label>Email<input className="form-control" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>Пароль<input className="form-control" type="password" required minLength="6" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <button className="btn btn-primary w-100" disabled={busy}>{isLogin ? 'Увійти' : 'Створити акаунт'}</button>
      </form>
      <p className="mt-3">{isLogin ? <>Немає акаунта? <Link to="/register">Зареєструватися</Link></> : <>Вже є акаунт? <Link to="/login">Увійти</Link></>}</p>
      {isLogin && <p className="text-muted small">Демо: клієнт <code>client@rent.ua</code> / <code>client123</code>, агент <code>agent@rent.ua</code> / <code>agent123</code></p>}
    </div>
  );
}
