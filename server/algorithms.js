// Алгоритми обробки даних: конфлікти дат, розрахунок вартості,
// підбір житла за вагами (matchScore), фільтрація, статистика.

const AMENITY_LABELS = {
  wifi: 'Wi-Fi', washer: 'Пральна машина', dishwasher: 'Посудомийна машина',
  ac: 'Кондиціонер', parking: 'Паркомісце', balcony: 'Балкон/тераса',
  elevator: 'Ліфт', heating: 'Автономне опалення', generator: 'Резервне живлення',
};

// 1. Додавання місяців до дати (YYYY-MM-DD)
function addMonths(dateStr, m) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + m);
  return d.toISOString().slice(0, 10);
}

// 2. Перетин проміжків [start, end) — умова: aS < bE && bS < aE
function overlaps(aS, aE, bS, bE) {
  return aS < bE && bS < aE;
}

// 3. Розрахунок вартості оренди
//    знижка: 5% від 6 міс., 10% від 12 міс.; застава = 1 міс.; комісія агентства = 50% міс. оплати
function quote(price, months) {
  const discountPct = months >= 12 ? 10 : months >= 6 ? 5 : 0;
  const rent = Math.round(price * months * (1 - discountPct / 100));
  const deposit = price;
  const commission = Math.round(price * 0.5);
  return { months, discountPct, rent, deposit, commission, total: rent + deposit + commission };
}

// 4. Фільтрація, сортування, пагінація
function queryProperties(list, q) {
  const num = (v) => (v === undefined || v === '' ? null : Number(v));
  const text = (q.q || '').trim().toLowerCase();
  const minP = num(q.minPrice), maxP = num(q.maxPrice), rooms = num(q.rooms);
  let res = list.filter((p) => {
    if (text && !(`${p.title} ${p.address} ${p.description}`.toLowerCase().includes(text))) return false;
    if (q.district && p.district !== q.district) return false;
    if (q.type && p.type !== q.type) return false;
    if (minP !== null && p.price < minP) return false;
    if (maxP !== null && p.price > maxP) return false;
    if (rooms !== null && (rooms >= 4 ? p.rooms < 4 : p.rooms !== rooms)) return false;
    if (q.furnished === 'true' && !p.furnished) return false;
    if (q.pets === 'true' && !p.pets) return false;
    return p.available;
  });
  const sorters = {
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    area_desc: (a, b) => b.area - a.area,
    new: (a, b) => b.id - a.id,
  };
  res.sort(sorters[q.sort] || sorters.new);
  const limit = Math.min(Math.max(num(q.limit) || 9, 1), 50);
  const page = Math.max(num(q.page) || 1, 1);
  const pages = Math.max(Math.ceil(res.length / limit), 1);
  return { items: res.slice((page - 1) * limit, page * limit), total: res.length, page, pages };
}

// 5. Підбір житла: зважена оцінка відповідності анкеті (0..100)
//    бюджет 30, кімнати 15, район 15, площа 10, зручності 20, тварини 5, меблі 5
function matchScore(p, prefs) {
  const reasons = [];
  let score = 0;

  const budget = Number(prefs.budget) || Infinity;
  if (p.price <= budget) { score += 30; reasons.push('Вкладається в бюджет'); }
  else {
    const over = (p.price - budget) / budget;
    if (over > 0.25) return null; // дорожче ніж на 25% — відкидаємо
    score += 30 * (1 - over / 0.25);
    reasons.push(`Дорожче бюджету на ${Math.round(over * 100)}%`);
  }

  const rooms = Number(prefs.rooms) || 0;
  if (rooms) {
    const diff = Math.abs(p.rooms - rooms);
    score += diff === 0 ? 15 : diff === 1 ? 8 : 0;
    reasons.push(diff === 0 ? 'Потрібна кількість кімнат' : `Кімнат: ${p.rooms} (бажано ${rooms})`);
  } else score += 15;

  const districts = prefs.districts || [];
  if (districts.length) {
    if (districts.includes(p.district)) { score += 15; reasons.push(`Район: ${p.district}`); }
  } else score += 15;

  const minArea = Number(prefs.minArea) || 0;
  if (minArea) {
    score += p.area >= minArea ? 10 : 10 * (p.area / minArea);
    if (p.area >= minArea) reasons.push(`Площа ${p.area} м²`);
  } else score += 10;

  const need = prefs.amenities || [];
  if (need.length) {
    const have = need.filter((a) => p.amenities.includes(a));
    score += 20 * (have.length / need.length);
    if (have.length) reasons.push(`Зручності: ${have.length} з ${need.length}`);
  } else score += 20;

  if (prefs.pets) { if (p.pets) { score += 5; reasons.push('Можна з тваринами'); } } else score += 5;
  if (prefs.furnished) { if (p.furnished) { score += 5; reasons.push('Мебльована'); } } else score += 5;

  return { score: Math.round(score), reasons };
}

function matchProperties(list, prefs, limit = 9) {
  return list
    .filter((p) => p.available)
    .map((p) => ({ p, m: matchScore(p, prefs) }))
    .filter((x) => x.m && x.m.score >= 40)
    .sort((a, b) => b.m.score - a.m.score || a.p.price - b.p.price)
    .slice(0, limit)
    .map((x) => ({ ...x.p, score: x.m.score, reasons: x.m.reasons }));
}

// 6. Статистика по районах: середня ціна, кількість, середня ціна за м²
function statsByDistrict(list) {
  const map = new Map();
  for (const p of list) {
    const s = map.get(p.district) || { district: p.district, count: 0, sumPrice: 0, sumPerM2: 0 };
    s.count++; s.sumPrice += p.price; s.sumPerM2 += p.price / p.area;
    map.set(p.district, s);
  }
  return [...map.values()]
    .map((s) => ({ district: s.district, count: s.count, avgPrice: Math.round(s.sumPrice / s.count), avgPerM2: Math.round(s.sumPerM2 / s.count) }))
    .sort((a, b) => b.avgPrice - a.avgPrice);
}

module.exports = { AMENITY_LABELS, addMonths, overlaps, quote, queryProperties, matchScore, matchProperties, statsByDistrict };
