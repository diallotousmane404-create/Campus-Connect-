import { useState } from 'react';
import Modale from './Modale.jsx';
import { messageErreur } from '../lib/outils.js';

export default function Confirmation({ titre, message, libelle = 'Supprimer', action, onFermer }) {
  const [etat, setEtat] = useState({ envoi: false, erreur: '' });

  async function confirmer() {
    setEtat({ envoi: true, erreur: '' });
    try {
      await action();
      onFermer();
    } catch (e) {
      setEtat({ envoi: false, erreur: messageErreur(e) });
    }
  }

  return (
    <Modale titre={titre} onFermer={onFermer}>
      <p>{message}</p>
      {etat.erreur && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{etat.erreur}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn-secondaire" onClick={onFermer}>Annuler</button>
        <button type="button" className="btn-danger" disabled={etat.envoi} onClick={confirmer}>{etat.envoi ? 'Patientez…' : libelle}</button>
      </div>
    </Modale>
  );
}
