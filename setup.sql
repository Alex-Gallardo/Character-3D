-- supabase/setup.sql
-- Pegá TODO esto en el SQL Editor del dashboard de Supabase y ejecutá.
-- Crea: el bucket de Storage, la tabla de metadatos y las políticas RLS.

-- ============================================================
-- 1. BUCKET DE STORAGE (público)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('models', 'models', true)
on conflict (id) do nothing;

-- ============================================================
-- 2. TABLA DE METADATOS
-- ============================================================
create table if not exists public.models (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  path        text not null,
  url         text not null,
  size_bytes  bigint,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- 3. POLÍTICAS RLS DE LA TABLA
-- ============================================================
-- RLS viene ACTIVADO por defecto. Sin políticas, la tabla devuelve 0 filas
-- y falla en silencio: es el error #1 de todos con Supabase.
alter table public.models enable row level security;

-- MVP SIN AUTH: cualquiera (anon) puede leer e insertar.
-- ⚠️ INSEGURO para producción: cualquier visitante puede escribir/borrar.
--    Cuando agregues login, reemplazá `true` por `auth.uid() = owner`.
create policy "anon puede leer modelos"
  on public.models for select
  to anon, authenticated
  using (true);

create policy "anon puede insertar modelos"
  on public.models for insert
  to anon, authenticated
  with check (true);

-- ============================================================
-- 4. POLÍTICAS RLS DEL STORAGE (sobre storage.objects)
-- ============================================================
create policy "lectura publica del bucket models"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'models');

create policy "subida publica al bucket models"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'models');
