const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { load, save, nextId } = require('./db');
const alg = require('./algorithms');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const PORT = process.env.PORT || 5000;
const DISTRICTS = ['Галицький', 'Франківський', 'Шевченківський', 'Сихівський', 'Залізничний', 'Личаківський'];
const today = () => new Date().toISOString().slice(0, 10);

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Авторизація ----------
app.use((req, _res, next) => {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) {
    try { req.user = jwt.verify(h.slice(7), SECRET); } catch { /* недійсний токен */ }
  }
  next();
});
const need = (role) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Потрібна авторизація' });
  if (role && req.user.role !== role) return res.status(403).json({ error: 'Недостатньо прав' });
  next();
};
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const sign = (u) => jwt.sign({ id: u.id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' });

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || name.trim().length < 2) return res.status(400).json({ error: "Вкажіть ім'я (мінімум 2 символи)" });
  if (!/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ error: 'Некоректний email' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'Пароль — мінімум 6 символів' });
  const db = load();
  if (db.users.some((u) => u.email === email.toLowerCase())) return res.status(409).json({ error: 'Користувач з таким email вже існує' });
  const user = { id: nextId(db.users), name: name.trim(), email: email.toLowerCase(), passwordHash: bcrypt.hashSync(password, 8), role: 'client', favorites: [] };
  db.users.push(user); save(db);
  res.status(201).json({ token: sign(user), user: publicUser(user), favorites: [] });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = load().users.find((u) => u.email === String(email || '').toLowerCase());
  if (!user || !bcrypt.compareSync(password || '', user.passwordHash)) return res.status(401).json({ error: 'Невірний email або пароль' });
  res.json({ token: sign(user), user: publicUser(user), favorites: user.favorites });
});

app.get('/api/auth/me', need(), (req, res) => {
  const user = load().users.find((u) => u.id === req.user.id);
  if (!user) return res.status(401).json({ error: 'Користувача не знайдено' });
  res.json({ user: publicUser(user), favorites: user.favorites });
});

// ---------- Довідкові дані ----------
app.get('/api/meta', (_req, res) => {
  const prices = load().properties.map((p) => p.price);
  res.json({ districts: DISTRICTS, amenities: alg.AMENITY_LABELS, minPrice: Math.min(...prices), maxPrice: Math.max(...prices) });
});

app.get('/api/stats/public', (_req, res) => {
  const list = load().properties.filter((p) => p.available);
  const avg = list.length ? Math.round(list.reduce((s, p) => s + p.price, 0) / list.length) : 0;
  res.json({ properties: list.length, districts: new Set(list.map((p) => p.district)).size, avgPrice: avg });
});

// ---------- Оголошення ----------
function validateProperty(b) {
  const errors = [];
  if (!b.title || b.title.trim().length < 5) errors.push('Назва — мінімум 5 символів');
  if (!DISTRICTS.includes(b.district)) errors.push('Оберіть район');
  if (!b.address) errors.push('Вкажіть адресу');
  if (!(Number(b.price) > 0)) errors.push('Ціна має бути більшою за 0');
  if (!(Number(b.rooms) >= 1)) errors.push('Кімнат має бути не менше 1');
  if (!(Number(b.area) > 0)) errors.push('Вкажіть площу');
  return errors;
}
const cleanProperty = (b) => ({
  title: b.title.trim(), district: b.district, address: b.address.trim(),
  type: ['apartment', 'house', 'studio'].includes(b.type) ? b.type : 'apartment',
  price: Number(b.price), rooms: Number(b.rooms), area: Number(b.area), floor: Number(b.floor) || 1,
  furnished: !!b.furnished, pets: !!b.pets,
  amenities: (b.amenities || []).filter((a) => a in alg.AMENITY_LABELS),
  description: (b.description || '').trim(), available: b.available !== false,
});

app.get('/api/properties', (req, res) => res.json(alg.queryProperties(load().properties, req.query)));

app.get('/api/properties/all', need('agent'), (_req, res) => res.json(load().properties));

app.get('/api/properties/:id', (req, res) => {
  const p = load().properties.find((x) => x.id === +req.params.id);
  if (!p) return res.status(404).json({ error: 'Оголошення не знайдено' });
  res.json(p);
});

