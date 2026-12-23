// Préférences (filière, niveau), favoris et historique.
// Sans compte : localStorage. Avec compte : filière, niveau et favoris sont synchronisés.
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { ecrire, lire } from '../lib/outils.js';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
export const useBibliotheque = () => useContext(Ctx);

export function BibliothequeProvider({ children }) {
  const { utilisateur, profil, rechargerProfil } = useAuth();
  const userId = utilisateur?.id;
  const [preferences, setPreferences] = useState(() => lire('cc-preferences', { filiere: null, niveau: null }));
  const [favoris, setFavoris] = useState(() => lire('cc-favoris', []));
  const [historique, setHistorique] = useState(() => lire('cc-historique', []));
  const [erreurFavori, setErreurFavori] = useState('');

  useEffect(() => {
    if (profil?.filiere_id && profil?.niveau) {
      const p = { filiere: profil.filiere_id, niveau: profil.niveau };
      setPreferences(p);
      ecrire('cc-preferences', p);
    }
  }, [profil?.filiere_id, profil?.niveau]);

  useEffect(() => {
    if (!userId) {
      setFavoris(lire('cc-favoris', []));
      return undefined;
    }
    let actif = true;
    (async () => {
      // Les favoris enregistrés avant connexion rejoignent le compte.
      const invites = lire('cc-favoris', []);
      if (invites.length) {
        const resultats = await Promise.all(
          invites.map((document_id) => supabase.from('favoris').insert({ user_id: userId, document_id })),
        );
        // 23505 : déjà favori ; 23503 : document supprimé.
        if (resultats.every((r) => !r.error || ['23505', '23503'].includes(r.error.code))) ecrire('cc-favoris', []);
      }
      const { data, error } = await supabase.from('favoris').select('document_id').order('created_at', { ascending: false });
      if (actif && !error) setFavoris(data.map((f) => f.document_id));
    })();
    return () => {
      actif = false;
    };
  }, [userId]);

  async function enregistrerPreferences(p) {
    setPreferences(p);
    ecrire('cc-preferences', p);
    if (userId) {
      const { error } = await supabase.from('profiles').update({ filiere_id: p.filiere, niveau: p.niveau }).eq('id', userId);
      if (error) throw error;
      await rechargerProfil();
    }
  }

  async function basculerFavori(id) {
    const present = favoris.includes(id);
    const suivant = present ? favoris.filter((f) => f !== id) : [id, ...favoris];
    setFavoris(suivant);
    setErreurFavori('');
    if (!userId) return ecrire('cc-favoris', suivant);
    const { error } = present
      ? await supabase.from('favoris').delete().eq('user_id', userId).eq('document_id', id)
      : await supabase.from('favoris').insert({ user_id: userId, document_id: id });
    if (error) {
      setFavoris(favoris);
      setErreurFavori("Le favori n'a pas pu être enregistré.");
    }
    return undefined;
  }

  function noterConsultation(id) {
    setHistorique((h) => {
      const suivant = [id, ...h.filter((x) => x !== id)].slice(0, 10);
      ecrire('cc-historique', suivant);
      return suivant;
    });
  }

  function viderHistorique() {
    setHistorique([]);
    ecrire('cc-historique', []);
  }

  return (
    <Ctx.Provider value={{ preferences, enregistrerPreferences, favoris, basculerFavori, erreurFavori, historique, noterConsultation, viderHistorique }}>
      {children}
    </Ctx.Provider>
  );
}
