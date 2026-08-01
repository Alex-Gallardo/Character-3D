import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Faltan variables de entorno. Copia env.local.example a .env.local y completa los valores."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const BUCKET = "models";
