import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// <dialog> natif : focus piégé et fermeture par Échap sans bibliothèque.
export default function Modale({ titre, onFermer, large = false, children }) {
  const ref = useRef(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    const precedent = document.activeElement;
    if (!d.open) d.showModal();
    return () => precedent?.focus?.();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onFermer(); }}
      className={`m-auto w-[calc(100%-1.5rem)] rounded-2xl bg-white p-4 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100 ${large ? 'max-w-4xl' : 'max-w-lg'}`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 id={id} className="text-lg font-bold">{titre}</h2>
        <button type="button" className="btn-secondaire !px-3" onClick={onFermer} aria-label="Fermer"><X size={18} aria-hidden /></button>
      </div>
      {children}
    </dialog>
  );
}
