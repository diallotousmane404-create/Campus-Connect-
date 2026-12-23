-- Publications des étudiants : fichiers, photos, vidéos, commentaires, « J'aime » et favoris.
-- À exécuter après schema.sql.
create table public.publications (
  id         uuid primary key default gen_random_uuid(),
  auteur_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  auteur_nom text not null default '',
  texte      text not null default '' check (char_length(texte) <= 2000),
  file_path  text,
  file_name  text check (char_length(file_name) <= 255),
  file_type  text,
  file_size  bigint,
  created_at timestamptz not null default now(),
  check (file_path is not null or char_length(trim(texte)) > 0),
  -- Le fichier doit se trouver dans le dossier de son auteur.
  check (file_path is null or file_path like auteur_id::text || '/%')
);
create index publications_date_idx on public.publications (created_at desc);

create table public.commentaires (
  id             bigint generated always as identity primary key,
  publication_id uuid not null references public.publications(id) on delete cascade,
  auteur_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  auteur_nom     text not null default '',
  texte          text not null check (char_length(trim(texte)) between 1 and 1000),
  created_at     timestamptz not null default now()
);
create index commentaires_publication_idx on public.commentaires (publication_id, id);

create table public.j_aime (
  publication_id uuid not null references public.publications(id) on delete cascade,
  user_id        uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (publication_id, user_id)
);

create table public.favoris_publications (
  publication_id uuid not null references public.publications(id) on delete cascade,
  user_id        uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (publication_id, user_id)
);

-- Nom et date fixés par le serveur ; limite anti-abus.
create function public.preparer_publication() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'publications' then
    if (select count(*) from public.publications
        where auteur_id = new.auteur_id and created_at > now() - interval '1 hour') >= 15 then
      raise exception 'limite de publications';
    end if;
  elsif (select count(*) from public.commentaires
         where auteur_id = new.auteur_id and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'trop de messages';
  end if;
  select coalesce(nullif(trim(prenom || ' ' || nom), ''), 'Étudiant') into new.auteur_nom
    from public.profiles where id = new.auteur_id;
  new.created_at := now();
  return new;
end $$;
revoke execute on function public.preparer_publication() from public, anon, authenticated;
create trigger avant_publication before insert on public.publications
  for each row execute function public.preparer_publication();
create trigger avant_commentaire before insert on public.commentaires
  for each row execute function public.preparer_publication();

revoke all on public.publications, public.commentaires, public.j_aime, public.favoris_publications from anon, authenticated;
grant select, delete on public.publications, public.commentaires, public.j_aime, public.favoris_publications to authenticated;
grant insert (texte, file_path, file_name, file_type, file_size) on public.publications to authenticated;
grant insert (publication_id, texte) on public.commentaires to authenticated;
grant insert (publication_id) on public.j_aime, public.favoris_publications to authenticated;
grant select, insert, update, delete on public.publications, public.commentaires, public.j_aime, public.favoris_publications to service_role;

alter table public.publications enable row level security;
alter table public.commentaires enable row level security;
alter table public.j_aime enable row level security;
alter table public.favoris_publications enable row level security;

create policy "lire connecté" on public.publications for select to authenticated using (true);
create policy "publier en son nom" on public.publications for insert to authenticated with check (auteur_id = auth.uid());
create policy "supprimer la sienne ou admin" on public.publications for delete to authenticated
  using (auteur_id = auth.uid() or public.is_admin());
create policy "lire connecté" on public.commentaires for select to authenticated using (true);
create policy "commenter en son nom" on public.commentaires for insert to authenticated with check (auteur_id = auth.uid());
create policy "supprimer le sien ou admin" on public.commentaires for delete to authenticated
  using (auteur_id = auth.uid() or public.is_admin());
create policy "lire connecté" on public.j_aime for select to authenticated using (true);
create policy "aimer en son nom" on public.j_aime for insert to authenticated with check (user_id = auth.uid());
create policy "retirer le sien" on public.j_aime for delete to authenticated using (user_id = auth.uid());
create policy "mes favoris" on public.favoris_publications for select to authenticated using (user_id = auth.uid());
create policy "ajouter mon favori" on public.favoris_publications for insert to authenticated with check (user_id = auth.uid());
create policy "retirer mon favori" on public.favoris_publications for delete to authenticated using (user_id = auth.uid());

create view public.publications_vue with (security_invoker = true) as
select p.*,
  (select count(*) from public.j_aime j where j.publication_id = p.id) as nb_aime,
  (select count(*) from public.commentaires c where c.publication_id = p.id) as nb_commentaires,
  exists (select 1 from public.j_aime j where j.publication_id = p.id and j.user_id = auth.uid()) as aime,
  exists (select 1 from public.favoris_publications f where f.publication_id = p.id and f.user_id = auth.uid()) as favori
from public.publications p;
revoke all on public.publications_vue from anon, authenticated;
grant select on public.publications_vue to authenticated;

-- Fichiers : 50 Mo au maximum, aucun format exécutable dans le navigateur (HTML, SVG).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publications', 'publications', true, 52428800, array[
  'image/jpeg','image/png','image/webp','image/gif',
  'video/mp4','video/webm','video/quicktime','video/3gpp','audio/mpeg','audio/mp4',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

create policy "publications : envoyer dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'publications' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "publications : voir les siens ou admin" on storage.objects for select to authenticated
  using (bucket_id = 'publications' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "publications : retirer les siens ou admin" on storage.objects for delete to authenticated
  using (bucket_id = 'publications' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
