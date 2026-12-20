import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { DISTRICTS, TYPES } from '../constants.js';
import PropertyCard from '../components/PropertyCard.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Pagination from '../components/Pagination.jsx';

const EMPTY = { q: '', district: '', type: '', rooms: '', minPrice: '', maxPrice: '', furnished: '', pets: '', sort: 'new' };

export default function Listings() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ ...EMPTY, ...Object.fromEntries(params) });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const set = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  useEffect(() => {
    const q = new URLSearchParams({ page, limit: 6 });
    Object.entries(filters).forEach(([k, v]) => v && q.set(k, v));
    setLoading(true);
    const t = setTimeout(() => {
      api('/properties?' + q)
        .then((d) => { setData(d); setError(''); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [filters, page]);

  return (
    <>
      <PageHeader title="Каталог житла" subtitle={`Знайдено оголошень: ${data.total}`} />
      <div className="catalog">
        <aside className="filters">
          <label>Пошук<input className="form-control" placeholder="Назва або вулиця" value={filters.q} onChange={(e) => set('q', e.target.value)} /></label>
          <label>Район
            <select className="form-select" value={filters.district} onChange={(e) => set('district', e.target.value)}>
              <option value="">Усі</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label>Тип
            <select className="form-select" value={filters.type} onChange={(e) => set('type', e.target.value)}>
              <option value="">Будь-який</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Кімнат
            <select className="form-select" value={filters.rooms} onChange={(e) => set('rooms', e.target.value)}>
              <option value="">Будь-яка кількість</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4 і більше</option>
            </select>
          </label>
          <div className="filters__row">
            <label>Ціна від<input className="form-control" type="number" min="0" value={filters.minPrice} onChange={(e) => set('minPrice', e.target.value)} /></label>
            <label>до<input className="form-control" type="number" min="0" value={filters.maxPrice} onChange={(e) => set('maxPrice', e.target.value)} /></label>
          </div>
          <div className="form-check"><input id="f-furn" className="form-check-input" type="checkbox" checked={filters.furnished === 'true'} onChange={(e) => set('furnished', e.target.checked ? 'true' : '')} /><label htmlFor="f-furn" className="form-check-label">Мебльоване</label></div>
          <div className="form-check"><input id="f-pets" className="form-check-input" type="checkbox" checked={filters.pets === 'true'} onChange={(e) => set('pets', e.target.checked ? 'true' : '')} /><label htmlFor="f-pets" className="form-check-label">Можна з тваринами</label></div>
          <label>Сортування
            <select className="form-select" value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="new">Спочатку нові</option><option value="price_asc">Спочатку дешевші</option>
              <option value="price_desc">Спочатку дорожчі</option><option value="area_desc">За площею</option>
            </select>
          </label>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => { setFilters(EMPTY); setPage(1); }}>Скинути фільтри</button>
        </aside>
        <section>
          {error && <div className="alert alert-danger">{error}</div>}
          {loading && !data.items.length ? <p>Завантаження…</p> : data.items.length === 0 ? (
            <div className="empty"><h2>Нічого не знайдено</h2><p>Спробуйте розширити бюджет або прибрати частину фільтрів.</p></div>
          ) : (
            <div className="grid-cards grid-cards--2">{data.items.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
          )}
          <Pagination page={data.page || page} pages={data.pages} onChange={setPage} />
        </section>
      </div>
    </>
  );
}
