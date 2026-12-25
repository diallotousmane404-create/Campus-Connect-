-- =====================================================================
-- Campus Connect : schéma, sécurité (RLS) et stockage Supabase
-- À exécuter une fois dans le SQL Editor, puis exécuter referentiels.sql.
-- =====================================================================
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;

-- ---------- Référentiels (modifiables sans toucher au code) ----------
create table public.filieres (
  id          bigint generated always as identity primary key,
  slug        text not null unique,
  nom         text not null,
  code        text not null,
  description text,
  ordre       int  not null default 0
);

create table public.niveaux (
  code  text primary key,
  nom   text not null,
  ordre int  not null
);

create table public.semestres (
  numero int primary key,
  nom    text not null
);

create table public.types_document (
  code  text primary key,
  ordre int not null
);

create table public.matieres (
  id         bigint generated always as identity primary key,
  filiere_id bigint not null references public.filieres(id) on delete restrict,
  niveau     text   not null references public.niveaux(code) on update cascade,
  semestre   int    not null references public.semestres(numero),
  nom        text   not null check (char_length(trim(nom)) between 2 and 120),
  unique (filiere_id, niveau, semestre, nom)
);

-- ---------- Utilisateurs ----------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  nom           text not null default '',
  prenom        text not null default '',
  role          text not null default 'etudiant' check (role in ('etudiant','admin')),
  est_principal boolean not null default false,
  filiere_id    bigint references public.filieres(id) on delete set null,
  niveau        text references public.niveaux(code) on update cascade,
  created_at    timestamptz not null default now()
);

-- ---------- Documents et favoris ----------
create table public.documents (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null check (char_length(trim(titre)) between 3 and 200),
  description text check (char_length(description) <= 2000),
  matiere_id  bigint not null references public.matieres(id) on delete restrict,
  type        text not null references public.types_document(code) on update cascade,
  enseignant  text,
  annee       text not null check (annee ~ '^\d{4}-\d{4}$'),
  file_url    text not null,
  file_path   text not null,   -- chemin dans le bucket
  file_name   text not null,
  file_size   bigint not null check (file_size > 0 and file_size <= 20971520),
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index documents_matiere_idx on public.documents (matiere_id);
create index documents_date_idx on public.documents (created_at desc);
create index matieres_parcours_idx on public.matieres (filiere_id, niveau, semestre);

create table public.favoris (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, document_id)
);

-- ---------- Vues (respectent la RLS de l'appelant) ----------
create view public.documents_vue with (security_invoker = true) as
select d.id, d.titre, d.description, d.matiere_id, d.type, d.enseignant, d.annee,
       d.file_url, d.file_path, d.file_name, d.file_size, d.created_at,
       m.nom as matiere, m.filiere_id, m.niveau, m.semestre,
       f.nom as filiere, f.code as filiere_code,
       lower(extensions.unaccent(d.titre || ' ' || m.nom || ' ' || d.type)) as recherche
from public.documents d
join public.matieres m on m.id = d.matiere_id
join public.filieres f on f.id = m.filiere_id;

create view public.stats_documents with (security_invoker = true) as
select m.filiere_id, m.niveau, d.type, count(*)::int as total
from public.documents d join public.matieres m on m.id = d.matiere_id
group by m.filiere_id, m.niveau, d.type;

-- ---------- Fonctions ----------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Crée le profil à l'inscription. Le rôle n'est JAMAIS lu depuis le client.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, nom, prenom)
  values (new.id, new.email,
          left(coalesce(new.raw_user_meta_data->>'nom', ''), 80),
          left(coalesce(new.raw_user_meta_data->>'prenom', ''), 80));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seul l'administrateur principal peut promouvoir ou rétrograder.
create function public.definir_role(cible uuid, nouveau_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and est_principal) then
    raise exception 'Action réservée à l''administrateur principal';
  end if;
  if nouveau_role not in ('etudiant','admin') then
    raise exception 'Rôle invalide';
  end if;
  update public.profiles set role = nouveau_role
   where id = cible and not est_principal;
  if not found then
    raise exception 'Utilisateur introuvable ou non modifiable';
  end if;
end $$;

