# Campus Connect

Documents pédagogiques (cours, TD, TP, exercices, examens, corrigés) de l'UFR ST, Université Assane Seck de Ziguinchor (UASZ).
React, Vite, Tailwind, React Router, Supabase, PWA.

## Projet Supabase déjà prêt
Le projet `campus-connect` (Paris) est installé : tables, sécurité, code admin, compte administrateur et matières MPI L1.
`.env` et `.env.production` contiennent son adresse et sa clé publique : **sautez les sections 1 et 3.**

À faire une fois dans le tableau de bord Supabase :
1. Authentication > Sign In / Providers > Email : désactivez « Confirm email » (sinon les étudiants
   ne recevront pas le lien avec l'envoi d'emails par défaut).
2. Après le déploiement, Authentication > URL Configuration : mettez l'adresse du site.

Puis importez les PDF (section « Importer les documents ») et déployez (section 4).

## 1. Supabase
1. Créez un projet sur https://supabase.com.
2. SQL Editor : exécutez `supabase/schema.sql`, puis `supabase/referentiels.sql` (une seule fois chacun).
3. Authentication > URL Configuration : mettez l'adresse du site dans *Site URL*
   (`http://localhost:5173` en local, puis l'URL déployée). Sinon les liens de confirmation échouent.
4. L'envoi d'emails intégré à Supabase est très limité : avant d'ouvrir aux étudiants,
   configurez un SMTP (Authentication > Emails).

## 2. Installation locale (Node 18 ou plus)
```bash
npm install
cp .env.example .env      # renseignez l'URL et la clé publique (anon / publishable)
npm run dev
```
Après le premier `npm install`, commitez `package-lock.json`.

## 3. Devenir administrateur
1. Dans le SQL Editor, exécutez `supabase/code-admin.sql` (fichier secret, hors Git).
2. Dans l'application : créez un compte (Profil), puis « J'ai un code admin » et saisissez le code.
Le premier compte validé devient administrateur principal : faites-le avant de partager le site.
Toute personne qui connaît le code peut devenir admin. 5 essais ratés bloquent 15 minutes.

## Créer directement votre compte administrateur
Après `schema.sql` et `referentiels.sql` :
```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... ADMIN_EMAIL=votre@email ADMIN_PASSWORD='votre-mot-de-passe' npm run creer-admin
```
Ce compte se connecte sans email de confirmation et voit le bouton « Ajouter un fichier ».
L'interface demande une connexion dès l'arrivée. La base reste lisible publiquement (RLS et bucket).

## Importer les documents MPI (L1)
`import/` contient les 24 PDF copiés depuis Google Drive. Après les étapes ci-dessus, une fois :
```bash
SUPABASE_URL=https://votre-projet.supabase.co SUPABASE_SECRET_KEY=votre-cle-secrete npm run importer
```
La clé secrète (Project Settings > API) reste sur votre ordinateur : ni dans `.env` publié, ni sur GitHub.
`import/` est exclu de Git. Sous Windows PowerShell : `$env:SUPABASE_URL="..."; $env:SUPABASE_SECRET_KEY="..."; npm run importer`.

## 4. Déploiement
**Vercel** : poussez le dépôt sur GitHub, « Add New Project », ajoutez `VITE_SUPABASE_URL` et
`VITE_SUPABASE_ANON_KEY`, déployez. `vercel.json` gère les routes.

**Netlify** : « Import from Git », commande `npm run build`, dossier `dist`, mêmes variables.
`public/_redirects` gère les routes.

## 5. PWA
Le service worker n'est actif qu'en production (`npm run build && npm run preview`).
Sur Android : menu de Chrome > « Installer l'application ». Hors ligne, l'interface s'ouvre,
mais les documents demandent une connexion. Après avoir modifié `sw.js`, changez le nom du cache.

## 6. Personnaliser
- Filières, niveaux, semestres, types : tables Supabase (Table Editor).
  La barre du bas suppose deux semestres (1 et 2).
- Couleurs : `tailwind.config.js`. Nom et établissement : `src/config/app.js`.
- Formats et taille maximale : `src/config/app.js` **et** le bucket (`schema.sql`).

## Sécurité
- La RLS est la vraie protection : lecture publique, écriture réservée aux admins.
- Un utilisateur ne peut pas changer son propre rôle.
- Le bucket est public : ne publiez aucun document confidentiel (notes, données personnelles).
- Ne mettez jamais la clé `service_role` / `secret` dans le frontend.

## Choix effectués
- Supabase (imposé par défaut) ; envoi de fichiers en XMLHttpRequest pour la barre de progression.
- « Exercice » ajouté aux types demandés.
- Favoris : localStorage sans compte, base de données avec compte. Historique : sur l'appareil (10 derniers).
- Aperçu : PDF et images. DOCX et PPTX se téléchargent.
- Aucune donnée de démonstration : seuls vos documents sont importés.

## Discussion
Un salon général et un salon par filière, en direct, réservés aux comptes connectés.
10 messages par minute au maximum. Chacun supprime les siens ; les admins modèrent tous les messages.

## Non inclus
Réinitialisation du mot de passe, gestion des filières depuis /admin.

## Arborescence
```
campus-connect/
├── public/
│   ├── icons/
│   │   ├── apple-touch-icon.png
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── maskable-512.png
│   ├── _redirects
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── components/
│   │   ├── CarteDocument.jsx
│   │   ├── ChoixParcours.jsx
│   │   ├── CodeAdmin.jsx
│   │   ├── Confirmation.jsx
│   │   ├── Etats.jsx
│   │   ├── FormulaireAuth.jsx
│   │   ├── Layout.jsx
│   │   ├── ListeDocuments.jsx
│   │   ├── Modale.jsx
│   │   └── Pagination.jsx
│   ├── config/
│   │   └── app.js
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── BibliothequeContext.jsx
│   │   └── ReferentielContext.jsx
│   ├── lib/
│   │   ├── admin.js
│   │   ├── documents.js
│   │   ├── outils.js
│   │   ├── supabase.js
│   │   └── useRequete.js
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── Admin.jsx
│   │   │   ├── Comptes.jsx
│   │   │   ├── Documents.jsx
│   │   │   ├── FormulaireDocument.jsx
│   │   │   ├── Matieres.jsx
│   │   │   └── TableauDeBord.jsx
│   │   ├── Accueil.jsx
│   │   ├── Filiere.jsx
│   │   ├── Introuvable.jsx
│   │   ├── Parcours.jsx
│   │   ├── Profil.jsx
│   │   └── Semestre.jsx
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── supabase/
│   ├── schema.sql
│   ├── referentiels.sql
│   └── code-admin.sql
├── .env.example
├── .gitignore
├── README.md
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

## Publications des étudiants
Onglet « Publications » de l'accueil : texte, photos, vidéos, audio et documents (50 Mo), « J'aime », commentaires, favoris.
Les admins peuvent supprimer toute publication. Base : `supabase/publications.sql` (déjà installé sur le projet).
