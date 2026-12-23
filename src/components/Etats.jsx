import { AlertCircle, Inbox } from 'lucide-react';

export function Squelettes({ nombre = 3 }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Chargement…</span>
      {Array.from({ length: nombre }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

export function Vide({ titre, children }) {
  return (
    <div className="carte flex flex-col items-center gap-2 py-10 text-center">
      <Inbox className="text-marque-600" size={32} aria-hidden />
      <p className="font-semibold">{titre}</p>
      {children && <div className="discret">{children}</div>}
    </div>
  );
}

export function Erreur({ message, reessayer }) {
  return (
    <div role="alert" className="carte flex flex-col items-center gap-3 border-red-300 text-center dark:border-red-800">
      <AlertCircle className="text-red-600" aria-hidden />
      <p>{message}</p>
      {reessayer && <button type="button" className="btn-secondaire" onClick={reessayer}>Réessayer</button>}
    </div>
  );
}