revoke execute on function public.definir_role(uuid, text) from public, anon;
grant  execute on function public.definir_role(uuid, text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- Privilèges ----------
revoke all on public.filieres, public.niveaux, public.semestres, public.types_document,
              public.matieres, public.documents, public.profiles, public.favoris,
              public.documents_vue, public.stats_documents
  from anon, authenticated;

grant select on public.filieres, public.niveaux, public.semestres, public.types_document,
                public.matieres, public.documents, public.documents_vue, public.stats_documents
  to anon, authenticated;
grant insert, update, delete on public.filieres, public.niveaux, public.semestres,
                public.types_document, public.matieres, public.documents
  to authenticated;
grant select on public.profiles to authenticated;
-- Un utilisateur ne peut modifier que ces colonnes (jamais son rôle).
grant update (nom, prenom, filiere_id, niveau) on public.profiles to authenticated;
grant select, insert, delete on public.favoris to authenticated;

-- ---------- Row Level Security ----------
alter table public.filieres       enable row level security;
alter table public.niveaux        enable row level security;
alter table public.semestres      enable row level security;
alter table public.types_document enable row level security;
alter table public.matieres       enable row level security;
alter table public.documents      enable row level security;
alter table public.profiles       enable row level security;
alter table public.favoris        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['filieres','niveaux','semestres','types_document','matieres','documents'] loop
    execute format('create policy "lecture publique" on public.%I for select using (true)', t);
    execute format('create policy "ajout admin" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "modification admin" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "suppression admin" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

create policy "lire son profil ou admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "modifier son profil" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "lire ses favoris" on public.favoris
  for select to authenticated using (user_id = auth.uid());
create policy "ajouter ses favoris" on public.favoris
  for insert to authenticated with check (user_id = auth.uid());
create policy "retirer ses favoris" on public.favoris
  for delete to authenticated using (user_id = auth.uid());

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', true, 20971520, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg', 'image/png', 'image/webp'
])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Bucket public : la lecture par URL est libre. L'écriture est réservée aux admins.
create policy "cc lecture admin" on storage.objects
  for select to authenticated using (bucket_id = 'documents' and public.is_admin());
create policy "cc ajout admin" on storage.objects
  for insert to authenticated with check (bucket_id = 'documents' and public.is_admin());
create policy "cc modification admin" on storage.objects
  for update to authenticated using (bucket_id = 'documents' and public.is_admin());
create policy "cc suppression admin" on storage.objects
  for delete to authenticated using (bucket_id = 'documents' and public.is_admin());

-- ---------- Code d'accès administrateur ----------
-- Le code est haché et rangé dans un schéma non exposé par l'API.
-- Il se définit avec le fichier code-admin.sql.
create extension if not exists pgcrypto with schema extensions;
create schema prive;
create table prive.code_admin (id int primary key default 1 check (id = 1), empreinte text not null);
create table prive.essais_code (user_id uuid not null, le timestamptz not null default now());

create function public.activer_admin(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return 'refuse'; end if;
  -- Un essai à la fois, pour que la limite ne soit pas contournée en parallèle.
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from prive.essais_code where user_id = moi and le > now() - interval '15 minutes') >= 5
     or (select count(*) from prive.essais_code where le > now() - interval '1 hour') >= 30 then
    return 'bloque';
  end if;
  if not exists (select 1 from prive.code_admin c where c.empreinte = extensions.crypt(code, c.empreinte)) then
    insert into prive.essais_code (user_id) values (moi);
    return 'refuse';
  end if;
  -- Le premier compte qui donne le bon code devient administrateur principal.
  update public.profiles set role = 'admin',
    est_principal = est_principal or not exists (select 1 from public.profiles where est_principal)
  where id = moi;
  return 'ok';
end $$;

revoke execute on function public.activer_admin(text) from public, anon;
grant  execute on function public.activer_admin(text) to authenticated;

-- Droits du script d'import (clé secrète, côté serveur uniquement).
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------- Discussion entre étudiants ----------
create table public.messages (
  id         bigint generated always as identity primary key,
  filiere_id bigint references public.filieres(id) on delete cascade, -- null : salon général
  auteur_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  auteur_nom text not null default '',
  contenu    text not null check (char_length(trim(contenu)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_salon_idx on public.messages (filiere_id, id desc);

-- Le nom et la date sont fixés par le serveur ; 10 messages par minute au maximum.
create function public.preparer_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.messages
      where auteur_id = new.auteur_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'trop de messages';
  end if;
  select coalesce(nullif(trim(prenom || ' ' || nom), ''), 'Étudiant') into new.auteur_nom
    from public.profiles where id = new.auteur_id;
  new.created_at := now();
  return new;
end $$;
revoke execute on function public.preparer_message() from public, anon, authenticated;
create trigger avant_message before insert on public.messages
  for each row execute function public.preparer_message();

revoke all on public.messages from anon, authenticated;
grant select, delete on public.messages to authenticated;
grant insert (filiere_id, contenu) on public.messages to authenticated;
grant select, insert, update, delete on public.messages to service_role;
alter table public.messages enable row level security;
create policy "lire connecté" on public.messages for select to authenticated using (true);
create policy "écrire en son nom" on public.messages for insert to authenticated with check (auteur_id = auth.uid());
create policy "supprimer le sien ou admin" on public.messages for delete to authenticated
  using (auteur_id = auth.uid() or public.is_admin());

-- Messages en direct.
alter publication supabase_realtime add table public.messages;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ---------- Disciplines (Mathématiques, Physique, Informatique) ----------
alter table public.matieres add column domaine text check (domaine in ('Mathématiques','Physique','Informatique'));
create or replace view public.documents_vue with (security_invoker = true) as
select d.id, d.titre, d.description, d.matiere_id, d.type, d.enseignant, d.annee,
       d.file_url, d.file_path, d.file_name, d.file_size, d.created_at,
       m.nom as matiere, m.filiere_id, m.niveau, m.semestre,
       f.nom as filiere, f.code as filiere_code,
       lower(extensions.unaccent(d.titre || ' ' || m.nom || ' ' || d.type)) as recherche,
       m.domaine
from public.documents d
join public.matieres m on m.id = d.matiere_id
join public.filieres f on f.id = m.filiere_id;
