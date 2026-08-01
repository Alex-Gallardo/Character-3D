begin;

-- Fixtures aisladas; todo se revierte al final.
insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('10000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'rls-admin@example.invalid', '', now(), '{}', '{"full_name":"RLS Admin"}', now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'rls-user@example.invalid', '', now(), '{}', '{"full_name":"RLS User"}', now(), now());

update public.profiles set role = 'admin'
where id = '10000000-0000-0000-0000-000000000001';

insert into public.collections (id, name, slug, summary, status, author_id, published_at)
values
  ('20000000-0000-0000-0000-000000000001', 'Publicada', 'rls-publicada', 'Visible', 'published', '10000000-0000-0000-0000-000000000001', now()),
  ('20000000-0000-0000-0000-000000000002', 'Borrador', 'rls-borrador', 'Privada', 'draft', '10000000-0000-0000-0000-000000000001', null);

insert into public.items (id, collection_id, title, slug, model_path, status, author_id, published_at)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Pieza pública', 'rls-pieza-publica', 'tests/public.glb', 'published', '10000000-0000-0000-0000-000000000001', now()),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'Pieza privada', 'rls-pieza-privada', 'tests/private.glb', 'draft', '10000000-0000-0000-0000-000000000001', null);

set local role anon;
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.collections
  where id in ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002');
  if visible_count <> 1 then raise exception 'RLS: anon debe ver una sola colección'; end if;
  select count(*) into visible_count from public.items
  where id in ('30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002');
  if visible_count <> 1 then raise exception 'RLS: anon debe ver una sola pieza'; end if;
end $$;

insert into public.analytics_events (event_name, collection_id, route, session_id, source)
values ('collection_view', '20000000-0000-0000-0000-000000000001', '/tests/public', 'rls-anon-session-0001', 'test');

do $$
begin
  begin
    insert into public.analytics_events (event_name, collection_id, route, session_id, source)
    values ('collection_view', '20000000-0000-0000-0000-000000000002', '/tests/private', 'rls-anon-session-0002', 'test');
    raise exception 'RLS: se permitió analítica sobre un borrador';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.collections
  where id in ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002');
  if visible_count <> 1 then raise exception 'RLS: usuario normal vio un borrador'; end if;
  begin
    insert into public.collections (name, slug, summary, author_id)
    values ('No permitida', 'rls-no-permitida', 'No debe insertarse', '10000000-0000-0000-0000-000000000002');
    raise exception 'RLS: usuario normal pudo crear una colección';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.collections
  where id in ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002');
  if visible_count <> 2 then raise exception 'RLS: administrador no vio los borradores'; end if;
end $$;
insert into public.collections (name, slug, summary, author_id)
values ('Permitida', 'rls-permitida', 'Creada por admin', '10000000-0000-0000-0000-000000000001');

reset role;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'studio_public_models_read'
  ) then raise exception 'RLS: falta política pública de modelos'; end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'studio_admin_storage_all'
  ) then raise exception 'RLS: falta política administrativa de Storage'; end if;
end $$;

rollback;
