import { BUCKET, supabase } from "@/lib/supabase";

export type ModelRow = {
  id: string;
  name: string;
  path: string;
  url: string;
  size_bytes: number | null;
  created_at: string;
};

export async function getModels(userId: string) {
  const { data, error } = await supabase
    .from("models")
    .select("id, name, path, url, size_bytes, created_at")
    .eq("owner", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []) as ModelRow[];
}

export async function getModel(modelId: string, userId: string) {
  const { data, error } = await supabase
    .from("models")
    .select("id, name, path, url, size_bytes, created_at")
    .eq("id", modelId)
    .eq("owner", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return signModelUrl(data as ModelRow);
}

export async function signModelUrl(model: ModelRow) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(model.path, 60 * 60);

  if (error) throw error;

  return {
    ...model,
    url: data.signedUrl,
  };
}

export function formatModelSize(bytes: number | null) {
  if (!bytes) return "Tamano no disponible";

  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1
    ? `${megabytes.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatModelDate(date: string) {
  return new Intl.DateTimeFormat("es-GT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function getModelTitle(name: string) {
  return name.replace(/\.glb$/i, "");
}
