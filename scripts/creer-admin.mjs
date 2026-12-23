// Crée (ou met à jour) le compte administrateur principal. Aucun mot de passe dans le code.
// Usage : SUPABASE_URL=... SUPABASE_SECRET_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run creer-admin
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: cle, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!url || !cle || !email || !password) throw new Error('Variables manquantes (voir README).');
const db = createClient(url, cle, { auth: { persistSession: false } });

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

const existant = ok(await db.from('profiles').select('id').eq('email', email.toLowerCase()).maybeSingle());
if (existant) {
  ok(await db.auth.admin.updateUserById(existant.id, { password, email_confirm: true }));
} else {
  ok(await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { prenom: 'Ousmane', nom: 'Diallo' } }));
}
ok(await db.from('profiles').update({ role: 'admin', est_principal: true }).eq('email', email.toLowerCase()).select('id').single());
console.log('Administrateur principal prêt :', email);
