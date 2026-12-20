import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AMENITIES, TYPES, money, dateUa, todayISO } from '../constants.js';
import PropertyArt from '../components/PropertyArt.jsx';

export default function PropertyDetails() {
  const { id } = useParams();
  const { user, favorites, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [busy, setBusy] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ startDate: todayISO(), months: 6, note: '' });
  const [quote, setQuote] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    api('/properties/' + id).then(setP).catch((e) => setError(e.message));
    api(`/properties/${id}/busy`).then(setBusy).catch(() => {});
  }, [id]);

  useEffect(() => {
    const m = Number(form.months);
    if (!(m >= 1 && m <= 24)) { setQuote(null); return; }
    api(`/properties/${id}/quote?months=${m}`).then(setQuote).catch(() => setQuote(null));
  }, [id, form.months]);

  const submit = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    try {
      await api('/bookings', { method: 'POST', body: { propertyId: +id, ...form, months: Number(form.months) } });
      setMsg({ type: 'success', text: 'Заявку надіслано. Статус можна переглянути у розділі «Мої заявки».' });
    } catch (err) { setMsg({ type: 'danger', text: err.message }); }
  };

  if (error) return <div className="empty"><h2>{error}</h2><Link to="/listings">До каталогу</Link></div>;
  if (!p) return <p>Завантаження…</p>;
  const fav = favorites.includes(p.id);

  return (
    <div className="details">
      <div className="details__main">
        <div className="details__art"><PropertyArt id={p.id} rooms={p.rooms} type={p.type} /></div>
        <div className="details__head">
          <div>
            <h1>{p.title}</h1>
            <p className="text-muted">{p.district} район, {p.address}</p>
          </div>
          {user?.role === 'client' && (
            <button className="btn btn-outline-primary" onClick={() => toggleFavorite(p.id)}>{fav ? '♥ В обраному' : '♡ В обране'}</button>
          )}
        </div>
        <dl className="specs">
          <div><dt>Тип</dt><dd>{TYPES[p.type]}</dd></div>
          <div><dt>Кімнат</dt><dd>{p.rooms}</dd></div>
          <div><dt>Площа</dt><dd>{p.area} м²</dd></div>
          <div><dt>Поверх</dt><dd>{p.floor}</dd></div>
          <div><dt>Меблі</dt><dd>{p.furnished ? 'є' : 'немає'}</dd></div>
          <div><dt>Тварини</dt><dd>{p.pets ? 'дозволено' : 'ні'}</dd></div>
        </dl>
        <h2 className="h5">Опис</h2>
        <p>{p.description}</p>
        <h2 className="h5">Зручності</h2>
        <div className="prop-card__tags">{p.amenities.map((a) => <span key={a} className="tag">{AMENITIES[a]}</span>)}</div>
        <h2 className="h5 mt-4">Зайняті періоди</h2>
        {busy.length ? <ul>{busy.map((b, i) => <li key={i}>{dateUa(b.startDate)} — {dateUa(b.endDate)}</li>)}</ul> : <p>Житло вільне — обирайте будь-яку дату.</p>}
      </div>

      <aside className="booking">
        <div className="booking__price">{money(p.price)}<small> / міс.</small></div>
        {user?.role === 'agent' ? <p>Агенти не подають заявки. Керуйте оголошенням у кабінеті.</p> : (
          <form onSubmit={submit}>
            <label>Дата заселення
              <input className="form-control" type="date" min={todayISO()} required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </label>
            <label>Термін, місяців (1–24)
              <input className="form-control" type="number" min="1" max="24" required value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} />
            </label>
            <label>Коментар
              <textarea className="form-control" rows="2" maxLength="300" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            {quote && (
              <table className="quote">
                <tbody>
                  <tr><td>Оренда за {quote.months} міс.{quote.discountPct > 0 && ` (−${quote.discountPct}%)`}</td><td>{money(quote.rent)}</td></tr>
                  <tr><td>Застава (повертається)</td><td>{money(quote.deposit)}</td></tr>
                  <tr><td>Комісія агентства</td><td>{money(quote.commission)}</td></tr>
                  <tr className="quote__total"><td>До сплати на старті</td><td>{money(quote.total)}</td></tr>
                </tbody>
              </table>
            )}
            {msg.text && <div className={`alert alert-${msg.type} py-2`}>{msg.text}</div>}
            <button className="btn btn-primary w-100">{user ? 'Надіслати заявку' : 'Увійдіть, щоб подати заявку'}</button>
          </form>
        )}
      </aside>
    </div>
  );
}
