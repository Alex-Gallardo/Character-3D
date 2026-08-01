import { createBrowserClient } from "@supabase/ssr";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Faltan variables de entorno. Copia env.local.example a .env.local y completa los valores."
  );
}

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

export const BUCKET = "models";
export const MODEL_BUCKET = "glb-models";
export const PREVIEW_BUCKET = "previews";
export const COLLECTION_MEDIA_BUCKET = "collection-media";
