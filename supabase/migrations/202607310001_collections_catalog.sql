-- GLB Studio: catalogo editorial, panel administrativo y analitica.
-- Ejecuta este archivo completo en Supabase SQL Editor.

create extension if not exists pgcrypto;

do $$ begin
  create type public.content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.profile_role as enum ('admin', 'user');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_path text,
  role public.profile_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = check_user and role = 'admin'
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin(auth.uid()) then
    raise exception 'Solo un administrador puede cambiar roles';
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_path)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, avatar_path)
select
  id,
  coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'),
  raw_user_meta_data ->> 'avatar_url'
from auth.users
on conflict (id) do nothing;

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null default '' check (char_length(summary) <= 240),
  description text not null default '',
  avatar_path text,
  cover_path text,
  status public.content_status not null default 'draft',
  featured boolean not null default false,
  author_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create unique index if not exists collections_slug_lower_uidx
  on public.collections (lower(slug));
create unique index if not exists collections_slug_uidx on public.collections (slug);
create index if not exists collections_public_idx
  on public.collections (status, featured desc, published_at desc);
create index if not exists collections_author_idx
  on public.collections (author_id, updated_at desc);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists categories_slug_lower_uidx
  on public.categories (lower(slug));
create unique index if not exists categories_slug_uidx on public.categories (slug);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 160),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  model_bucket text not null default 'glb-models',
  model_path text not null,
  preview_bucket text default 'previews',
  preview_path text,
  creator text,
  license text not null default 'Todos los derechos reservados',
  usage_rights text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  version text not null default '1.0',
  polygon_count integer check (polygon_count is null or polygon_count >= 0),
  material_count integer check (material_count is null or material_count >= 0),
  texture_count integer check (texture_count is null or texture_count >= 0),
  source_software text,
  status public.content_status not null default 'draft',
  download_enabled boolean not null default true,
  featured boolean not null default false,
  author_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create unique index if not exists items_slug_lower_uidx
  on public.items (lower(slug));
create unique index if not exists items_slug_uidx on public.items (slug);
create index if not exists items_collection_idx
  on public.items (collection_id, status, featured desc, published_at desc);
create index if not exists items_category_idx
  on public.items (category_id, status);
create index if not exists items_author_idx
  on public.items (author_id, updated_at desc);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 50),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create unique index if not exists tags_slug_lower_uidx on public.tags (lower(slug));
create unique index if not exists tags_slug_uidx on public.tags (slug);

create table if not exists public.item_tags (
  item_id uuid not null references public.items(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (item_id, tag_id)
);

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  event_name text not null check (event_name in ('collection_view', 'item_view', 'viewer_open', 'download')),
  collection_id uuid references public.collections(id) on delete set null,
  item_id uuid references public.items(id) on delete set null,
  route text not null check (char_length(route) <= 500),
  session_id text not null check (char_length(session_id) between 16 and 100),
  user_id uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now(),
  event_date date not null default current_date,
  referrer text check (referrer is null or char_length(referrer) <= 1000),
  source text check (source is null or char_length(source) <= 100)
);

create unique index if not exists analytics_events_session_daily_uidx
  on public.analytics_events (event_date, event_name, session_id, collection_id, item_id) nulls not distinct;
create index if not exists analytics_events_date_idx
  on public.analytics_events (occurred_at desc);
create index if not exists analytics_events_item_idx
  on public.analytics_events (item_id, occurred_at desc);
create index if not exists analytics_events_collection_idx
  on public.analytics_events (collection_id, occurred_at desc);

create table if not exists public.analytics_daily (
  id bigint generated always as identity primary key,
  day date not null,
  event_name text not null,
  collection_id uuid references public.collections(id) on delete cascade,
  item_id uuid references public.items(id) on delete cascade,
  event_count bigint not null default 0 check (event_count >= 0),
  updated_at timestamptz not null default now()
);

create unique index if not exists analytics_daily_dimensions_uidx
  on public.analytics_daily (day, event_name, collection_id, item_id) nulls not distinct;
create index if not exists analytics_daily_day_idx on public.analytics_daily (day desc);

create or replace function public.rollup_analytics_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.analytics_daily (day, event_name, collection_id, item_id, event_count)
  values (new.event_date, new.event_name, new.collection_id, new.item_id, 1)
  on conflict (day, event_name, collection_id, item_id)
  do update set
    event_count = public.analytics_daily.event_count + 1,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists analytics_events_rollup on public.analytics_events;
create trigger analytics_events_rollup
  after insert on public.analytics_events
  for each row execute function public.rollup_analytics_event();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();
drop trigger if exists collections_set_updated_at on public.collections;
create trigger collections_set_updated_at before update on public.collections
  for each row execute function public.set_updated_at();
drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at before update on public.items
  for each row execute function public.set_updated_at();

