// Envoie les fichiers de import/ vers Supabase. Peut être relancé sans créer de doublons.
// Usage : SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run importer
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: cle } = process.env;
if (!url || !cle) throw new Error('Définissez SUPABASE_URL et SUPABASE_SECRET_KEY.');
const db = createClient(url, cle, { auth: { persistSession: false } });

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

const { filiere, niveau, annee, documents } = JSON.parse(await readFile('import/mpi.json', 'utf8'));
const { id: filiereId } = ok(await db.from('filieres').select('id').eq('slug', filiere).single());

for (const d of documents) {
  const cleMatiere = { filiere_id: filiereId, niveau, semestre: d.semestre, nom: d.matiere };
  ok(await db.from('matieres').upsert(cleMatiere, { onConflict: 'filiere_id,niveau,semestre,nom', ignoreDuplicates: true }));
  const { id: matiereId } = ok(await db.from('matieres').select('id').match(cleMatiere).single());

  if (ok(await db.from('documents').select('id').match({ matiere_id: matiereId, titre: d.titre })).length) {
    console.log('déjà présent :', d.titre);
    continue;
  }
  const contenu = await readFile(`import/fichiers/${d.fichier}`);
  const chemin = `import/${d.drive}.pdf`;
  ok(await db.storage.from('documents').upload(chemin, contenu, { contentType: 'application/pdf', upsert: true }));
  ok(await db.from('documents').insert({
    titre: d.titre, matiere_id: matiereId, type: d.type, enseignant: d.enseignant, annee,
    file_path: chemin, file_url: db.storage.from('documents').getPublicUrl(chemin).data.publicUrl,
    file_name: `${d.titre}.pdf`.replace(/[\\/:*?"<>|]+/g, '-'), file_size: contenu.length,
  }));
  console.log('ajouté :', d.titre);
}
