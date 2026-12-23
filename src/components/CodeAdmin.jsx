import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../lib/supabase.js';
import { messageErreur } from '../lib/outils.js';

const MESSAGES = { refuse: 'Code incorrect.', bloque: 'Trop d’essais. Réessayez plus tard.' };

export default function CodeAdmin() {
  const { rechargerProfil } = useAuth();
  const [code, setCode] = useState('');
  const [etat, setEtat] = useState({ envoi: false, erreur: '' });

  async function envoyer(e) {
    e.preventDefault();
    setEtat({ envoi: true, erreur: '' });
    const { data, error } = await supabase.rpc('activer_admin', { code });
    if (error) return setEtat({ envoi: false, erreur: messageErreur(error) });
    if (data !== 'ok') return setEtat({ envoi: false, erreur: MESSAGES[data] });
    return rechargerProfil();
  }

  return (
    <form onSubmit={envoyer} className="carte space-y-3">
      <div>
        <label htmlFor="code-admin" className="libelle">Code d’accès admin</label>
        <input id="code-admin" type="password" required autoComplete="off" className="champ" value={code} onChange={(e) => setCode(e.target.value)} />
      </div>
      {etat.erreur && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{etat.erreur}</p>}
      <button className="btn-principal w-full" disabled={etat.envoi}>{etat.envoi ? 'Vérification…' : 'Valider le code'}</button>
    </form>
  );
}
