import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { AMENITIES, DISTRICTS, TYPES, STATUS, money, dateUa } from '../constants.js';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';

const BLANK = { title: '', district: DISTRICTS[0], address: '', type: 'apartment', price: '', rooms: 1, area: '', floor: 1, furnished: true, pets: false, amenities: [], description: '', available: true };

function Overview() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/stats').then(setS); }, []);
  if (!s) return <p>Завантаження…</p>;
  const max = Math.max(...s.byDistrict.map((d) => d.avgPrice));
  return (
    <>
      <div className="grid-stats">
        <StatCard label="оголошень у базі" value={s.properties} />
        <StatCard label="клієнтів" value={s.clients} />
        <StatCard label="заявок на розгляді" value={s.bookings.pending} />
        <StatCard label="підтверджених оренд" value={s.bookings.approved} />
        <StatCard label="заселеність зараз" value={s.occupancy + '%'} />
        <StatCard label="комісія за підтвердженими" value={money(s.commission)} />
      </div>
      <h2 className="h5 mt-4">Середня ціна оренди за районами</h2>
      <div className="bars">
        {s.byDistrict.map((d) => (
          <div className="bars__row" key={d.district}>
            <span className="bars__name">{d.district}</span>
            <div className="bars__track"><div className="bars__fill" style={{ width: `${(d.avgPrice / max) * 100}%` }} /></div>
            <span className="bars__val">{money(d.avgPrice)} · {d.avgPerM2} ₴/м² · {d.count} шт.</span>
          </div>
        ))}
      </div>
    </>
  );
}

function PropertyForm({ initial, onSaved, onCancel }) {
  const [f, setF] = useState(initial);
  const [error, setError] = useState('');
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggleAm = (a) => set('amenities', f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a]);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(f.id ? '/properties/' + f.id : '/properties', { method: f.id ? 'PUT' : 'POST', body: f });
      onSaved();
    } catch (err) { setError(err.message); }
  };
  return (
    <form className="prop-form" onSubmit={submit}>
      <h2 className="h5">{f.id ? 'Редагування оголошення' : 'Нове оголошення'}</h2>
      <label className="span-2">Назва<input className="form-control" required value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label>Район<select className="form-select" value={f.district} onChange={(e) => set('district', e.target.value)}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></label>
      <label>Адреса<input className="form-control" required value={f.address} onChange={(e) => set('address', e.target.value)} /></label>
      <label>Тип<select className="form-select" value={f.type} onChange={(e) => set('type', e.target.value)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>Ціна, ₴ / міс.<input className="form-control" type="number" min="1" required value={f.price} onChange={(e) => set('price', e.target.value)} /></label>
      <label>Кімнат<input className="form-control" type="number" min="1" required value={f.rooms} onChange={(e) => set('rooms', e.target.value)} /></label>
      <label>Площа, м²<input className="form-control" type="number" min="1" required value={f.area} onChange={(e) => set('area', e.target.value)} /></label>
      <label>Поверх<input className="form-control" type="number" min="1" value={f.floor} onChange={(e) => set('floor', e.target.value)} /></label>
      <label className="span-2">Опис<textarea className="form-control" rows="2" value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
      <fieldset className="span-2"><legend>Зручності</legend>
        <div className="prop-card__tags">{Object.entries(AMENITIES).map(([k, v]) => (
          <div className="form-check form-check-inline" key={k}><input id={'e' + k} type="checkbox" className="form-check-input" checked={f.amenities.includes(k)} onChange={() => toggleAm(k)} /><label htmlFor={'e' + k} className="form-check-label">{v}</label></div>))}</div>
      </fieldset>
      <div className="span-2 d-flex gap-3 flex-wrap">
        <div className="form-check"><input id="p-f" type="checkbox" className="form-check-input" checked={f.furnished} onChange={(e) => set('furnished', e.target.checked)} /><label htmlFor="p-f" className="form-check-label">Мебльоване</label></div>
        <div className="form-check"><input id="p-p" type="checkbox" className="form-check-input" checked={f.pets} onChange={(e) => set('pets', e.target.checked)} /><label htmlFor="p-p" className="form-check-label">Можна з тваринами</label></div>
        <div className="form-check"><input id="p-a" type="checkbox" className="form-check-input" checked={f.available} onChange={(e) => set('available', e.target.checked)} /><label htmlFor="p-a" className="form-check-label">Показувати в каталозі</label></div>
      </div>
      {error && <div className="alert alert-danger span-2 py-2">{error}</div>}
      <div className="span-2 d-flex gap-2"><button className="btn btn-primary">Зберегти</button><button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Скасувати</button></div>
    </form>
  );
}

