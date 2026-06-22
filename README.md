# Visor de modelos GLB — scaffold MVP

Next.js (App Router) + TypeScript + Supabase + react-three-fiber.
Subís archivos `.glb`, se guardan en Supabase, y los visualizás con rotación,
zoom y paneo en el navegador.

> Config de este scaffold: bucket **público**, **sin auth**. Es el camino más
> corto a un MVP que funciona. Ver "Hacia producción" al final.

---

## Las tres capas (para tenerlo claro)

1. **Almacenar** el binario → Supabase Storage (bucket `models`).
2. **Metadatos** (nombre, url, tamaño, fecha) → tabla `models` en Postgres.
3. **Renderizar y rotar** → Three.js vía react-three-fiber, en el navegador.

Supabase no sabe nada de 3D (para él un GLB es un binario cualquiera) y
Three.js no sabe nada de tu base de datos (solo necesita una URL). Son mundos
separados que vos conectás.

---

## Pasos para correrlo

### 1. Dependencias

```bash
npm install three @react-three/fiber @react-three/drei @supabase/supabase-js
npm install -D @types/three
```

### 2. Copiá los archivos a tu proyecto

```
lib/supabase.ts
components/ModelViewer.tsx
components/UploadModel.tsx
app/page.tsx
app/glb-viewer.css
```

> Los imports usan el alias `@/` (configurado por defecto en `create-next-app`
> con TypeScript). Si no lo tenés, ajustá los imports a rutas relativas.

### 3. Configurá Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. Abrí el **SQL Editor**, pegá todo `supabase/setup.sql` y ejecutá.
   Esto crea el bucket, la tabla y las políticas RLS de una.

### 4. Variables de entorno

Copiá `.env.local.example` a `.env.local` y completá `NEXT_PUBLIC_SUPABASE_URL`
y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (dashboard → Project Settings → API).

### 5. Corré

```bash
npm run dev
```

Para probar sin tener un `.glb` propio, descargá uno de muestra del repo
oficial de Khronos (glTF-Sample-Assets) y subilo por la dropzone.

---

## Cómo funciona "rotar el modelo"

En `ModelViewer.tsx`, `<OrbitControls />` de drei te da rotación + zoom + paneo
con mouse y touch sin escribir matemática de cámara. Si querés giro automático,
agregale la prop `autoRotate`.

`<Stage />` resuelve el clásico "lo subí y se ve todo negro": un GLB sin luces
no se ilumina solo. Stage agrega luz y entorno, y encuadra el modelo solo.

---

## Tres cosas que te van a morder (en orden de probabilidad)

1. **RLS.** Si la tabla devuelve 0 filas o la subida falla sin razón aparente,
   casi seguro son las políticas. Reejecutá `setup.sql`.
2. **"window is not defined".** El visor DEBE importarse con `dynamic(..., { ssr:false })`,
   como en `app/page.tsx`. Three.js no corre en el servidor.
3. **Modelos pesados.** Los GLB pueden pesar mucho. Si vas a aceptar archivos
   grandes, mirá compresión DRACO (`useGLTF(url, true)`).

---

## Hacia producción (cuando agregues login)

- Bucket **privado** + `createSignedUrl(path, 3600)` en vez de `getPublicUrl`.
- Agregá una columna `owner uuid` a la tabla.
- Cambiá las políticas: `using (auth.uid() = owner)` en vez de `using (true)`.
- En el upload, prefijá el path con el `userId`: `${userId}/${...}`.
- Movés la subida a un Route Handler/Server Action si querés validar en el server.
```
