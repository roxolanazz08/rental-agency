// Функціональні тести API та алгоритмів. Запуск: npm test --prefix server
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const alg = require('./algorithms');

// тести працюють з окремою копією БД, щоб не чіпати робочі дані
const DB = path.join(__dirname, 'data', 'db.json');
const BACKUP = DB + '.bak';
if (fs.existsSync(DB)) fs.copyFileSync(DB, BACKUP);
fs.rmSync(DB, { force: true });

const app = require('./index');
let passed = 0, failed = 0;
const results = [];
async function t(name, fn) {
  try { await fn(); passed++; results.push(['OK  ', name]); }
  catch (e) { failed++; results.push(['FAIL', `${name} -> ${e.message}`]); }
}

(async () => {
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const call = async (p, { method = 'GET', body, token } = {}) => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json() };
  };

  // --- Алгоритми ---
  await t('overlaps: перетин періодів', () => {
    assert.ok(alg.overlaps('2027-01-01', '2027-03-01', '2027-02-01', '2027-04-01'));
    assert.ok(!alg.overlaps('2027-01-01', '2027-03-01', '2027-03-01', '2027-04-01'));
  });
  await t('addMonths: +6 місяців', () => assert.strictEqual(alg.addMonths('2027-01-10', 6), '2027-07-10'));
  await t('quote: знижка 5% на 6 місяців', () => {
    const q = alg.quote(10000, 6);
    assert.strictEqual(q.discountPct, 5); assert.strictEqual(q.rent, 57000); assert.strictEqual(q.total, 57000 + 10000 + 5000);
  });
  await t('matchScore: дорожче на >25% відкидається', () => assert.strictEqual(alg.matchScore({ price: 20000, rooms: 2, area: 50, district: 'Галицький', amenities: [] }, { budget: 10000 }), null));

  // --- API ---
  let agent, client;
  await t('login агента', async () => { const r = await call('/auth/login', { method: 'POST', body: { email: 'agent@rent.ua', password: 'agent123' } }); assert.strictEqual(r.status, 200); agent = r.data.token; });
  await t('login: невірний пароль -> 401', async () => assert.strictEqual((await call('/auth/login', { method: 'POST', body: { email: 'agent@rent.ua', password: 'x' } })).status, 401));
  await t('реєстрація клієнта', async () => { const r = await call('/auth/register', { method: 'POST', body: { name: 'Тест Клієнт', email: 'test@x.ua', password: 'secret1' } }); assert.strictEqual(r.status, 201); client = r.data.token; });
  await t('реєстрація: дублікат email -> 409', async () => assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'Тест', email: 'test@x.ua', password: 'secret1' } })).status, 409));
  await t('GET /properties: пагінація та фільтр району', async () => { const r = await call('/properties?district=Галицький'); assert.ok(r.data.total >= 2 && r.data.items.every((p) => p.district === 'Галицький')); });
  await t('GET /properties: сортування за ціною', async () => { const r = await call('/properties?sort=price_asc&limit=50'); const prices = r.data.items.map((p) => p.price); assert.deepStrictEqual(prices, [...prices].sort((a, b) => a - b)); });
  await t('POST /match: результати відсортовані за score', async () => { const r = await call('/match', { method: 'POST', body: { budget: 15000, rooms: 2, amenities: ['wifi'] } }); const s = r.data.map((p) => p.score); assert.ok(s.length > 0); assert.deepStrictEqual(s, [...s].sort((a, b) => b - a)); });
  await t('POST /properties без авторизації -> 401', async () => assert.strictEqual((await call('/properties', { method: 'POST', body: {} })).status, 401));
  await t('POST /properties клієнтом -> 403', async () => assert.strictEqual((await call('/properties', { method: 'POST', token: client, body: {} })).status, 403));
  await t('POST /properties: валідація -> 400', async () => assert.strictEqual((await call('/properties', { method: 'POST', token: agent, body: { title: 'x' } })).status, 400));
  await t('CRUD оголошення агентом', async () => {
    const body = { title: 'Тестова квартира', district: 'Сихівський', address: 'вул. Тестова, 1', price: 9000, rooms: 1, area: 30 };
    const c = await call('/properties', { method: 'POST', token: agent, body }); assert.strictEqual(c.status, 201);
    const u = await call('/properties/' + c.data.id, { method: 'PUT', token: agent, body: { ...body, price: 9500 } }); assert.strictEqual(u.data.price, 9500);
    const d = await call('/properties/' + c.data.id, { method: 'DELETE', token: agent }); assert.strictEqual(d.status, 200);
    assert.strictEqual((await call('/properties/' + c.data.id)).status, 404);
  });
  await t('бронювання: у минулому -> 400', async () => assert.strictEqual((await call('/bookings', { method: 'POST', token: client, body: { propertyId: 2, startDate: '2020-01-01', months: 3 } })).status, 400));
  await t('бронювання: конфлікт із підтвердженим -> 409', async () => assert.strictEqual((await call('/bookings', { method: 'POST', token: client, body: { propertyId: 1, startDate: '2027-03-01', months: 2 } })).status, 409));
  let bid;
  await t('бронювання: успішне створення з розрахунком', async () => { const r = await call('/bookings', { method: 'POST', token: client, body: { propertyId: 2, startDate: '2027-05-01', months: 6 } }); assert.strictEqual(r.status, 201); assert.strictEqual(r.data.quote.discountPct, 5); bid = r.data.id; });
  await t('підтвердження агентом та автовідхилення перетинів', async () => {
    const other = await call('/bookings', { method: 'POST', token: client, body: { propertyId: 2, startDate: '2027-06-01', months: 2 } });
    assert.strictEqual((await call(`/bookings/${bid}/status`, { method: 'PATCH', token: agent, body: { status: 'approved' } })).status, 200);
    const all = await call('/bookings', { token: agent });
    assert.strictEqual(all.data.find((b) => b.id === other.data.id).status, 'rejected');
  });
  await t('клієнт не може підтверджувати -> 403', async () => assert.strictEqual((await call(`/bookings/${bid}/status`, { method: 'PATCH', token: client, body: { status: 'approved' } })).status, 403));
  await t('клієнт скасовує власну заявку', async () => assert.strictEqual((await call(`/bookings/${bid}/status`, { method: 'PATCH', token: client, body: { status: 'cancelled' } })).data.status, 'cancelled'));
  await t('обране: додавання/видалення', async () => { const a = await call('/favorites/3', { method: 'POST', token: client }); assert.ok(a.data.favorites.includes(3)); const b = await call('/favorites/3', { method: 'POST', token: client }); assert.ok(!b.data.favorites.includes(3)); });
  await t('статистика агента', async () => { const r = await call('/stats', { token: agent }); assert.ok(r.data.byDistrict.length > 0 && r.data.properties >= 12); });

  server.close();
  results.forEach(([s, n]) => console.log(s, n));
  console.log(`\nПройдено: ${passed}, провалено: ${failed}`);
  // відновлення робочої БД
  fs.rmSync(DB, { force: true });
  if (fs.existsSync(BACKUP)) fs.renameSync(BACKUP, DB);
  process.exit(failed ? 1 : 0);
})();
