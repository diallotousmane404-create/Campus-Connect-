import { Erreur, Squelettes } from '../../components/Etats.jsx';
import { useReferentiel } from '../../context/ReferentielContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { useRequete } from '../../lib/useRequete.js';

function Barres({ titre, lignes }) {
  const max = Math.max(1, ...lignes.map((l) => l.total));
  return (
    <section className="carte">
      <h2 className="mb-3 font-bold">{titre}</h2>
      <ul className="space-y-2">
        {lignes.map((l) => (
          <li key={l.nom}>
            <div className="flex justify-between text-sm"><span>{l.nom}</span><span className="font-semibold">{l.total}</span></div>
            <div aria-hidden className="h-2 rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-2 rounded-full bg-marque-500" style={{ width: `${(l.total / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TableauDeBord() {
  const { filieres, niveaux, types } = useReferentiel();
  const { data, erreur, chargement, recharger } = useRequete(async () => {
    const { data: lignes, error } = await supabase.from('stats_documents').select('*');
    if (error) throw error;
    return lignes;
  }, []);

  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (chargement || !data) return <Squelettes />;

  const somme = (cle, valeur) => data.filter((l) => l[cle] === valeur).reduce((s, l) => s + l.total, 0);

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <p className="carte text-center md:col-span-3">
        <span className="block text-3xl font-bold">{data.reduce((s, l) => s + l.total, 0)}</span>
        <span className="discret">documents en ligne</span>
      </p>
      <Barres titre="Par filière" lignes={filieres.map((f) => ({ nom: f.code, total: somme('filiere_id', f.id) }))} />
      <Barres titre="Par niveau" lignes={niveaux.map((n) => ({ nom: n.nom, total: somme('niveau', n.code) }))} />
      <Barres titre="Par type" lignes={types.map((t) => ({ nom: t, total: somme('type', t) }))} />
    </div>
  );
}
