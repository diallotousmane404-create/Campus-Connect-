import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [profil, setProfil] = useState(null);
  const [profilCharge, setProfilCharge] = useState(null); // id du profil déjà demandé
  const userId = session?.user?.id;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evenement, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const rechargerProfil = useCallback(async () => {
    if (!userId) return setProfil(null);
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setProfil(data);
  }, [userId]);

  useEffect(() => {
    if (userId) rechargerProfil().finally(() => setProfilCharge(userId));
    else {
      setProfil(null);
      setProfilCharge(null);
    }
  }, [userId, rechargerProfil]);

  const valeur = {
    session,
    utilisateur: session?.user ?? null,
    profil: userId && profil?.id === userId ? profil : null,
    chargement: session === undefined || Boolean(userId && profilCharge !== userId),
    estAdmin: Boolean(userId && profil?.id === userId && profil.role === 'admin'),
    rechargerProfil,
    deconnexion: () => supabase.auth.signOut(),
  };

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}
