import { useState } from 'react';
import { Upload } from 'lucide-react';
import { useReferentiel } from '../../context/ReferentielContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { retirerFichier, televerser, validerFichier } from '../../lib/admin.js';
import { messageErreur } from '../../lib/outils.js';
import { useRequete } from '../../lib/useRequete.js';

const anneeCourante = () => {
  const d = new Date();
  const debut = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${debut}-${debut + 1}`;
};

const initial = (doc) => ({
  titre: doc?.titre ?? '',
  description: doc?.description ?? '',
  filiere: doc?.filiere_id ?? '',
  niveau: doc?.niveau ?? '',
  semestre: doc?.semestre ?? '',
  matiere: doc?.matiere_id ?? '',
  type: doc?.type ?? '',
  enseignant: doc?.enseignant ?? '',
  annee: doc?.annee ?? anneeCourante(),
});

// Sert à l'ajout (sans "doc") et à la modification (avec "doc").
export default function FormulaireDocument({ doc, onTermine }) {
  const { filieres, niveaux, semestres, types } = useReferentiel();
  const [v, setV] = useState(() => initial(doc));
  const [fichier, setFichier] = useState(null);
  const [progression, setProgression] = useState(null);
  const [etat, setEtat] = useState({ envoi: false, erreur: '', succes: '' });
  const [cleFichier, setCleFichier] = useState(0);

  const pret = v.filiere && v.niveau && v.semestre;
  const { data: matieres, erreur: erreurMatieres } = useRequete(async () => {
    if (!pret) return [];
    const { data, error } = await supabase.from('matieres').select('id, nom')
      .eq('filiere_id', v.filiere).eq('niveau', v.niveau).eq('semestre', v.semestre).order('nom');
    if (error) throw error;
    return data;
  }, [v.filiere, v.niveau, v.semestre]);

  const changer = (cle) => (e) => {
    const reinitialiser = ['filiere', 'niveau', 'semestre'].includes(cle) ? { matiere: '' } : {};
    setV({ ...v, [cle]: e.target.value, ...reinitialiser });
  };

  function validation() {
    if (v.titre.trim().length < 3) return 'Le titre doit contenir au moins 3 caractères.';
    const [a, b] = v.annee.split('-').map(Number);
    if (!/^\d{4}-\d{4}$/.test(v.annee) || b !== a + 1) return "Année universitaire au format 2025-2026.";
    if (!doc || fichier) return validerFichier(fichier);
    return '';
  }

  async function envoyer(e) {
    e.preventDefault();
    const probleme = validation();
    if (probleme) return setEtat({ envoi: false, erreur: probleme, succes: '' });
    setEtat({ envoi: true, erreur: '', succes: '' });
    let nouveau = null;
    try {
      if (fichier) {
        setProgression(0);
        nouveau = await televerser(fichier, setProgression);
      }
      const ligne = {
        titre: v.titre.trim(),
        description: v.description.trim() || null,
        matiere_id: Number(v.matiere),
        type: v.type,
        enseignant: v.enseignant.trim() || null,
        annee: v.annee,
        ...nouveau,
      };
      const requete = doc ? supabase.from('documents').update(ligne).eq('id', doc.id) : supabase.from('documents').insert(ligne);
      const { data, error } = await requete.select('id');
      if (error) throw error;
      if (!data.length) throw new Error('permission denied');
      if (doc && nouveau) await retirerFichier(doc.file_path);
      if (onTermine) return onTermine();
      setV((ancien) => ({ ...ancien, titre: '', description: '' }));
      setFichier(null);
      setCleFichier((c) => c + 1);
      setEtat({ envoi: false, erreur: '', succes: 'Document publié.' });
    } catch (err) {
      await retirerFichier(nouveau?.file_path);
      setEtat({ envoi: false, erreur: messageErreur(err), succes: '' });
    }
    return setProgression(null);
  }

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
      <div className="sm:col-span-2">{texte('titre', 'Titre', { required: true, maxLength: 200 })}</div>
      <div className="sm:col-span-2">
        <label htmlFor={id('description')} className="libelle">Description (facultatif)</label>
        <textarea id={id('description')} className="champ" rows="3" maxLength={2000} value={v.description} onChange={changer('description')} />
      </div>
      {liste('filiere', 'Filière', filieres.map((f) => [f.id, f.nom]))}
      {liste('niveau', 'Niveau', niveaux.map((n) => [n.code, n.nom]))}
      {liste('semestre', 'Semestre', semestres.map((s) => [s.numero, s.nom]))}
      {liste('matiere', 'Matière (UE)', (matieres ?? []).map((m) => [m.id, m.nom]), { disabled: !pret })}
      {erreurMatieres && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{erreurMatieres}</p>}
      {pret && matieres?.length === 0 && <p className="discret sm:col-span-2">Aucune matière ici : créez-la dans l'onglet Matières.</p>}
      {liste('type', 'Type', types.map((t) => [t, t]))}
      {texte('enseignant', 'Enseignant (facultatif)', { maxLength: 120 })}
      {texte('annee', 'Année universitaire', { required: true, placeholder: '2025-2026' })}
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
