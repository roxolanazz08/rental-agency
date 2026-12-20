import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AMENITIES, TYPES, money } from '../constants.js';
import PropertyArt from './PropertyArt.jsx';

// Картка оголошення. Використовується на головній, у каталозі, підборі та обраному.
export default function PropertyCard({ property: p }) {
  const { user, favorites, toggleFavorite } = useAuth();
  const navigate = useNavigate();
  const fav = favorites.includes(p.id);

  const onFav = (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    toggleFavorite(p.id);
  };

  return (
    <article className="prop-card">
      <Link to={`/property/${p.id}`} className="prop-card__link">
        <div className="prop-card__cover">
          <PropertyArt id={p.id} rooms={p.rooms} type={p.type} />
          <span className="prop-card__type">{TYPES[p.type]}</span>
          {p.score !== undefined && <span className="prop-card__score">{p.score}% збіг</span>}
          <button type="button" className={`prop-card__fav ${fav ? 'is-on' : ''}`} onClick={onFav}
            aria-label={fav ? 'Прибрати з обраного' : 'Додати в обране'} aria-pressed={fav}>
            {fav ? '♥' : '♡'}
          </button>
        </div>
        <div className="prop-card__body">
          <div className="prop-card__price">{money(p.price)}<small> / міс.</small></div>
          <h3 className="prop-card__title">{p.title}</h3>
          <p className="prop-card__addr">{p.district} район, {p.address}</p>
          <ul className="prop-card__specs">
            <li>{p.rooms} кімн.</li><li>{p.area} м²</li><li>{p.floor} поверх</li>
          </ul>
          {p.reasons ? (
            <ul className="prop-card__reasons">{p.reasons.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
          ) : (
            <div className="prop-card__tags">
              {p.amenities.slice(0, 3).map((a) => <span key={a} className="tag">{AMENITIES[a]}</span>)}
              {p.pets && <span className="tag tag--gold">З тваринами</span>}
            </div>
          )}
        </div>
      </Link>
    </article>
  );
}
