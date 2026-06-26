# GLB Viewer

Visor privado de modelos GLB con Next.js, Supabase Auth, Supabase Storage y
React Three Fiber.

La app permite:

- Crear cuenta o iniciar sesión con email y contraseña.
- Iniciar sesión con Google.
- Subir archivos `.glb` a un bucket privado de Supabase.
- Listar y visualizar solo los modelos del usuario autenticado.
- Rotar, acercar y mover el modelo con controles de Three.js.

## Requisitos

- Node.js compatible con Next.js 16.
- Un proyecto de Supabase.
- Email Auth habilitado en Supabase.
- Google Auth configurado si quieres usar el botón de Google.

## Instalación

```bash
npm install
```

Copia el archivo de entorno:

```bash
cp env.local.example .env.local
```

Completa:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Los valores están en Supabase Dashboard -> Project Settings -> API.

## Configurar Supabase

1. Abre Supabase Dashboard.
2. Ve a SQL Editor.
3. Ejecuta todo el contenido de `setup.sql`.

Esto crea o actualiza:

- Bucket privado `models`.
- Tabla `public.models`.
- Columna `owner` vinculada a `auth.users`.
- Políticas RLS para que cada usuario acceda solo a sus modelos.
- Políticas de Storage por carpeta de usuario.

## Auth con email

En Supabase Dashboard:

1. Ve a Authentication -> Providers.
2. Activa Email.
3. Decide si quieres requerir confirmación por correo.

Si la confirmación está activa, el usuario debe revisar su correo al crear la cuenta.

## Auth con Google

En Supabase Dashboard:

1. Ve a Authentication -> Providers -> Google.
2. Activa Google.
3. Configura el Client ID y Client Secret de Google Cloud.
4. En Google Cloud agrega el callback URL que muestra Supabase para Google.
5. En Supabase Authentication -> URL Configuration agrega tu URL local como redirect:

```text
http://localhost:3000
```

En producción agrega también el dominio final.

## Desarrollo

```bash
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## Verificación

```bash
npm run lint
```
