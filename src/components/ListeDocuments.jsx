import { useState } from 'react';
import CarteDocument from './CarteDocument.jsx';
import Pagination from './Pagination.jsx';
import { Erreur, Squelettes, Vide } from './Etats.jsx';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { chercherDocuments } from '../lib/documents.js';
import { useRequete } from '../lib/useRequete.js';
import { APP } from '../config/app.js';
import { supabase } from '../lib/supabase.js';

// Utilisée avec une prop "key" : la page et le filtre repartent de zéro au changement de parcours.
export default function ListeDocuments({ filiere, niveau, semestre }) {
  const { types } = useReferentiel();
  const [type, setType] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [page, setPage] = useState(1);
  const { data, erreur, chargement, recharger } = useRequete(
    () => chercherDocuments({ filiere, niveau, semestre, discipline, type, page, parPage: APP.parPage, parMatiere: true }),
    [filiere, niveau, semestre, discipline, type, page],
  );
  // Le choix par discipline n'apparaît que si les matières du semestre en ont une (MPI).
  const { data: disciplines } = useRequete(async () => {
    const r = await supabase.from('matieres').select('domaine').eq('filiere_id', filiere).eq('niveau', niveau).eq('semestre', semestre);
    if (r.error) throw r.error;
    return APP.disciplines.filter((d) => r.data.some((m) => m.domaine === d));
  }, [filiere, niveau, semestre]);

  const groupes = {};
  data?.documents.forEach((d) => { (groupes[d.matiere] ||= []).push(d); });

  return (
    <section className="space-y-4">
      {disciplines?.length > 0 && (
        <div>
          <label htmlFor="discipline" className="libelle">Discipline</label>
          <select id="discipline" className="champ" value={discipline} onChange={(e) => { setDiscipline(e.target.value); setPage(1); }}>
            <option value="">Toutes</option>
            {disciplines.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      )}

      <div role="group" aria-label="Filtrer par type" className="flex gap-2 overflow-x-auto pb-1">
        {['', ...types].map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => { setType(t); setPage(1); }}
            className={`shrink-0 ${type === t ? 'btn-principal' : 'btn-secondaire'}`}>
            {t || 'Tous'}
          </button>
        ))}
      </div>

      {chargement && <Squelettes />}
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {!chargement && !erreur && data && (
        data.documents.length === 0 ? (
          <Vide titre="Aucun document pour le moment">Revenez bientôt ou changez de filtre.</Vide>
        ) : (
          <>
            {Object.entries(groupes).map(([matiere, docs]) => (
              <div key={matiere}>
                <h2 className="mb-2 text-lg font-bold">{matiere}</h2>
                <div className="grid gap-3 md:grid-cols-2">{docs.map((d) => <CarteDocument key={d.id} doc={d} />)}</div>
              </div>
            ))}
            <Pagination page={page} total={data.total} parPage={APP.parPage} changer={setPage} />
          </>
        )
      )}
    </section>
  );
}
