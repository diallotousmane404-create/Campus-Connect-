import { createContext, useContext } from 'react';
import { supabase } from '../lib/supabase.js';
import { useRequete } from '../lib/useRequete.js';

const Ctx = createContext(null);
export const useReferentiel = () => useContext(Ctx);

async function charger() {
  const reponses = await Promise.all([
    supabase.from('filieres').select('*').order('ordre'),
    supabase.from('niveaux').select('*').order('ordre'),
    supabase.from('semestres').select('*').order('numero'),
    supabase.from('types_document').select('*').order('ordre'),
  ]);
  const echec = reponses.find((r) => r.error);
  if (echec) throw echec.error;
  const [filieres, niveaux, semestres, types] = reponses.map((r) => r.data);
  return { filieres, niveaux, semestres, types: types.map((t) => t.code) };
}

export function ReferentielProvider({ children }) {
  const { data, erreur, chargement, recharger } = useRequete(charger, []);
  const valeur = { filieres: [], niveaux: [], semestres: [], types: [], ...data, erreur, chargement, recharger };
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}
