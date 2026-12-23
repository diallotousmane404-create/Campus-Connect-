import { useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { messageErreur } from '../lib/outils.js';

export default function FormulaireAuth({ inscriptionPermise = true }) {
  const [inscription, setInscription] = useState(false);
  const [v, setV] = useState({ prenom: '', nom: '', email: '', motdepasse: '' });
  const [etat, setEtat] = useState({ envoi: false, erreur: '', info: '' });

  async function envoyer(e) {
    e.preventDefault();
    setEtat({ envoi: true, erreur: '', info: '' });
    const identifiants = { email: v.email.trim(), password: v.motdepasse };
    const { data, error } = inscription
      ? await supabase.auth.signUp({ ...identifiants, options: { data: { nom: v.nom.trim(), prenom: v.prenom.trim() } } })
      : await supabase.auth.signInWithPassword(identifiants);
    const info = !error && inscription && !data.session ? 'Compte créé. Vérifiez votre boîte mail pour le confirmer.' : '';
    setEtat({ envoi: false, erreur: error ? messageErreur(error) : '', info });
  }

  const champ = (cle, libelle, type, extra = {}) => (
    <div>
      <label htmlFor={`auth-${cle}`} className="libelle">{libelle}</label>
      <input id={`auth-${cle}`} type={type} required className="champ" value={v[cle]}
        onChange={(e) => setV({ ...v, [cle]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <form onSubmit={envoyer} className="carte space-y-3">
      <h2 className="text-lg font-bold">{inscription ? 'Créer un compte' : 'Connexion'}</h2>
      {inscription && champ('prenom', 'Prénom', 'text', { autoComplete: 'given-name', maxLength: 80 })}
      {inscription && champ('nom', 'Nom', 'text', { autoComplete: 'family-name', maxLength: 80 })}
      {champ('email', 'Email', 'email', { autoComplete: 'email' })}
      {champ('motdepasse', 'Mot de passe', 'password', { autoComplete: inscription ? 'new-password' : 'current-password', minLength: inscription ? 8 : undefined })}
      {etat.erreur && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{etat.erreur}</p>}
      {etat.info && <p role="status" className="text-sm text-marque-700 dark:text-marque-300">{etat.info}</p>}
      <button className="btn-principal w-full" disabled={etat.envoi}>
        {etat.envoi ? 'Patientez…' : inscription ? "S'inscrire" : 'Se connecter'}
      </button>
      {inscriptionPermise && (
        <button type="button" className="btn w-full underline" onClick={() => { setInscription(!inscription); setEtat({ envoi: false, erreur: '', info: '' }); }}>
          {inscription ? "J'ai déjà un compte" : 'Créer un compte'}
        </button>
      )}
    </form>
  );
}
