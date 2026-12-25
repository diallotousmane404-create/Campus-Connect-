import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import Confirmation from '../../components/Confirmation.jsx';
import { Erreur, Squelettes, Vide } from '../../components/Etats.jsx';
import { useReferentiel } from '../../context/ReferentielContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { APP } from '../../config/app.js';
import { messageErreur } from '../../lib/outils.js';
import { useRequete } from '../../lib/useRequete.js';

export default function Matieres() {
  const { filieres, niveaux, semestres } = useReferentiel();
  const [p, setP] = useState({ filiere: '', niveau: '', semestre: '' });
  const [nom, setNom] = useState('');
  const [domaine, setDomaine] = useState('');
  const [enEdition, setEnEdition] = useState(null);
  const [aSupprimer, setASupprimer] = useState(null);
  const [message, setMessage] = useState('');
  const pret = p.filiere && p.niveau && p.semestre;

  const { data, erreur, chargement, recharger } = useRequete(async () => {
    if (!pret) return [];
    const { data: lignes, error } = await supabase.from('matieres').select('*')
      .eq('filiere_id', p.filiere).eq('niveau', p.niveau).eq('semestre', p.semestre).order('nom');
    if (error) throw error;
    return lignes;
  }, [p.filiere, p.niveau, p.semestre]);

  async function enregistrer(e) {
    e.preventDefault();
    const propre = nom.trim();
    if (propre.length < 2) return setMessage('Le nom doit contenir au moins 2 caractères.');
    const requete = enEdition
      ? supabase.from('matieres').update({ nom: propre, domaine: domaine || null }).eq('id', enEdition)
      : supabase.from('matieres').insert({ nom: propre, filiere_id: Number(p.filiere), niveau: p.niveau, semestre: Number(p.semestre), domaine: domaine || null });
    const { error } = await requete;
    if (error) return setMessage(messageErreur(error));
    setNom('');
    setEnEdition(null);
    setMessage('Matière enregistrée.');
    return recharger();
  }

  const liste = (cle, libelle, options) => (
    <select aria-label={libelle} className="champ" value={p[cle]}
      onChange={(e) => { setP({ ...p, [cle]: e.target.value }); setEnEdition(null); setNom(''); setMessage(''); }}>
      <option value="">{libelle}…</option>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {liste('filiere', 'Filière', filieres.map((f) => [f.id, f.nom]))}
        {liste('niveau', 'Niveau', niveaux.map((n) => [n.code, n.nom]))}
        {liste('semestre', 'Semestre', semestres.map((s) => [s.numero, s.nom]))}
      </div>
      {!pret ? <Vide titre="Choisissez filière, niveau et semestre" /> : (
        <>
          <form onSubmit={enregistrer} className="carte flex flex-col gap-2 sm:flex-row">
            <input aria-label="Nom de la matière" className="champ flex-1" placeholder="Nom de la matière (UE)" maxLength={120} required value={nom} onChange={(e) => setNom(e.target.value)} />
            <select aria-label="Discipline" className="champ" value={domaine} onChange={(e) => setDomaine(e.target.value)}>
              <option value="">Autre discipline</option>
              {APP.disciplines.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <button className="btn-principal">{enEdition ? 'Renommer' : 'Ajouter'}</button>
            {enEdition && <button type="button" className="btn-secondaire" onClick={() => { setEnEdition(null); setNom(''); }}>Annuler</button>}
          </form>
          <p role="status" className="discret">{message}</p>
          {erreur && <Erreur message={erreur} reessayer={recharger} />}
          {chargement ? <Squelettes /> : data?.length === 0 ? <Vide titre="Aucune matière" /> : (
            <ul className="space-y-2">
              {data?.map((m) => (
                <li key={m.id} className="carte flex items-center gap-2">
                  <span className="flex-1">{m.nom}</span>
                  <button type="button" className="btn-secondaire !px-3" aria-label={`Renommer ${m.nom}`} onClick={() => { setEnEdition(m.id); setNom(m.nom); setDomaine(m.domaine ?? ''); }}><Pencil size={16} aria-hidden /></button>
                  <button type="button" className="btn-danger !px-3" aria-label={`Supprimer ${m.nom}`} onClick={() => setASupprimer(m)}><Trash2 size={16} aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {aSupprimer && (
        <Confirmation titre="Supprimer cette matière ?" message={`« ${aSupprimer.nom} » sera supprimée si aucun document n'y est rattaché.`}
          action={async () => {
            const { error } = await supabase.from('matieres').delete().eq('id', aSupprimer.id);
            if (error) throw error;
            recharger();
          }}
          onFermer={() => setASupprimer(null)} />
      )}
    </div>
  );
}
