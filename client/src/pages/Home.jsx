import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { DISTRICTS, money } from '../constants.js';
import PropertyCard from '../components/PropertyCard.jsx';
import StatCard from '../components/StatCard.jsx';

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [stats, setStats] = useState(null);
  const [district, setDistrict] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/properties?limit=3&sort=area_desc').then((d) => setFeatured(d.items)).catch(() => {});
    api('/stats/public').then(setStats).catch(() => {});
  }, []);

  const search = (e) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (district) q.set('district', district);
    if (maxPrice) q.set('maxPrice', maxPrice);
    navigate('/listings?' + q.toString());
  };

  return (
    <>
      <section className="hero">
        <div className="hero__text">
          <h1>Житло у Львові на потрібний термін — без пошуків по чатах</h1>
          <p>Перевірені квартири й будинки, прозорий розрахунок оренди та підтвердження заявки від агента протягом доби.</p>
        </div>
        <form className="hero__search" onSubmit={search}>
          <label>Район
            <select className="form-select" value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="">Усі райони</option>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label>Бюджет до, ₴ / міс.
            <input className="form-control" type="number" min="0" step="500" placeholder="напр. 15000" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          </label>
          <button className="btn btn-warning">Знайти житло</button>
          <Link to="/match" className="hero__alt">Не знаєте, що обрати? Заповніть анкету</Link>
        </form>
      </section>

      {stats && (
        <section className="grid-stats">
          <StatCard label="актуальних оголошень" value={stats.properties} />
          <StatCard label="районів міста" value={stats.districts} />
          <StatCard label="середня оренда" value={money(stats.avgPrice)} hint="за місяць" />
        </section>
      )}

      <section className="section">
        <div className="section__head"><h2>Просторі варіанти</h2><Link to="/listings">Увесь каталог</Link></div>
        <div className="grid-cards">{featured.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
      </section>

      <section className="section steps">
        <h2>Як це працює</h2>
        <ol>
          <li><strong>Оберіть житло.</strong> Скористайтеся фільтрами або анкетою підбору.</li>
          <li><strong>Подайте заявку.</strong> Вкажіть дату заселення й термін — вартість порахується одразу.</li>
          <li><strong>Отримайте підтвердження.</strong> Агент перевірить дати й підтвердить оренду.</li>
        </ol>
      </section>
    </>
  );
}
