import { supabase, SUPABASE_CLE, SUPABASE_URL } from './supabase.js';
import { extension } from './outils.js';

const BUCKET = 'publications';
export const TAILLE_MAX = 50 * 1024 * 1024;
export const FORMATS = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', '3gp': 'video/3gpp',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export function validerPublication(fichier) {
  if (!FORMATS[extension(fichier.name)]) return 'Format non accepté (photo, vidéo, audio, PDF, DOCX, PPTX, XLSX).';
  if (fichier.size === 0) return 'Le fichier est vide.';
  if (fichier.size > TAILLE_MAX) return 'Le fichier dépasse 50 Mo.';
  return '';
}

export const urlFichier = (chemin) => supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl;

// XMLHttpRequest, car fetch ne donne pas la progression d'un envoi.
async function televerser(fichier, progression) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('permission denied');
  const ext = extension(fichier.name);
  const chemin = `${data.session.user.id}/${crypto.randomUUID()}.${ext}`;
  await new Promise((resoudre, rejeter) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${chemin}`);
    xhr.setRequestHeader('Authorization', `Bearer ${data.session.access_token}`);
    xhr.setRequestHeader('apikey', SUPABASE_CLE);
    xhr.setRequestHeader('Content-Type', FORMATS[ext]);
    xhr.upload.onprogress = (e) => e.lengthComputable && progression(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resoudre() : rejeter(new Error(xhr.responseText)));
    xhr.onerror = () => rejeter(new Error('network'));
    xhr.send(fichier);
  });
  return { file_path: chemin, file_name: fichier.name.slice(-255), file_type: FORMATS[ext], file_size: fichier.size };
}

export async function publier(texte, fichier, progression) {
  const champs = fichier ? await televerser(fichier, progression) : {};
  const { error } = await supabase.from('publications').insert({ texte, ...champs });
  if (error) {
    if (champs.file_path) await supabase.storage.from(BUCKET).remove([champs.file_path]);
    throw error;
  }
}

export async function supprimerPublication(p) {
  // Le fichier d'abord : tant que la ligne existe, un nouvel essai reste possible.
  if (p.file_path) {
    const { error } = await supabase.storage.from(BUCKET).remove([p.file_path]);
    if (error) throw error;
  }
  const { data, error } = await supabase.from('publications').delete().eq('id', p.id).select('id');
  if (error) throw error;
  if (!data.length) throw new Error('permission denied');
}

export async function listerPublications({ favoris, limite }) {
  let q = supabase.from('publications_vue').select('*', { count: 'exact' });
  if (favoris) q = q.eq('favori', true);
  const { data, error, count } = await q.order('created_at', { ascending: false }).order('id').range(0, limite - 1);
  if (error) throw error;
  return { publications: data, total: count ?? 0 };
}

// table : 'j_aime' ou 'favoris_publications'.
export async function basculer(table, publicationId, userId, actif) {
  const { error } = actif
    ? await supabase.from(table).insert({ publication_id: publicationId })
    : await supabase.from(table).delete().match({ publication_id: publicationId, user_id: userId });
  // Déjà enregistré (double toucher) : rien à signaler.
  if (error && !/duplicate key/i.test(error.message)) throw error;
}
