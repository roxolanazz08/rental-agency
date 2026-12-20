# Ключ — веб-орієнтована система роботи агентства з питань оренди житла

Курсова робота з дисципліни «Веб-технології та веб-дизайн».

## Стек
- **Frontend:** React 18, React Router, Vite, Bootstrap 5 (CSS-фреймворк) + власні Flexbox/Grid-стилі
- **Backend:** Node.js, Express, JWT-авторизація (bcryptjs)
- **Збереження даних:** локальний JSON-файл `server/data/db.json` (створюється автоматично)

## Запуск (3 команди)
```bash
npm run setup     # 1. завантаження пакетів (server + client)
npm run build     # 2. збірка проєкту
npm start         # 3. запуск сервера -> http://localhost:5000
```
Режим розробки: `npm run dev:server` і в іншому терміналі `npm run dev:client` (http://localhost:5173).
Тести: `npm test --prefix server`.

## Демо-акаунти
| Роль   | Email           | Пароль    |
|--------|-----------------|-----------|
| Клієнт | client@rent.ua  | client123 |
| Агент  | agent@rent.ua   | agent123  |

Щоб скинути дані до початкових — зупиніть сервер і видаліть `server/data/db.json`.

## Структура
```
server/  index.js (REST API) · algorithms.js (алгоритми) · db.js · seed.js · test.js
client/src/
  components/  Navbar, PropertyCard, PropertyArt, StatCard, PageHeader, Pagination
  pages/       Home, Listings, PropertyDetails, Match, Favorites, MyBookings, Dashboard, AuthPage, Contacts
  context/     AuthContext
```

## Відповідність вимогам
| Вимога | Реалізація |
|---|---|
| JS-фреймворк | React |
| Компонентний підхід (3+ місця) | `PropertyCard` — Головна, Каталог, Підбір, Обране; `StatCard` — Головна, Кабінет; `PageHeader` — 7 сторінок |
| Верстка Flexbox/Grid, CSS-фреймворк | Bootstrap + `styles.css` (flex: навігація, grid: каталог, картки, деталі) |
| Бекенд NodeJS + фреймворк | Express |
| Збереження даних | локальні файли (JSON) |
| Автоматизація | `npm run setup` / `build` / `start` |
| Сторінок | 9 маршрутів + 404 |
| Алгоритми | `server/algorithms.js`: перетин періодів, розрахунок вартості зі знижками, зважений підбір житла, фільтрація/сортування/пагінація, статистика по районах, автовідхилення заявок, що перетинаються |