app.get('/api/properties/:id/busy', (req, res) => {
  const busy = load().bookings
    .filter((b) => b.propertyId === +req.params.id && b.status === 'approved' && b.endDate > today())
    .map((b) => ({ startDate: b.startDate, endDate: b.endDate }));
  res.json(busy);
});

app.get('/api/properties/:id/quote', (req, res) => {
  const p = load().properties.find((x) => x.id === +req.params.id);
  const months = Math.round(Number(req.query.months));
  if (!p) return res.status(404).json({ error: 'Оголошення не знайдено' });
  if (!(months >= 1 && months <= 24)) return res.status(400).json({ error: 'Термін оренди — від 1 до 24 місяців' });
  res.json(alg.quote(p.price, months));
});

app.post('/api/properties', need('agent'), (req, res) => {
  const errors = validateProperty(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const db = load();
  const p = { id: nextId(db.properties), ...cleanProperty(req.body), createdAt: new Date().toISOString() };
  db.properties.push(p); save(db);
  res.status(201).json(p);
});

app.put('/api/properties/:id', need('agent'), (req, res) => {
  const db = load();
  const i = db.properties.findIndex((x) => x.id === +req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Оголошення не знайдено' });
  const errors = validateProperty(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  db.properties[i] = { ...db.properties[i], ...cleanProperty(req.body) };
  save(db);
  res.json(db.properties[i]);
});

app.delete('/api/properties/:id', need('agent'), (req, res) => {
  const db = load();
  const id = +req.params.id;
  if (db.bookings.some((b) => b.propertyId === id && ['pending', 'approved'].includes(b.status)))
    return res.status(409).json({ error: 'Не можна видалити: є активні заявки. Спочатку приховайте оголошення.' });
  db.properties = db.properties.filter((p) => p.id !== id);
  db.users.forEach((u) => { u.favorites = u.favorites.filter((f) => f !== id); });
  save(db);
  res.json({ ok: true });
});

// ---------- Підбір житла ----------
app.post('/api/match', (req, res) => {
  const prefs = req.body || {};
  if (!(Number(prefs.budget) > 0)) return res.status(400).json({ error: 'Вкажіть місячний бюджет' });
  res.json(alg.matchProperties(load().properties, prefs));
});

// ---------- Обране ----------
app.get('/api/favorites', need(), (req, res) => {
  const db = load();
  const u = db.users.find((x) => x.id === req.user.id);
  res.json(db.properties.filter((p) => u.favorites.includes(p.id)));
});

app.post('/api/favorites/:id', need(), (req, res) => {
  const db = load();
  const id = +req.params.id;
  if (!db.properties.some((p) => p.id === id)) return res.status(404).json({ error: 'Оголошення не знайдено' });
  const u = db.users.find((x) => x.id === req.user.id);
  u.favorites = u.favorites.includes(id) ? u.favorites.filter((f) => f !== id) : [...u.favorites, id];
  save(db);
  res.json({ favorites: u.favorites });
});

// ---------- Заявки на оренду ----------
const approvedConflict = (db, propertyId, s, e, ignoreId) =>
  db.bookings.find((b) => b.id !== ignoreId && b.propertyId === propertyId && b.status === 'approved' && alg.overlaps(s, e, b.startDate, b.endDate));

app.post('/api/bookings', need('client'), (req, res) => {
  const { propertyId, startDate, months, note } = req.body || {};
  const db = load();
  const p = db.properties.find((x) => x.id === +propertyId);
  const m = Math.round(Number(months));
  if (!p || !p.available) return res.status(404).json({ error: 'Оголошення недоступне' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate || '') || startDate < today()) return res.status(400).json({ error: 'Оберіть дату заселення не раніше сьогодні' });
  if (!(m >= 1 && m <= 24)) return res.status(400).json({ error: 'Термін оренди — від 1 до 24 місяців' });
  const endDate = alg.addMonths(startDate, m);
  if (approvedConflict(db, p.id, startDate, endDate)) return res.status(409).json({ error: 'Цей період вже зайнятий. Оберіть інші дати.' });
  const b = { id: nextId(db.bookings), propertyId: p.id, userId: req.user.id, startDate, endDate, months: m, note: (note || '').slice(0, 300), status: 'pending', quote: alg.quote(p.price, m), createdAt: new Date().toISOString() };
  db.bookings.push(b); save(db);
  res.status(201).json(b);
});

app.get('/api/bookings', need(), (req, res) => {
  const db = load();
  const list = req.user.role === 'agent' ? db.bookings : db.bookings.filter((b) => b.userId === req.user.id);
  res.json(list.map((b) => {
    const p = db.properties.find((x) => x.id === b.propertyId);
    const u = db.users.find((x) => x.id === b.userId);
    return { ...b, propertyTitle: p ? p.title : '(видалено)', propertyPrice: p ? p.price : 0, clientName: u ? u.name : '—', clientEmail: u ? u.email : '' };
  }).sort((a, b) => b.id - a.id));
});

app.patch('/api/bookings/:id/status', need(), (req, res) => {
  const db = load();
  const b = db.bookings.find((x) => x.id === +req.params.id);
  const status = (req.body || {}).status;
  if (!b) return res.status(404).json({ error: 'Заявку не знайдено' });
  if (req.user.role === 'client') {
    if (b.userId !== req.user.id || status !== 'cancelled' || !['pending', 'approved'].includes(b.status))
      return res.status(403).json({ error: 'Клієнт може лише скасувати власну активну заявку' });
  } else {
    if (!['approved', 'rejected'].includes(status) || b.status !== 'pending')
      return res.status(400).json({ error: 'Агент може підтвердити або відхилити заявку в очікуванні' });
    if (status === 'approved') {
      if (approvedConflict(db, b.propertyId, b.startDate, b.endDate, b.id)) return res.status(409).json({ error: 'Період перетинається з уже підтвердженою орендою' });
      // автоматично відхиляємо інші заявки, що перетинаються за датами
      db.bookings.forEach((o) => {
        if (o.id !== b.id && o.propertyId === b.propertyId && o.status === 'pending' && alg.overlaps(b.startDate, b.endDate, o.startDate, o.endDate)) o.status = 'rejected';
      });
    }
  }
  b.status = status; save(db);
  res.json(b);
});

// ---------- Статистика агента ----------
app.get('/api/stats', need('agent'), (_req, res) => {
  const db = load();
  const count = (s) => db.bookings.filter((b) => b.status === s).length;
  const t = today();
  const rentedNow = new Set(db.bookings.filter((b) => b.status === 'approved' && b.startDate <= t && b.endDate > t).map((b) => b.propertyId)).size;
  const commission = db.bookings.filter((b) => b.status === 'approved').reduce((s, b) => {
    const p = db.properties.find((x) => x.id === b.propertyId);
    return s + (p ? alg.quote(p.price, b.months).commission : 0);
  }, 0);
  res.json({
    properties: db.properties.length, clients: db.users.filter((u) => u.role === 'client').length,
    bookings: { pending: count('pending'), approved: count('approved'), rejected: count('rejected'), cancelled: count('cancelled') },
    occupancy: db.properties.length ? Math.round((rentedNow / db.properties.length) * 100) : 0,
    commission, byDistrict: alg.statsByDistrict(db.properties),
  });
});

// ---------- Контакти ----------
app.post('/api/messages', (req, res) => {
  const { name, email, text } = req.body || {};
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || !text || text.length < 5) return res.status(400).json({ error: 'Заповніть імʼя, коректний email та повідомлення' });
  const db = load();
  db.messages.push({ id: nextId(db.messages), name, email, text: text.slice(0, 1000), createdAt: new Date().toISOString() });
  save(db);
  res.status(201).json({ ok: true });
});

// ---------- Роздача зібраного клієнта ----------
const DIST = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
} else {
  app.get('/', (_req, res) => res.send('Клієнт не зібрано. Виконайте: npm run build'));
}

if (require.main === module) {
  load();
  app.listen(PORT, () => console.log(`Сервер запущено: http://localhost:${PORT}`));
}
module.exports = app;
