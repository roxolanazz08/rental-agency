const bcrypt = require('bcryptjs');

// [назва, район, адреса, тип, ціна/міс, кімнат, площа, поверх, мебльована, тварини, зручності, опис]
const RAW = [
  ['Світла квартира біля Ринку', 'Галицький', 'вул. Руська, 12', 'apartment', 18000, 2, 58, 3, true, false, ['wifi', 'washer', 'heating', 'generator'], 'Двокімнатна квартира у серці старого міста. Високі стелі, вікна у двір, тиха вулиця.'],
  ['Студія для однієї особи', 'Франківський', 'вул. Гоголя, 7', 'studio', 9500, 1, 28, 5, true, false, ['wifi', 'washer', 'elevator'], 'Компактна студія з сучасним ремонтом, 10 хвилин до центру пішки.'],
  ['Простора трикімнатна для родини', 'Сихівський', 'просп. Червоної Калини, 62', 'apartment', 21000, 3, 85, 7, true, true, ['wifi', 'washer', 'dishwasher', 'balcony', 'elevator', 'parking'], 'Квартира у новобудові з окремим паркомісцем та дитячим майданчиком у дворі.'],
  ['Будинок із садом на Винниках', 'Личаківський', 'вул. Лісна, 3', 'house', 32000, 4, 140, 1, true, true, ['wifi', 'washer', 'parking', 'heating', 'generator', 'balcony'], 'Окремий будинок з ділянкою 6 соток, автономне опалення та резервне живлення.'],
  ['Однокімнатна біля Політехніки', 'Шевченківський', 'вул. Дж. Вашингтона, 4', 'apartment', 11000, 1, 36, 2, true, false, ['wifi', 'washer', 'heating'], 'Підійде студентам та молодим фахівцям. Поруч зупинки трамваю та супермаркет.'],
  ['Лофт у ревіталізованому будинку', 'Галицький', 'вул. Винниченка, 21', 'apartment', 24500, 2, 72, 4, true, true, ['wifi', 'washer', 'dishwasher', 'ac', 'elevator', 'generator'], 'Лофт з відкритим плануванням, цегляні стіни, кондиціонер, потужний інтернет.'],
  ['Квартира без меблів у Залізничному', 'Залізничний', 'вул. Городоцька, 150', 'apartment', 8000, 2, 52, 6, false, true, ['balcony', 'elevator', 'heating'], 'Бюджетний варіант для тих, хто має власні меблі. Дозволено тварин.'],
  ['Двоповерхова квартира з терасою', 'Франківський', 'вул. Стрийська, 45', 'apartment', 27000, 4, 120, 8, true, true, ['wifi', 'washer', 'dishwasher', 'ac', 'balcony', 'elevator', 'parking', 'generator'], 'Пентхаус з великою терасою та панорамним видом на місто.'],
  ['Затишна однокімнатна на Левандівці', 'Залізничний', 'вул. Хуторівка, 9', 'apartment', 7500, 1, 32, 3, true, false, ['wifi', 'heating'], 'Недорога квартира для однієї особи, поруч зупинка маршрутки.'],
  ['Квартира з видом на Високий Замок', 'Личаківський', 'вул. Личаківська, 33', 'apartment', 16500, 2, 55, 2, true, false, ['wifi', 'washer', 'balcony', 'heating'], 'Квартира в австрійській кам\'яниці після реставрації, видові вікна.'],
  ['Нова студія Сихів', 'Сихівський', 'вул. Стрийська, 108', 'studio', 8800, 1, 26, 9, true, true, ['wifi', 'washer', 'elevator', 'balcony'], 'Студія у новобудові, дозволено дрібних тварин, є паркінг у дворі.'],
  ['Будинок із гаражем та каміном', 'Шевченківський', 'вул. Пасічна, 71', 'house', 38000, 5, 180, 1, true, true, ['wifi', 'washer', 'dishwasher', 'parking', 'heating', 'generator', 'ac'], 'Великий будинок для сім\'ї, гараж на два авто, камін, ландшафтний двір.'],
];

module.exports = function seed() {
  const now = new Date().toISOString();
  const properties = RAW.map((r, i) => ({
    id: i + 1, title: r[0], district: r[1], address: r[2], type: r[3], price: r[4],
    rooms: r[5], area: r[6], floor: r[7], furnished: r[8], pets: r[9],
    amenities: r[10], description: r[11], available: true, createdAt: now,
  }));
  const hash = (p) => bcrypt.hashSync(p, 8);
  const users = [
    { id: 1, name: 'Олена Кравчук', email: 'agent@rent.ua', passwordHash: hash('agent123'), role: 'agent', favorites: [] },
    { id: 2, name: 'Андрій Мельник', email: 'client@rent.ua', passwordHash: hash('client123'), role: 'client', favorites: [1, 6] },
  ];
  
  const bookings = [
    { id: 1, propertyId: 1, userId: 2, startDate: '2027-01-10', endDate: '2027-07-10', months: 6, note: 'Переїзд з Києва', status: 'approved', createdAt: now },
    { id: 2, propertyId: 5, userId: 2, startDate: '2027-02-01', endDate: '2027-05-01', months: 3, note: '', status: 'pending', createdAt: now },
  ];
  return { users, properties, bookings, messages: [] };
};
