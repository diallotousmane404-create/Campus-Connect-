export const taille = (o) =>
  o < 1024 * 1024 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1).replace('.', ',')} Mo`;

export const dateFr = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

export const extension = (nom = '') => nom.split('.').pop().toLowerCase();

// Recherche sans accents, sans caractères spéciaux pour les filtres PostgREST.
export const normaliser = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[%_*\\]/g, ' ').trim();

export const nomTelechargement = (doc) =>
  `${doc.titre}.${extension(doc.file_name)}`.replace(/[\\/:*?"<>|]+/g, '-');

export const urlTelechargement = (doc) => `${doc.file_url}?download=${encodeURIComponent(nomTelechargement(doc))}`;

export function lire(cle, defaut) {
  try {
    return JSON.parse(localStorage.getItem(cle)) ?? defaut;
  } catch {
    return defaut;
  }
}

export function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible : l'application reste utilisable */
  }
}

export function messageErreur(erreur) {
  const m = erreur?.message || '';
  if (/trop de messages/i.test(m)) return 'Vous envoyez trop vite. Patientez une minute.';
  if (/limite de publications/i.test(m)) return 'Limite atteinte : 15 publications par heure.';
  if (/invalid login/i.test(m)) return 'Email ou mot de passe incorrect.';
  if (/already registered/i.test(m)) return 'Un compte existe déjà avec cet email.';
  if (/email not confirmed/i.test(m)) return 'Confirmez votre email avant de vous connecter.';
  if (/foreign key/i.test(m)) return 'Suppression impossible : des éléments y sont encore rattachés.';
  if (/duplicate key/i.test(m)) return 'Cet élément existe déjà.';
  if (/row-level security|permission denied/i.test(m)) return "Vous n'avez pas l'autorisation d'effectuer cette action.";
  if (/fetch|network/i.test(m)) return 'Connexion au serveur impossible. Vérifiez votre réseau.';
  if (/password should/i.test(m)) return 'Le mot de passe est trop faible (8 caractères minimum).';
  if (/réservée|rôle|utilisateur introuvable/i.test(m)) return m;
  return 'Une erreur est survenue. Réessayez.';
}
