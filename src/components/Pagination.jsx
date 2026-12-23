export default function Pagination({ page, total, parPage, changer }) {
  const pages = Math.ceil(total / parPage);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-center gap-3">
      <button type="button" className="btn-secondaire" disabled={page <= 1} onClick={() => changer(page - 1)}>Précédent</button>
      <span className="discret">Page {page} sur {pages}</span>
      <button type="button" className="btn-secondaire" disabled={page >= pages} onClick={() => changer(page + 1)}>Suivant</button>
    </nav>
  );
}
