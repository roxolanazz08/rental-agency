import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { AMENITIES, DISTRICTS } from '../constants.js';
import PageHeader from '../components/PageHeader.jsx';
import PropertyCard from '../components/PropertyCard.jsx';

export default function Match() {
  const [prefs, setPrefs] = useState({ budget: 15000, rooms: 2, minArea: '', districts: [], amenities: [], pets: false, furnished: false });
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const toggle = (key, val) => setPrefs((p) => ({ ...p, [key]: p[key].includes(val) ? p[key].filter((x) => x !== val) : [...p[key], val] }));

  const submit = async (e) => {
    e.preventDefault();
    try { setResults(await api('/match', { method: 'POST', body: prefs })); setError(''); }
    catch (err) { setError(err.message); }
  };

  return (
    <>
      <PageHeader title="Підбір житла за анкетою" subtitle="Система оцінює кожне оголошення за бюджетом, районом, площею та зручностями й показує відсоток збігу." />
      <div className="catalog">
        <form className="filters" onSubmit={submit}>
          <label>Бюджет, ₴ / міс.<input className="form-control" type="number" min="1000" step="500" required value={prefs.budget} onChange={(e) => setPrefs({ ...prefs, budget: e.target.value })} /></label>
          <label>Кімнат
            <select className="form-select" value={prefs.rooms} onChange={(e) => setPrefs({ ...prefs, rooms: e.target.value })}>
              <option value="">Не важливо</option>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>Мінімальна площа, м²<input className="form-control" type="number" min="0" value={prefs.minArea} onChange={(e) => setPrefs({ ...prefs, minArea: e.target.value })} /></label>
          <fieldset><legend>Райони</legend>
            {DISTRICTS.map((d) => <div className="form-check" key={d}><input id={'d' + d} className="form-check-input" type="checkbox" checked={prefs.districts.includes(d)} onChange={() => toggle('districts', d)} /><label htmlFor={'d' + d} className="form-check-label">{d}</label></div>)}
          </fieldset>
          <fieldset><legend>Обов’язкові зручності</legend>
            {Object.entries(AMENITIES).map(([k, v]) => <div className="form-check" key={k}><input id={'a' + k} className="form-check-input" type="checkbox" checked={prefs.amenities.includes(k)} onChange={() => toggle('amenities', k)} /><label htmlFor={'a' + k} className="form-check-label">{v}</label></div>)}
          </fieldset>
          <div className="form-check"><input id="m-pets" className="form-check-input" type="checkbox" checked={prefs.pets} onChange={(e) => setPrefs({ ...prefs, pets: e.target.checked })} /><label htmlFor="m-pets" className="form-check-label">Є тварина</label></div>
          <div className="form-check"><input id="m-furn" className="form-check-input" type="checkbox" checked={prefs.furnished} onChange={(e) => setPrefs({ ...prefs, furnished: e.target.checked })} /><label htmlFor="m-furn" className="form-check-label">Потрібні меблі</label></div>
          <button className="btn btn-primary">Підібрати</button>
        </form>
        <section>
          {error && <div className="alert alert-danger">{error}</div>}
          {results === null ? <div className="empty"><h2>Заповніть анкету</h2><p>Результати з’являться тут, відсортовані за відсотком збігу.</p></div>
            : results.length === 0 ? <div className="empty"><h2>Збігів не знайдено</h2><p>Збільште бюджет або приберіть частину обов’язкових зручностей.</p></div>
            : <div className="grid-cards grid-cards--2">{results.map((p) => <PropertyCard key={p.id} property={p} />)}</div>}
        </section>
      </div>
    </>
  );
}