function Properties() {
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/properties/all').then(setList);
  useEffect(() => { load(); }, []);
  const remove = async (p) => {
    if (!window.confirm(`Видалити «${p.title}»?`)) return;
    try { await api('/properties/' + p.id, { method: 'DELETE' }); setError(''); load(); } catch (e) { setError(e.message); }
  };
  if (editing) return <PropertyForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />;
  return (
    <>
      <button className="btn btn-primary mb-3" onClick={() => setEditing(BLANK)}>+ Додати оголошення</button>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="table-wrap"><table className="table align-middle">
        <thead><tr><th>Назва</th><th>Район</th><th>Ціна</th><th>Кімн.</th><th>Статус</th><th></th></tr></thead>
        <tbody>{list.map((p) => (
          <tr key={p.id}>
            <td>{p.title}<div className="text-muted small">{p.address}</div></td><td>{p.district}</td><td>{money(p.price)}</td><td>{p.rooms}</td>
            <td><span className={`badge text-bg-${p.available ? 'success' : 'secondary'}`}>{p.available ? 'Активне' : 'Приховане'}</span></td>
            <td className="text-end text-nowrap">
              <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(p)}>Редагувати</button>
              <button className="btn btn-sm btn-outline-danger" onClick={() => remove(p)}>Видалити</button>
            </td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}

function Bookings() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/bookings').then(setList);
  useEffect(() => { load(); }, []);
  const decide = async (id, status) => {
    try { await api(`/bookings/${id}/status`, { method: 'PATCH', body: { status } }); setError(''); load(); }
    catch (e) { setError(e.message); }
  };
  if (!list) return <p>Завантаження…</p>;
  return (
    <>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="table-wrap"><table className="table align-middle">
        <thead><tr><th>Клієнт</th><th>Житло</th><th>Період</th><th>Статус</th><th></th></tr></thead>
        <tbody>{list.map((b) => (
          <tr key={b.id}>
            <td>{b.clientName}<div className="text-muted small">{b.clientEmail}</div></td>
            <td>{b.propertyTitle}<div className="text-muted small">{b.note}</div></td>
            <td>{dateUa(b.startDate)} — {dateUa(b.endDate)}<div className="text-muted small">{b.months} міс.</div></td>
            <td><span className={`badge text-bg-${STATUS[b.status][1]}`}>{STATUS[b.status][0]}</span></td>
            <td className="text-end text-nowrap">{b.status === 'pending' && <>
              <button className="btn btn-sm btn-success me-1" onClick={() => decide(b.id, 'approved')}>Підтвердити</button>
              <button className="btn btn-sm btn-outline-danger" onClick={() => decide(b.id, 'rejected')}>Відхилити</button></>}</td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}

export default function Dashboard() {
  const [tab, setTab] = useState('overview');
  const tabs = [['overview', 'Огляд'], ['properties', 'Оголошення'], ['bookings', 'Заявки']];
  return (
    <>
      <PageHeader title="Кабінет агента" subtitle="Керуйте оголошеннями та заявками клієнтів." />
      <ul className="nav nav-tabs mb-4">
        {tabs.map(([k, l]) => <li className="nav-item" key={k}><button className={`nav-link ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button></li>)}
      </ul>
      {tab === 'overview' && <Overview />}
      {tab === 'properties' && <Properties />}
      {tab === 'bookings' && <Bookings />}
    </>
  );
}
