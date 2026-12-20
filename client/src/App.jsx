import { Routes, Route, Navigate, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Home from './pages/Home.jsx';
import Listings from './pages/Listings.jsx';
import PropertyDetails from './pages/PropertyDetails.jsx';
import Match from './pages/Match.jsx';
import Favorites from './pages/Favorites.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Contacts from './pages/Contacts.jsx';

function Protected({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="container py-5">Завантаження…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/property/:id" element={<PropertyDetails />} />
          <Route path="/match" element={<Match />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/favorites" element={<Protected role="client"><Favorites /></Protected>} />
          <Route path="/my-bookings" element={<Protected role="client"><MyBookings /></Protected>} />
          <Route path="/dashboard" element={<Protected role="agent"><Dashboard /></Protected>} />
          <Route path="*" element={<div className="empty"><h2>Сторінку не знайдено</h2><Link to="/">На головну</Link></div>} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">Ключ — агентство оренди житла у Львові · Курсова робота · НУ «Львівська політехніка»</div>
      </footer>
    </>
  );
}
