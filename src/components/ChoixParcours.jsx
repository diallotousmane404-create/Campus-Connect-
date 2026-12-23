import { useState } from 'react';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';
import { messageErreur } from '../lib/outils.js';

export default function ChoixParcours() {
  const { filieres, niveaux } = useReferentiel();
  const { preferences, enregistrerPreferences } = useBibliotheque();
  const [filiere, setFiliere] = useState(preferences.filiere ?? '');
  const [niveau, setNiveau] = useState(preferences.niveau ?? '');
  const [message, setMessage] = useState('');

  async function valider(e) {
    e.preventDefault();
    try {
      await enregistrerPreferences({ filiere: Number(filiere), niveau });
      setMessage('Choix enregistré.');
    } catch (err) {
      setMessage(messageErreur(err));
    }
  }

  return (
    <form onSubmit={valider} className="carte space-y-3">
      <div>
        <label htmlFor="pref-filiere" className="libelle">Filière</label>
        <select id="pref-filiere" className="champ" required value={filiere} onChange={(e) => setFiliere(e.target.value)}>
          <option value="">Choisir…</option>
          {filieres.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="pref-niveau" className="libelle">Niveau</label>
        <select id="pref-niveau" className="champ" required value={niveau} onChange={(e) => setNiveau(e.target.value)}>
          <option value="">Choisir…</option>
          {niveaux.map((n) => <option key={n.code} value={n.code}>{n.nom}</option>)}
        </select>
      </div>
      <button className="btn-principal w-full">Enregistrer</button>
      <p role="status" className="discret">{message}</p>
    </form>
  );
}
