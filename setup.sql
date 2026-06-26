-- setup.sql
-- Ejecuta todo este archivo en el SQL Editor de Supabase.
-- Crea un bucket privado, una tabla de metadatos y políticas RLS por usuario.

-- ============================================================
-- 1. BUCKET DE STORAGE PRIVADO
-- ============================================================
insert into storage.buckets (id, name, public)
values ('models', 'models', false)
on conflict (id) do update set public = false;

-- ============================================================
-- 2. TABLA DE METADATOS
-- ============================================================
create table if not exists public.models (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid references auth.users(id) on delete cascade,
  name        text not null,
  path        text not null,
  url         text not null default '',
  size_bytes  bigint,
  created_at  timestamptz not null default now()
);

alter table public.models
  add column if not exists owner uuid references auth.users(id) on delete cascade;

alter table public.models
  alter column url set default '';

alter table public.models enable row level security;

drop policy if exists "anon puede leer modelos" on public.models;
drop policy if exists "anon puede insertar modelos" on public.models;
drop policy if exists "usuarios leen sus modelos" on public.models;
drop policy if exists "usuarios insertan sus modelos" on public.models;
drop policy if exists "usuarios actualizan sus modelos" on public.models;
drop policy if exists "usuarios eliminan sus modelos" on public.models;

create policy "usuarios leen sus modelos"
  on public.models for select
  to authenticated
  using (auth.uid() = owner);

create policy "usuarios insertan sus modelos"
  on public.models for insert
  to authenticated
  with check (auth.uid() = owner);

create policy "usuarios actualizan sus modelos"
  on public.models for update
  to authenticated
  using (auth.uid() = owner)
  with check (auth.uid() = owner);

create policy "usuarios eliminan sus modelos"
  on public.models for delete
  to authenticated
  using (auth.uid() = owner);

-- ============================================================
-- 3. POLITICAS RLS DEL STORAGE
-- ============================================================
drop policy if exists "lectura publica del bucket models" on storage.objects;
drop policy if exists "subida publica al bucket models" on storage.objects;
drop policy if exists "usuarios leen sus archivos" on storage.objects;
drop policy if exists "usuarios suben sus archivos" on storage.objects;
drop policy if exists "usuarios actualizan sus archivos" on storage.objects;
drop policy if exists "usuarios eliminan sus archivos" on storage.objects;

create policy "usuarios leen sus archivos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "usuarios suben sus archivos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "usuarios actualizan sus archivos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'models'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "usuarios eliminan sus archivos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
