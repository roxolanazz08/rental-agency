import { useState } from 'react';
import { api } from '../api.js';
import PageHeader from '../components/PageHeader.jsx';

export default function Contacts() {
  const [f, setF] = useState({ name: '', email: '', text: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { await api('/messages', { method: 'POST', body: f }); setMsg({ type: 'success', text: 'Дякуємо! Ми відповімо протягом робочого дня.' }); setF({ name: '', email: '', text: '' }); }
    catch (err) { setMsg({ type: 'danger', text: err.message }); }
  };
  return (
    <>
      <PageHeader title="Контакти" subtitle="Пишіть нам або заходьте в офіс." />
      <div className="contacts">
        <div>
          <p><strong>Адреса:</strong> м. Львів, вул. Степана Бандери, 12</p>
          <p><strong>Телефон:</strong> +38 (032) 000-00-00</p>
          <p><strong>Email:</strong> hello@kluch.example</p>
          <p><strong>Години роботи:</strong> пн–пт 9:00–18:00, сб 10:00–15:00</p>
        </div>
        <form onSubmit={submit}>
          <label>Ім’я<input className="form-control" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Email<input className="form-control" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Повідомлення<textarea className="form-control" rows="4" required minLength="5" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
          {msg.text && <div className={`alert alert-${msg.type} py-2`}>{msg.text}</div>}
          <button className="btn btn-primary">Надіслати</button>
        </form>
      </div>
    </>
  );
}
