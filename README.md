# GLB Studio

Catálogo editorial de modelos 3D con área pública, panel administrativo,
visualización WebGL/AR y analítica respetuosa de la privacidad. Está construido
con Next.js 16, Supabase Auth, PostgreSQL, Storage y React Three Fiber.

## Funcionalidad

- Acceso administrativo con email/contraseña o Google y validación del rol en
  servidor.
- Recuperación de contraseña y cierre de sesión.
- CRUD de colecciones, piezas, categorías y etiquetas.
- Archivos `.glb` de hasta 200 MB, previews y medios editoriales en buckets
  privados con acceso regulado por RLS.
- Vista previa 3D antes de publicar y visor público bajo demanda.
- Estados `draft`, `published` y `archived`; el público nunca puede consultar
  borradores.
- Catálogo mobile-first con metadatos SEO dinámicos.
- Descargas firmadas y registradas solamente después de validar la pieza.
- Analítica diaria deduplicada por sesión, evento y día, sin IP, fingerprint ni
  otros datos personales sensibles.
- Compatibilidad temporal con `/models/[id]` y `/models/[id]/ar`.

## Rutas

| Pública | Administración |
| --- | --- |
| `/collections` | `/admin/login` |
| `/collections/[slug]` | `/admin` |
| `/items/[slug]` | `/admin/collections` |
| `/items/[slug]/download` | `/admin/collections/new` |
|  | `/admin/collections/[id]` |
|  | `/admin/collections/[id]/items` |
|  | `/admin/items/new` |
|  | `/admin/items/[id]/edit` |
|  | `/admin/categories` |
|  | `/admin/analytics` |

## Configuración local

```bash
npm install
cp env.local.example .env.local
```

Completa estas variables con las claves públicas del proyecto Supabase:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Luego inicia la aplicación:

```bash
npm run dev
```

## Base de datos y Storage

Para una instalación existente, ejecuta `setup.sql` completo en **Supabase →
SQL Editor**. Para un flujo gestionado por Supabase CLI, usa la migración
`supabase/migrations/202607310001_collections_catalog.sql`.

La migración crea:

- `profiles`, `collections`, `items`, `categories`, `tags`, `item_tags`,
  `analytics_events` y `analytics_daily`;
- índices para slugs, listados editoriales y consultas analíticas;
- triggers de perfiles, fechas de actualización y resumen diario;
- buckets privados `glb-models`, `previews` y `collection-media`;
- políticas RLS para lectura pública exclusiva de contenido publicado y
  operaciones administrativas;
- una colección en borrador por propietario para migrar los registros de la
  tabla anterior `models` sin romper sus identificadores.

### Primer administrador

Regístrate o inicia sesión una vez y, desde SQL Editor, promueve la cuenta:

```sql
update public.profiles
set role = 'admin'
where id = '<UUID_DEL_USUARIO>';
```

No expongas una `service_role` en variables `NEXT_PUBLIC_*`. El navegador opera
con la anon key y la autorización real vive en RLS.

### Google OAuth y recuperación

En **Authentication → URL Configuration** agrega el origen local y el dominio
de producción. En Google configura el callback de Supabase indicado por el
panel. Las redirecciones de la aplicación son:

```text
https://tu-dominio/auth/callback
https://tu-dominio/admin/reset-password
```

## Analítica

Se registran `collection_view`, `item_view`, `viewer_open` y `download`. Una
restricción única evita duplicados básicos de la misma sesión durante el mismo
día. `analytics_daily` se actualiza mediante trigger para que el dashboard no
tenga que recorrer todo el historial.

Las descargas siguen este flujo:

1. se comprueba por RLS que la pieza y su colección estén publicadas;
2. se valida que la descarga esté habilitada;
3. se crea una URL firmada de 60 segundos;
4. se registra el evento, tolerando únicamente el duplicado esperado;
5. se redirige al archivo.

## Verificación

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Con Supabase CLI y una base local disponible:

```bash
supabase db reset
supabase test db
```

Las pruebas en `supabase/tests/rls_smoke.sql` verifican que el público y los
usuarios normales sólo vean contenido publicado, que un usuario normal no
pueda crear colecciones, que un administrador sí pueda operar y que la
analítica rechace eventos sobre borradores.

## Estructura principal

```text
app/
  admin/                       panel y acceso administrativo
  api/analytics/               ingestión validada de eventos
  auth/callback/               intercambio OAuth por sesión
  collections/                 catálogo y fichas de colección
  items/                       ficha pública y descarga registrada
components/admin/              CRUD, dashboard y analítica
lib/admin-auth.ts              autorización server-side
lib/public-data.ts             consultas públicas y URLs firmadas
lib/supabase-*.ts              clientes browser, server y anónimo
supabase/migrations/           esquema versionado
supabase/tests/                pruebas de políticas
setup.sql                      instalación idempotente para SQL Editor
```

## Diseño

`/styleguide` documenta los tokens, estados, componentes, responsive y patrones
editoriales. Las vistas públicas parten de 320 px; todos los controles táctiles
tienen al menos 42 px, el foco es visible y las animaciones respetan
`prefers-reduced-motion`.
