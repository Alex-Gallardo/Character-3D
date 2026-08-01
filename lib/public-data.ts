import "server-only";

import { cache } from "react";
import type { CategoryRow, CollectionRow, ItemRow, TagRow } from "@/lib/domain";
import { createPublicSupabaseClient } from "@/lib/supabase-public";

export type PublicCollection = CollectionRow & {
  avatar_url: string | null;
  cover_url: string | null;
  item_count: number;
};

export type PublicItem = ItemRow & {
  preview_url: string | null;
  model_url: string | null;
  category: CategoryRow | null;
  tags: TagRow[];
};

async function signAsset(bucket: string | null, path: string | null, expires = 3600) {
  if (!bucket || !path) return null;
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expires);
  return error ? null : data.signedUrl;
}

async function hydrateCollection(collection: CollectionRow): Promise<PublicCollection> {
  const supabase = createPublicSupabaseClient();
  const [{ count }, avatarUrl, coverUrl] = await Promise.all([
    supabase.from("items").select("id", { count: "exact", head: true })
      .eq("collection_id", collection.id).eq("status", "published"),
    signAsset("collection-media", collection.avatar_path),
    signAsset("collection-media", collection.cover_path),
  ]);

  return {
    ...collection,
    avatar_url: avatarUrl,
    cover_url: coverUrl,
    item_count: count ?? 0,
  };
}

export const getPublishedCollections = cache(async () => {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("collections")
    .select("*")
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("published_at", { ascending: false });

  if (error) throw error;
  return Promise.all(((data ?? []) as CollectionRow[]).map(hydrateCollection));
});

export const getPublishedCollection = cache(async (slug: string) => {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("collections")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw error;
  return data ? hydrateCollection(data as CollectionRow) : null;
});

async function hydrateItem(item: ItemRow, includeModel = false): Promise<PublicItem> {
  const supabase = createPublicSupabaseClient();
  const [previewUrl, modelUrl, categoryResult, tagsResult] = await Promise.all([
    signAsset(item.preview_bucket, item.preview_path),
    includeModel ? signAsset(item.model_bucket, item.model_path, 1800) : Promise.resolve(null),
    item.category_id
      ? supabase.from("categories").select("*").eq("id", item.category_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("item_tags").select("tag_id").eq("item_id", item.id),
  ]);

  const tagIds = (tagsResult.data ?? []).map((row) => row.tag_id as string);
  const { data: tags } = tagIds.length
    ? await supabase.from("tags").select("id, name, slug").in("id", tagIds)
    : { data: [] as TagRow[] };

  return {
    ...item,
    preview_url: previewUrl,
    model_url: modelUrl,
    category: categoryResult.data as CategoryRow | null,
    tags: (tags ?? []) as TagRow[],
  };
}

export const getPublishedItemsForCollection = cache(async (collectionId: string) => {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("collection_id", collectionId)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("published_at", { ascending: false });

  if (error) throw error;
  return Promise.all(((data ?? []) as ItemRow[]).map((item) => hydrateItem(item)));
});

export const getPublishedItem = cache(async (slug: string) => {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw error;
  return data ? hydrateItem(data as ItemRow, true) : null;
});
