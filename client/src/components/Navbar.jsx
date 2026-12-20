import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const cls = ({ isActive }) => 'nav-item-link' + (isActive ? ' active' : '');
  return (
    <nav className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="brand"><span className="brand__mark">К</span>Ключ</Link>
        <div className="topbar__links">
          <NavLink to="/listings" className={cls}>Каталог</NavLink>
          <NavLink to="/match" className={cls}>Підбір житла</NavLink>
          <NavLink to="/contacts" className={cls}>Контакти</NavLink>
          {user?.role === 'client' && <>
            <NavLink to="/favorites" className={cls}>Обране</NavLink>
            <NavLink to="/my-bookings" className={cls}>Мої заявки</NavLink>
          </>}
          {user?.role === 'agent' && <NavLink to="/dashboard" className={cls}>Кабінет агента</NavLink>}
        </div>
        <div className="topbar__user">
          {user ? (
            <>
              <span className="topbar__name">{user.name}</span>
              <button className="btn btn-outline-light btn-sm" onClick={() => { logout(); navigate('/'); }}>Вийти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline-light btn-sm">Увійти</Link>
              <Link to="/register" className="btn btn-warning btn-sm">Реєстрація</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
