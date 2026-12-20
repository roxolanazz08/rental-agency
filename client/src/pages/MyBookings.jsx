import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { STATUS, money, dateUa } from '../constants.js';
import PageHeader from '../components/PageHeader.jsx';

export default function MyBookings() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/bookings').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm('Скасувати заявку?')) return;
    try { await api(`/bookings/${id}/status`, { method: 'PATCH', body: { status: 'cancelled' } }); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <>
      <PageHeader title="Мої заявки" subtitle="Статуси подачі та підтвердження оренди." />
      {error && <div className="alert alert-danger">{error}</div>}
      {list === null ? <p>Завантаження…</p> : list.length === 0 ? (
        <div className="empty"><h2>Заявок ще немає</h2><Link to="/listings" className="btn btn-primary">Обрати житло</Link></div>
      ) : (
        <div className="table-wrap"><table className="table align-middle">
          <thead><tr><th>Житло</th><th>Період</th><th>Місяців</th><th>Статус</th><th></th></tr></thead>
          <tbody>{list.map((b) => (
            <tr key={b.id}>
              <td><Link to={`/property/${b.propertyId}`}>{b.propertyTitle}</Link><div className="text-muted small">{money(b.propertyPrice)} / міс.</div></td>
              <td>{dateUa(b.startDate)} — {dateUa(b.endDate)}</td>
              <td>{b.months}</td>
              <td><span className={`badge text-bg-${STATUS[b.status][1]}`}>{STATUS[b.status][0]}</span></td>
              <td className="text-end">{['pending', 'approved'].includes(b.status) && <button className="btn btn-sm btn-outline-danger" onClick={() => cancel(b.id)}>Скасувати</button>}</td>
            </tr>))}
          </tbody>
        </table></div>
      )}
    </>
  );
}
