// lib/supabase.ts
// Cliente único de Supabase para usar desde el navegador.
// Como en este MVP no hay login, usamos la "anon key" pública directamente.
// OJO: la anon key es pública por diseño; lo que protege tus datos NO es
// ocultarla, sino las políticas RLS que definís en supabase/setup.sql.

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Faltan variables de entorno. Copiá .env.local.example a .env.local y completá los valores."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Nombre del bucket de Storage. Tiene que coincidir con el de setup.sql.
export const BUCKET = "models";
