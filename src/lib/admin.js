import { supabase, SUPABASE_CLE, SUPABASE_URL } from './supabase.js';
import { APP } from '../config/app.js';
import { extension } from './outils.js';

export function validerFichier(fichier) {
  if (!fichier) return 'Choisissez un fichier.';
  if (!APP.formats[extension(fichier.name)]) return 'Format non accepté (PDF, DOCX, PPTX, JPG, PNG, WEBP).';
  if (fichier.size === 0) return 'Le fichier est vide.';
  if (fichier.size > APP.tailleMax) return 'Le fichier dépasse 20 Mo.';
  return '';
}

// XMLHttpRequest, car fetch ne donne pas la progression d'un envoi.
export async function televerser(fichier, progression) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('permission denied');
  const ext = extension(fichier.name);
  const chemin = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;

  await new Promise((resoudre, rejeter) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${APP.bucket}/${chemin}`);
    xhr.setRequestHeader('Authorization', `Bearer ${data.session.access_token}`);
    xhr.setRequestHeader('apikey', SUPABASE_CLE);
    xhr.setRequestHeader('Content-Type', APP.formats[ext]);
    xhr.setRequestHeader('cache-control', 'max-age=31536000');
    xhr.upload.onprogress = (e) => e.lengthComputable && progression(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resoudre() : rejeter(new Error(xhr.responseText)));
    xhr.onerror = () => rejeter(new Error('network'));
    xhr.send(fichier);
  });

  const { data: publique } = supabase.storage.from(APP.bucket).getPublicUrl(chemin);
  return { file_path: chemin, file_url: publique.publicUrl, file_name: fichier.name, file_size: fichier.size };
}

export async function retirerFichier(chemin) {
  if (chemin) await supabase.storage.from(APP.bucket).remove([chemin]);
}

export async function supprimerDocument(doc) {
  // select() : sans droits, la RLS ignore la suppression sans renvoyer d'erreur.
  const { data, error } = await supabase.from('documents').delete().eq('id', doc.id).select('id');
  if (error) throw error;
  if (!data.length) throw new Error('permission denied');
  await retirerFichier(doc.file_path);
}
