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
- Realidad aumentada WebAR dentro del navegador en iOS y Android.
- Permiso explicito de camara y movimiento antes de iniciar AR.
- Seguimiento SLAM de superficies, colocacion, giro y escala del modelo.
- Ruta AR aislada para cargar una sola copia del GLB y proteger la memoria movil.
- Interfaz responsive con estilo oscuro, suave y enfocado en modelos 3D.

## Stack

| Capa | Tecnologia |
| --- | --- |
| Framework | Next.js App Router |
| Lenguaje | TypeScript |
| UI | React |
| 3D y AR | Three.js, React Three Fiber, Drei, 8th Wall Engine |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Base de datos | Supabase Postgres |
| Estilos | CSS custom + Tailwind base |

## Estructura principal

```text
app/
  page.tsx                 Biblioteca privada de modelos
  models/[id]/page.tsx     Ficha y visor 3D
  models/[id]/ar/page.tsx  Experiencia WebAR dedicada
  glb-viewer.css           Estilos de la aplicacion
components/
  AuthView.tsx             Login, registro y Google OAuth
  ARLauncher.tsx           Acceso a la ruta AR
  WebARViewer.tsx          Camara, SLAM y colocacion del GLB
  UploadModel.tsx          Subida privada de modelos GLB
  ModelViewer.tsx          Canvas WebGL con controles 3D
lib/
  supabase.ts              Cliente Supabase del navegador
scripts/
  copy-xr-engine.mjs       Copia el runtime AR para servirlo localmente
setup.sql                  Bucket, tabla y politicas RLS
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

## Realidad aumentada

- El boton de la ficha abre `/models/[id]/ar`; la ficha y su visor WebGL dejan
  de ejecutarse antes de iniciar la camara.
- La ruta AR prepara el motor, pero no solicita permisos ni abre la camara hasta
  que el usuario pulsa `Activar camara`.
- El motor 8th Wall usa SLAM visual directamente sobre el video para detectar
  un plano horizontal en Safari, Chrome, Brave y otros navegadores moviles
  modernos, sin depender de WebXR en iPhone.
- El GLB se descarga una sola vez dentro de la sesion AR y usa `MeshoptDecoder`
  cuando el archivo contiene compresion `EXT_meshopt_compression`.
- El dominio de produccion debe usar HTTPS. Una IP local servida por HTTP no
  puede solicitar camara; para pruebas fisicas usa un tunel HTTPS.
- Las superficies con textura, contraste y buena iluminacion ofrecen un anclaje
  mas estable que mesas lisas o con reflejos.

`@8thwall/engine-binary` se copia automaticamente a
`public/vendor/8thwall` durante `postinstall`, `predev` y `prebuild`. Los
archivos generados no se versionan. El motor SLAM se distribuye con una licencia
binaria de uso limitado; la experiencia conserva la atribucion y el enlace a
la licencia de Niantic Spatial.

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
- Compresion DRACO para modelos pesados.
- Previews o thumbnails por archivo.
- Validacion server-side con Route Handlers.
- Compartir modelos mediante enlaces firmados de corta duracion.
