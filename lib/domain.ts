export type ContentStatus = "draft" | "published" | "archived";

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_path: string | null;
  role: "admin" | "user";
};

export type CollectionRow = {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  avatar_path: string | null;
  cover_path: string | null;
  status: ContentStatus;
  featured: boolean;
  author_id: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type ItemRow = {
  id: string;
  collection_id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string | null;
  model_bucket: string;
  model_path: string;
  preview_bucket: string | null;
  preview_path: string | null;
  creator: string | null;
  license: string;
  usage_rights: string | null;
  file_size_bytes: number | null;
  version: string;
  polygon_count: number | null;
  material_count: number | null;
  texture_count: number | null;
  source_software: string | null;
  status: ContentStatus;
  download_enabled: boolean;
  featured: boolean;
  author_id: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type TagRow = { id: string; name: string; slug: string };

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function formatBytes(bytes: number | null) {
  if (bytes === null) return "No disponible";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(value: string | null) {
  if (!value) return "Sin publicar";
  return new Intl.DateTimeFormat("es-GT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function storageSafeName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-").toLowerCase();
}
