import { useState } from 'react';
import { Upload } from 'lucide-react';
import { useReferentiel } from '../../context/ReferentielContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { retirerFichier, televerser, validerFichier } from '../../lib/admin.js';
import { APP } from '../../config/app.js';
import { messageErreur } from '../../lib/outils.js';
import { useRequete } from '../../lib/useRequete.js';

const anneeCourante = () => {
  const d = new Date();
  const debut = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${debut}-${debut + 1}`;
};

const TYPES_AJOUT = ['Cours', 'TD', 'TP'];

// Le titre vient du nom du fichier : "TD_1-suites.pdf" devient "TD 1-suites".
const titreDepuis = (nom) => nom.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim().slice(0, 200);

const initial = (doc) => ({
  titre: doc?.titre ?? '',
  discipline: doc?.domaine ?? '',
  semestre: doc?.semestre ?? '',
  matiere: doc?.matiere_id ?? '',
  type: doc?.type ?? '',
});

// Sert à l'ajout (sans "doc") et à la modification (avec "doc").
export default function FormulaireDocument({ doc, onTermine }) {
  const { semestres } = useReferentiel();
  const [v, setV] = useState(() => initial(doc));
  const [fichier, setFichier] = useState(null);
  const [progression, setProgression] = useState(null);
  const [etat, setEtat] = useState({ envoi: false, erreur: '', succes: '' });
  const [cleFichier, setCleFichier] = useState(0);

  // La matière porte déjà la filière et le niveau : inutile de les demander.
  const { data: matieres, erreur: erreurMatieres } = useRequete(async () => {
    if (!v.discipline || !v.semestre) return [];
    let q = supabase.from('matieres').select('id, nom, niveau, filieres(code)').eq('semestre', v.semestre);
    q = v.discipline === 'Autre' ? q.is('domaine', null) : q.eq('domaine', v.discipline);
    const { data, error } = await q.order('nom');
    if (error) throw error;
    return data;
  }, [v.discipline, v.semestre]);

  const changer = (cle) => (e) => setV({ ...v, [cle]: e.target.value, ...((cle === 'semestre' || cle === 'discipline') && { matiere: '' }) });

  async function envoyer(e) {
    e.preventDefault();
    if (doc && v.titre.trim().length < 3) return setEtat({ envoi: false, erreur: 'Le titre doit contenir au moins 3 caractères.', succes: '' });
    const probleme = !doc || fichier ? validerFichier(fichier) : '';
    if (probleme) return setEtat({ envoi: false, erreur: probleme, succes: '' });
    setEtat({ envoi: true, erreur: '', succes: '' });
    let nouveau = null;
    try {
      if (fichier) {
        setProgression(0);
        nouveau = await televerser(fichier, setProgression);
      }
      let titre = doc ? v.titre.trim() : titreDepuis(fichier.name);
      if (titre.length < 3) titre = `${v.type} ${titre}`.trim().padEnd(3, '.');
      const ligne = { titre, matiere_id: Number(v.matiere), type: v.type, ...(!doc && { annee: anneeCourante() }), ...nouveau };
      const requete = doc ? supabase.from('documents').update(ligne).eq('id', doc.id) : supabase.from('documents').insert(ligne);
      const { data, error } = await requete.select('id');
      if (error) throw error;
      if (!data.length) throw new Error('permission denied');
      if (doc && nouveau) await retirerFichier(doc.file_path);
      if (onTermine) return onTermine();
      // Semestre, matière et type restent choisis pour enchaîner les envois.
      setFichier(null);
      setCleFichier((c) => c + 1);
      setEtat({ envoi: false, erreur: '', succes: `« ${titre} » publié.` });
    } catch (err) {
      await retirerFichier(nouveau?.file_path);
      setEtat({ envoi: false, erreur: messageErreur(err), succes: '' });
    }
    return setProgression(null);
  }

  // En modification, un ancien document garde son type (Examen, Corrigé…).
  const types = doc && !TYPES_AJOUT.includes(doc.type) ? [...TYPES_AJOUT, doc.type] : TYPES_AJOUT;

  const id = (cle) => `doc-${cle}`;
  const liste = (cle, libelle, options, extra = {}) => (
    <div>
      <label htmlFor={id(cle)} className="libelle">{libelle}</label>
      <select id={id(cle)} className="champ" required value={v[cle]} onChange={changer(cle)} {...extra}>
        <option value="">Choisir…</option>
        {options.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
      </select>
    </div>
  );
  const texte = (cle, libelle, extra = {}) => (
    <div>
      <label htmlFor={id(cle)} className="libelle">{libelle}</label>
      <input id={id(cle)} className="champ" value={v[cle]} onChange={changer(cle)} {...extra} />
    </div>
  );

  return (
    <form onSubmit={envoyer} className="grid gap-3 sm:grid-cols-2">
      {doc && <div className="sm:col-span-2">{texte('titre', 'Titre', { required: true, maxLength: 200 })}</div>}
      {liste('discipline', 'Discipline', [...APP.disciplines, 'Autre'].map((d) => [d, d]))}
      {liste('semestre', 'Semestre', semestres.map((s) => [s.numero, s.nom]))}
      {liste('matiere', 'Matière', (matieres ?? []).map((m) => [m.id, `${m.nom} (${m.filieres.code} ${m.niveau})`]), { disabled: !v.discipline || !v.semestre })}
      {erreurMatieres && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{erreurMatieres}</p>}
      {v.discipline && v.semestre && matieres?.length === 0 && <p className="discret sm:col-span-2">Aucune matière ici : créez-la dans l'onglet Matières.</p>}
      {liste('type', 'Type', types.map((t) => [t, t]))}
      <div>
        <label htmlFor={id('fichier')} className="libelle">Fichier (20 Mo max){doc ? ' : laisser vide pour conserver' : ''}</label>
        <input key={cleFichier} id={id('fichier')} type="file" className="champ" accept=".pdf,.docx,.pptx,.jpg,.jpeg,.png,.webp"
          required={!doc} onChange={(e) => {
            const f = e.target.files[0] ?? null;
            setFichier(f);
            setEtat({ envoi: false, erreur: f ? validerFichier(f) : '', succes: '' });
          }} />
      </div>
      {progression !== null && (
        <div className="sm:col-span-2">
          <progress className="h-3 w-full accent-marque-600" max="100" value={progression} aria-label="Progression de l'envoi" />
          <p className="discret">{progression} %</p>
        </div>
      )}
      {etat.erreur && <p role="alert" className="text-sm text-red-700 dark:text-red-400 sm:col-span-2">{etat.erreur}</p>}
      {etat.succes && <p role="status" className="text-sm text-marque-700 dark:text-marque-300 sm:col-span-2">{etat.succes}</p>}
      <button className="btn-principal sm:col-span-2" disabled={etat.envoi}>
        <Upload size={16} aria-hidden /> {etat.envoi ? 'Envoi en cours…' : doc ? 'Enregistrer' : 'Publier le document'}
      </button>
    </form>
  );
}