-- Migra los modelos privados existentes como borradores dentro de una coleccion por propietario.
do $$
begin
  if to_regclass('public.models') is not null then
    insert into public.collections (name, slug, summary, description, status, author_id)
    select
      'Modelos migrados',
      'modelos-migrados-' || left(replace(owner::text, '-', ''), 12),
      'Modelos importados desde la biblioteca anterior.',
      'Coleccion creada automaticamente durante la migracion.',
      'draft',
      owner
    from public.models
    where owner is not null
    group by owner
    on conflict do nothing;

    insert into public.items (
      id, collection_id, title, slug, model_bucket, model_path,
      file_size_bytes, status, author_id, created_at, updated_at
    )
    select
      m.id,
      c.id,
      regexp_replace(m.name, '[.]glb$', '', 'i'),
      'modelo-' || left(replace(m.id::text, '-', ''), 16),
      'models',
      m.path,
      m.size_bytes,
      'draft',
      m.owner,
      m.created_at,
      m.created_at
    from public.models m
    join public.collections c
      on c.author_id = m.owner
     and c.slug = 'modelos-migrados-' || left(replace(m.owner::text, '-', ''), 12)
    on conflict (id) do nothing;
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('glb-models', 'glb-models', false, 209715200, array['model/gltf-binary', 'application/octet-stream']),
  ('previews', 'previews', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('collection-media', 'collection-media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.tags enable row level security;
alter table public.item_tags enable row level security;
alter table public.analytics_events enable row level security;
alter table public.analytics_daily enable row level security;

drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "collections_public_read" on public.collections;
create policy "collections_public_read" on public.collections for select to anon, authenticated
  using (status = 'published');
drop policy if exists "collections_admin_all" on public.collections;
create policy "collections_admin_all" on public.collections for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories for select to anon, authenticated
  using (active);
drop policy if exists "categories_admin_all" on public.categories;
create policy "categories_admin_all" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "items_public_read" on public.items;
create policy "items_public_read" on public.items for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.collections c
      where c.id = collection_id and c.status = 'published'
    )
  );
drop policy if exists "items_admin_all" on public.items;
create policy "items_admin_all" on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "tags_public_read" on public.tags;
create policy "tags_public_read" on public.tags for select to anon, authenticated using (true);
drop policy if exists "tags_admin_all" on public.tags;
create policy "tags_admin_all" on public.tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "item_tags_public_read" on public.item_tags;
create policy "item_tags_public_read" on public.item_tags for select to anon, authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.status = 'published'));
drop policy if exists "item_tags_admin_all" on public.item_tags;
create policy "item_tags_admin_all" on public.item_tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "analytics_public_insert" on public.analytics_events;
create policy "analytics_public_insert" on public.analytics_events for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and (
      (event_name = 'collection_view' and collection_id is not null and item_id is null and
        exists (select 1 from public.collections c where c.id = collection_id and c.status = 'published'))
      or
      (event_name in ('item_view', 'viewer_open', 'download') and item_id is not null and
        exists (
          select 1 from public.items i
          where i.id = item_id and i.status = 'published'
            and (collection_id is null or collection_id = i.collection_id)
        ))
    )
  );
drop policy if exists "analytics_admin_read" on public.analytics_events;
create policy "analytics_admin_read" on public.analytics_events for select to authenticated
  using (public.is_admin());
drop policy if exists "analytics_daily_admin_read" on public.analytics_daily;
create policy "analytics_daily_admin_read" on public.analytics_daily for select to authenticated
  using (public.is_admin());

-- El administrador gestiona todos los objetos. El publico solo puede firmar archivos publicados.
drop policy if exists "studio_admin_storage_all" on storage.objects;
create policy "studio_admin_storage_all" on storage.objects for all to authenticated
  using (bucket_id in ('glb-models', 'previews', 'collection-media', 'models') and public.is_admin())
  with check (bucket_id in ('glb-models', 'previews', 'collection-media', 'models') and public.is_admin());

drop policy if exists "studio_public_models_read" on storage.objects;
create policy "studio_public_models_read" on storage.objects for select to anon, authenticated
  using (
    exists (
      select 1 from public.items i
      join public.collections c on c.id = i.collection_id
      where i.status = 'published' and c.status = 'published'
        and i.model_bucket = bucket_id and i.model_path = name
    )
  );

drop policy if exists "studio_public_previews_read" on storage.objects;
create policy "studio_public_previews_read" on storage.objects for select to anon, authenticated
  using (
    exists (
      select 1 from public.items i
      join public.collections c on c.id = i.collection_id
      where i.status = 'published' and c.status = 'published'
        and i.preview_bucket = bucket_id and i.preview_path = name
    )
  );

drop policy if exists "studio_public_collection_media_read" on storage.objects;
create policy "studio_public_collection_media_read" on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'collection-media'
    and exists (
      select 1 from public.collections c
      where c.status = 'published' and (c.avatar_path = name or c.cover_path = name)
    )
  );

grant execute on function public.is_admin(uuid) to anon, authenticated;

-- IMPORTANTE: promueve el primer administrador manualmente una sola vez:
-- update public.profiles set role = 'admin' where id = '<UUID_DEL_USUARIO>';

