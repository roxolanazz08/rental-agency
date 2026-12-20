export const AMENITIES = {
  wifi: 'Wi-Fi', washer: 'Пральна машина', dishwasher: 'Посудомийна машина',
  ac: 'Кондиціонер', parking: 'Паркомісце', balcony: 'Балкон/тераса',
  elevator: 'Ліфт', heating: 'Автономне опалення', generator: 'Резервне живлення',
};
export const DISTRICTS = ['Галицький', 'Франківський', 'Шевченківський', 'Сихівський', 'Залізничний', 'Личаківський'];
export const TYPES = { apartment: 'Квартира', house: 'Будинок', studio: 'Студія' };
export const STATUS = {
  pending: ['На розгляді', 'warning'], approved: ['Підтверджено', 'success'],
  rejected: ['Відхилено', 'danger'], cancelled: ['Скасовано', 'secondary'],
};
export const money = (n) => new Intl.NumberFormat('uk-UA').format(Math.round(n)) + ' ₴';
export const dateUa = (d) => new Date(d + 'T00:00:00').toLocaleDateString('uk-UA');
export const todayISO = () => new Date().toISOString().slice(0, 10);
