# GLB Viewer

Una aplicacion web privada para subir, organizar y visualizar modelos 3D en
formato `.glb`, construida con Next.js, Supabase Auth, Supabase Storage y
React Three Fiber.

GLB Viewer combina autenticacion, almacenamiento privado y un visor WebGL en
una experiencia sencilla: cada usuario entra a su propio espacio, sube sus
modelos y los visualiza directamente en el navegador.

## Caracteristicas

- Autenticacion con email y password.
- Inicio de sesion con Google mediante Supabase Auth.
- Registro de usuarios desde una vista moderna de login.
- Bucket privado de Supabase Storage.
- Politicas RLS para aislar modelos por usuario.
- URLs firmadas temporales para visualizar archivos privados.
- Visor 3D con rotacion, zoom y paneo.
- Realidad aumentada con Quick Look en iOS y Scene Viewer/WebXR en Android.
- Conversion automatica de GLB a USDZ durante la subida.
- Cache privado por modelo para que el iPhone no convierta al abrir la camara.
- Interfaz responsive con estilo oscuro, suave y enfocado en modelos 3D.

## Stack

| Capa | Tecnologia |
| --- | --- |
| Framework | Next.js App Router |
| Lenguaje | TypeScript |
| UI | React |
| 3D y AR | Three.js, React Three Fiber, Drei, model-viewer |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Base de datos | Supabase Postgres |
| Estilos | CSS custom + Tailwind base |

## Estructura principal

```text
app/
  page.tsx          Pantalla protegida y visor principal
  glb-viewer.css   Estilos de login, layout y visor
components/
  AuthView.tsx     Login, registro y Google OAuth
  ARLauncher.tsx   Preparacion y apertura del modelo en AR
  UploadModel.tsx  Subida privada de modelos GLB
  ModelViewer.tsx  Canvas WebGL con controles 3D
lib/
  ar.ts            Conversion USDZ y fallbacks nativos de AR
  supabase.ts      Cliente Supabase del navegador
setup.sql          Bucket, tabla y politicas RLS
```

## Instalacion local

Instala dependencias:

```bash
npm install
```

Crea tu archivo de entorno:

```bash
cp env.local.example .env.local
```

Completa las variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Puedes encontrar estos valores en:

```text
Supabase Dashboard -> Project Settings -> API
```

## Configuracion de Supabase

Ejecuta el contenido completo de `setup.sql` en:

```text
Supabase Dashboard -> SQL Editor
```

El script crea o actualiza:

- Bucket privado `models`.
- Tabla `public.models`.
- Columna `owner` conectada con `auth.users`.
- Politicas RLS para lectura, insercion, actualizacion y borrado.
- Politicas de Storage para carpetas por usuario.

Cada archivo se guarda con esta forma:

```text
{userId}/{timestamp}-{fileName}.glb
```

Eso permite que Supabase limite el acceso al propietario del archivo.

Durante la subida de un modelo, la app intenta generar y guardar una version
USDZ privada en:

```text
{userId}/ar/{modelId}.usdz
```

Los USDZ grandes se envian con TUS en fragmentos reanudables. Las visitas desde
iPhone reutilizan el archivo mediante una URL firmada cuando existe. Si el USDZ
supera el limite de Storage, se genera localmente en el iPhone y se entrega a
Quick Look sin subirlo. Esta conversion tiene un limite de 120 segundos y nunca
debe quedar cargando indefinidamente. En escritorio solo se consulta la cache;
no se ejecutan conversiones pesadas en segundo plano.

## Realidad aumentada

- iPhone y iPad abren el USDZ con AR Quick Look desde un enlace `rel="ar"`.
- Android usa WebXR y, cuando no esta disponible, un intent explicito de Scene
  Viewer.
- El dominio de produccion debe usar HTTPS para habilitar las APIs de camara y
  WebXR.
- El dispositivo aun debe contar con soporte de ARKit o ARCore para detectar
  superficies y anclar el modelo correctamente.

## Autenticacion con email

En Supabase:

1. Abre `Authentication -> Providers`.
2. Activa `Email`.
3. Define si las cuentas requieren confirmacion por correo.

Si la confirmacion esta activa, el usuario debera confirmar su email antes de
entrar.

## Autenticacion con Google

En Supabase:

1. Abre `Authentication -> Providers -> Google`.
2. Activa el proveedor.
3. Configura `Client ID` y `Client Secret` desde Google Cloud.
4. En Google Cloud agrega el callback URL que Supabase muestra para Google.
5. En `Authentication -> URL Configuration`, agrega las URLs permitidas.

Para desarrollo local:

```text
http://localhost:3000
```

Para produccion, agrega tambien el dominio final de la app.

## Desarrollo

Inicia el servidor:

```bash
npm run dev
```

Abre:

```text
http://localhost:3000
```

## Verificacion

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Notas de seguridad

- La anon key de Supabase es publica por diseno.
- La seguridad real vive en las politicas RLS.
- El bucket `models` debe mantenerse privado.
- Los modelos se muestran con URLs firmadas temporales.
- Para archivos grandes, conviene agregar limites de peso y validacion server-side.

## Roadmap sugerido

- Eliminacion de modelos desde la interfaz.
- Vista de detalles por modelo.
- Compresion DRACO para modelos pesados.
- Previews o thumbnails por archivo.
- Validacion server-side con Route Handlers.
- Compartir modelos mediante enlaces firmados de corta duracion.
