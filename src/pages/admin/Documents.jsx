import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import Modale from '../../components/Modale.jsx';
import Confirmation from '../../components/Confirmation.jsx';
import Pagination from '../../components/Pagination.jsx';
import { Erreur, Squelettes, Vide } from '../../components/Etats.jsx';
import FormulaireDocument from './FormulaireDocument.jsx';
import { useReferentiel } from '../../context/ReferentielContext.jsx';
import { chercherDocuments } from '../../lib/documents.js';
import { supprimerDocument } from '../../lib/admin.js';
import { useRequete } from '../../lib/useRequete.js';
import { APP } from '../../config/app.js';

export default function Documents() {
  const { filieres, niveaux, types } = useReferentiel();
  const [filtres, setFiltres] = useState({ texte: '', filiere: '', niveau: '', type: '' });
  const [texteDiffere, setTexteDiffere] = useState('');
  const [page, setPage] = useState(1);
  const [aModifier, setAModifier] = useState(null);
  const [aSupprimer, setASupprimer] = useState(null);
  const { filiere, niveau, type } = filtres;

  useEffect(() => {
    const t = setTimeout(() => setTexteDiffere(filtres.texte), 400);
    return () => clearTimeout(t);
  }, [filtres.texte]);

  const { data, erreur, chargement, recharger } = useRequete(
    () => chercherDocuments({ texte: texteDiffere, filiere, niveau, type, page, parPage: APP.parPage }),
    [texteDiffere, filiere, niveau, type, page],
  );

  const changer = (cle) => (e) => { setFiltres({ ...filtres, [cle]: e.target.value }); setPage(1); };
  const filtre = (cle, libelle, options) => (
    <select aria-label={libelle} className="champ" value={filtres[cle]} onChange={changer(cle)}>
      <option value="">{libelle} : tout</option>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );

  return (
    <div className="space-y-3">
      <input type="search" aria-label="Rechercher un document" placeholder="Rechercher…" className="champ" value={filtres.texte} onChange={changer('texte')} />
      <div className="grid gap-2 sm:grid-cols-3">
        {filtre('filiere', 'Filière', filieres.map((f) => [f.id, f.nom]))}
        {filtre('niveau', 'Niveau', niveaux.map((n) => [n.code, n.nom]))}
        {filtre('type', 'Type', types.map((t) => [t, t]))}
      </div>

      {chargement && <Squelettes />}
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {!chargement && data && (data.documents.length === 0 ? <Vide titre="Aucun document" /> : (
        <ul className="space-y-2">
          {data.documents.map((d) => (
            <li key={d.id} className="carte flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{d.titre}</p>
                <p className="discret">{d.filiere_code} {d.niveau} S{d.semestre} · {d.matiere} · {d.type}</p>
              </div>
              <button type="button" className="btn-secondaire !px-3" aria-label={`Modifier ${d.titre}`} onClick={() => setAModifier(d)}><Pencil size={16} aria-hidden /></button>
              <button type="button" className="btn-danger !px-3" aria-label={`Supprimer ${d.titre}`} onClick={() => setASupprimer(d)}><Trash2 size={16} aria-hidden /></button>
            </li>
          ))}
        </ul>
      ))}
      {data && <Pagination page={page} total={data.total} parPage={APP.parPage} changer={setPage} />}

      {aModifier && (
        <Modale titre="Modifier le document" onFermer={() => setAModifier(null)}>
          <FormulaireDocument doc={aModifier} onTermine={() => { setAModifier(null); recharger(); }} />
        </Modale>
      )}
      {aSupprimer && (
        <Confirmation titre="Supprimer ce document ?" message={`« ${aSupprimer.titre} » et son fichier seront définitivement supprimés.`}
          action={async () => {
            await supprimerDocument(aSupprimer);
            if (data?.documents.length === 1 && page > 1) setPage(page - 1);
            else recharger();
          }}
          onFermer={() => setASupprimer(null)} />
      )}
    </div>
  );
}
