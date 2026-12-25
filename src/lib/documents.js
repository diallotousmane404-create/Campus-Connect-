import { supabase } from './supabase.js';
import { normaliser } from './outils.js';

export async function chercherDocuments({ filiere, niveau, semestre, discipline, type, texte, page = 1, parPage = 20, parMatiere = false } = {}) {
  let q = supabase.from('documents_vue').select('*', { count: 'exact' });
  if (filiere) q = q.eq('filiere_id', filiere);
  if (niveau) q = q.eq('niveau', niveau);
  if (semestre) q = q.eq('semestre', semestre);
  if (type) q = q.eq('type', type);
  if (discipline) q = q.eq('domaine', discipline);
  // Chaque mot doit apparaître dans le titre, la matière ou le type.
  if (texte) normaliser(texte).split(/\s+/).filter(Boolean).forEach((mot) => { q = q.ilike('recherche', `%${mot}%`); });
  if (parMatiere) q = q.order('matiere');
  q = q.order('created_at', { ascending: false }).order('id');
  const { data, error, count } = await q.range((page - 1) * parPage, page * parPage - 1);
  if (error) throw error;
  return { documents: data, total: count ?? 0 };
}

export async function documentsParIds(ids) {
  if (!ids.length) return [];
  const { data, error } = await supabase.from('documents_vue').select('*').in('id', ids);
  if (error) throw error;
  // Conserve l'ordre demandé.
  return ids.map((id) => data.find((d) => d.id === id)).filter(Boolean);
}
