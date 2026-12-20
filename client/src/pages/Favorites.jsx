import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import PropertyCard from '../components/PropertyCard.jsx';

export default function Favorites() {
  const { favorites } = useAuth();
  const [items, setItems] = useState(null);
  useEffect(() => { api('/favorites').then(setItems).catch(() => setItems([])); }, [favorites]);
  return (
    <>
      <PageHeader title="Обране" subtitle="Оголошення, які ви зберегли для порівняння." />
      {items === null ? <p>Завантаження…</p> : items.length === 0 ? (
        <div className="empty"><h2>Тут поки порожньо</h2><p>Натисніть ♡ на картці житла, щоб зберегти його.</p><Link to="/listings" className="btn btn-primary">Перейти до каталогу</Link></div>
      ) : <div className="grid-cards">{items.map((p) => <PropertyCard key={p.id} property={p} />)}</div>}
    </>
  );
}
