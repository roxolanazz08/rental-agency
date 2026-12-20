export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Сторінки" className="pager">
      <button className="btn btn-outline-primary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Назад</button>
      <span>Сторінка {page} з {pages}</span>
      <button className="btn btn-outline-primary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Далі</button>
    </nav>
  );
}
