"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MODEL_BUCKET, PREVIEW_BUCKET, supabase } from "@/lib/supabase";
import { slugify, storageSafeName, type CategoryRow, type CollectionRow, type ContentStatus, type ItemRow } from "@/lib/domain";

const ModelViewer = dynamic(() => import("@/components/ModelViewer"), { ssr: false, loading: () => <div className="studio-viewer__loading">Cargando vista previa...</div> });

type Draft = {
  collection_id: string; title: string; slug: string; description: string; category_id: string;
  creator: string; license: string; usage_rights: string; version: string;
  polygon_count: string; material_count: string; texture_count: string; source_software: string;
  status: ContentStatus; download_enabled: boolean; featured: boolean; tags: string;
};

const initial: Draft = { collection_id: "", title: "", slug: "", description: "", category_id: "", creator: "", license: "Todos los derechos reservados", usage_rights: "", version: "1.0", polygon_count: "", material_count: "", texture_count: "", source_software: "", status: "draft", download_enabled: true, featured: false, tags: "" };

function optionalNumber(value: string) { return value === "" ? null : Number(value); }

export default function ItemForm({ itemId }: { itemId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState<Draft>({ ...initial, collection_id: searchParams.get("collection") ?? "" });
  const [slugTouched, setSlugTouched] = useState(Boolean(itemId));
  const [existing, setExisting] = useState<ItemRow | null>(null);
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [existingModelUrl, setExistingModelUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase.from("collections").select("*").neq("status", "archived").order("name"),
      supabase.from("categories").select("*").eq("active", true).order("name"),
      itemId ? supabase.from("items").select("*").eq("id", itemId).maybeSingle() : Promise.resolve({ data: null, error: null }),
      itemId ? supabase.from("item_tags").select("tag_id").eq("item_id", itemId) : Promise.resolve({ data: [], error: null }),
    ]).then(async ([collectionResult, categoryResult, itemResult, itemTagsResult]) => {
      const loadError = collectionResult.error ?? categoryResult.error ?? itemResult.error ?? itemTagsResult.error;
      if (loadError) throw loadError;
      if (!active) return;
      setCollections((collectionResult.data ?? []) as CollectionRow[]); setCategories((categoryResult.data ?? []) as CategoryRow[]);
      if (itemResult.data) {
        const row = itemResult.data as ItemRow; setExisting(row);
        const tagIds = (itemTagsResult.data ?? []).map((entry) => entry.tag_id as string);
        const { data: tags } = tagIds.length ? await supabase.from("tags").select("name").in("id", tagIds) : { data: [] };
        setDraft({ collection_id: row.collection_id, title: row.title, slug: row.slug, description: row.description, category_id: row.category_id ?? "", creator: row.creator ?? "", license: row.license, usage_rights: row.usage_rights ?? "", version: row.version, polygon_count: row.polygon_count?.toString() ?? "", material_count: row.material_count?.toString() ?? "", texture_count: row.texture_count?.toString() ?? "", source_software: row.source_software ?? "", status: row.status, download_enabled: row.download_enabled, featured: row.featured, tags: (tags ?? []).map((tag) => tag.name).join(", ") });
        const { data: signed } = await supabase.storage.from(row.model_bucket).createSignedUrl(row.model_path, 3600);
        if (active) setExistingModelUrl(signed?.signedUrl ?? null);
      }
      setLoading(false);
    }).catch((loadError: unknown) => { if (active) { setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el formulario."); setLoading(false); } });
    return () => { active = false; };
  }, [itemId]);

  const localModelUrl = useMemo(() => modelFile ? URL.createObjectURL(modelFile) : null, [modelFile]);
  useEffect(() => () => { if (localModelUrl) URL.revokeObjectURL(localModelUrl); }, [localModelUrl]);
  const viewerUrl = localModelUrl ?? existingModelUrl;
  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((current) => ({ ...current, [key]: value })); }

  async function upload(bucket: string, id: string, file: File, kind: string) {
    const path = `items/${id}/${kind}-${Date.now()}-${storageSafeName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || (kind === "model" ? "model/gltf-binary" : undefined), upsert: false });
    if (uploadError) throw uploadError;
    return path;
  }

  async function saveTags(id: string) {
    const names = Array.from(new Set(draft.tags.split(",").map((name) => name.trim()).filter(Boolean))).slice(0, 20);
    const tagRows: { id: string; name: string; slug: string }[] = [];
    for (const name of names) {
      const slug = slugify(name); if (!slug) continue;
      const { data, error: tagError } = await supabase.from("tags").upsert({ name, slug }, { onConflict: "slug" }).select("id, name, slug").single();
      if (tagError) throw tagError; tagRows.push(data);
    }
    const { error: clearError } = await supabase.from("item_tags").delete().eq("item_id", id); if (clearError) throw clearError;
    if (tagRows.length) { const { error: relationError } = await supabase.from("item_tags").insert(tagRows.map((tag) => ({ item_id: id, tag_id: tag.id }))); if (relationError) throw relationError; }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null);
    const id = itemId ?? crypto.randomUUID(); const slug = slugify(draft.slug || draft.title);
    const uploaded: { bucket: string; path: string }[] = [];
    try {
      if (!slug || !draft.collection_id) throw new Error("Completa la coleccion y un slug valido.");
      if (!existing && !modelFile) throw new Error("Selecciona un archivo .glb.");
      if (modelFile && (!modelFile.name.toLowerCase().endsWith(".glb") || modelFile.size > 200 * 1024 * 1024)) throw new Error("El modelo debe ser .glb y no superar 200 MB.");
      if (previewFile && (!previewFile.type.startsWith("image/") || previewFile.size > 10 * 1024 * 1024)) throw new Error("El preview debe ser una imagen de hasta 10 MB.");
      const { data: duplicate } = await supabase.from("items").select("id").eq("slug", slug).neq("id", id).maybeSingle(); if (duplicate) throw new Error("El slug ya esta en uso.");
      const { data: { user } } = await supabase.auth.getUser(); if (!user) throw new Error("La sesion expiro.");
      const modelPath = modelFile ? await upload(MODEL_BUCKET, id, modelFile, "model") : existing!.model_path; if (modelFile) uploaded.push({ bucket: MODEL_BUCKET, path: modelPath });
      const previewPath = previewFile ? await upload(PREVIEW_BUCKET, id, previewFile, "preview") : existing?.preview_path ?? null; if (previewFile && previewPath) uploaded.push({ bucket: PREVIEW_BUCKET, path: previewPath });
      const payload = { id, collection_id: draft.collection_id, title: draft.title.trim(), slug, description: draft.description.trim(), category_id: draft.category_id || null, model_bucket: modelFile ? MODEL_BUCKET : existing?.model_bucket ?? MODEL_BUCKET, model_path: modelPath, preview_bucket: previewPath ? PREVIEW_BUCKET : existing?.preview_bucket ?? PREVIEW_BUCKET, preview_path: previewPath, creator: draft.creator.trim() || null, license: draft.license.trim(), usage_rights: draft.usage_rights.trim() || null, file_size_bytes: modelFile?.size ?? existing?.file_size_bytes ?? null, version: draft.version.trim() || "1.0", polygon_count: optionalNumber(draft.polygon_count), material_count: optionalNumber(draft.material_count), texture_count: optionalNumber(draft.texture_count), source_software: draft.source_software.trim() || null, status: draft.status, download_enabled: draft.download_enabled, featured: draft.featured, author_id: existing?.author_id ?? user.id, published_at: draft.status === "published" ? existing?.published_at ?? new Date().toISOString() : null };
      const { error: saveError } = itemId ? await supabase.from("items").update(payload).eq("id", id) : await supabase.from("items").insert(payload); if (saveError) throw saveError;
      if (modelFile && existing?.model_path) await supabase.storage.from(existing.model_bucket).remove([existing.model_path]);
      if (previewFile && existing?.preview_path && existing.preview_bucket) await supabase.storage.from(existing.preview_bucket).remove([existing.preview_path]);
      try { await saveTags(id); } catch (tagError) { setError(`La pieza se guardo, pero no sus etiquetas: ${tagError instanceof Error ? tagError.message : "error desconocido"}`); setBusy(false); return; }
      router.push(`/admin/collections/${draft.collection_id}/items`); router.refresh();
    } catch (saveError) {
      await Promise.all(uploaded.map((file) => supabase.storage.from(file.bucket).remove([file.path])));
      setError(saveError instanceof Error ? saveError.message : "No se pudo guardar la pieza."); setBusy(false);
    }
  }

  if (loading) return <div className="admin-table-loading">Cargando pieza...</div>;
  return <form className="studio-form admin-editor" onSubmit={submit}>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Informacion editorial</p><h2>Identidad de la pieza</h2></div></div><div className="studio-form__grid"><label><span>Coleccion *</span><select value={draft.collection_id} onChange={(e) => update("collection_id", e.target.value)} required><option value="">Selecciona...</option>{collections.map((collection) => <option value={collection.id} key={collection.id}>{collection.name}</option>)}</select></label><label><span>Categoria</span><select value={draft.category_id} onChange={(e) => update("category_id", e.target.value)}><option value="">Sin categoria</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label><span>Titulo *</span><input value={draft.title} onChange={(e) => { update("title", e.target.value); if (!slugTouched) update("slug", slugify(e.target.value)); }} minLength={2} maxLength={160} required /></label><label><span>Slug *</span><input value={draft.slug} onChange={(e) => { setSlugTouched(true); update("slug", slugify(e.target.value)); }} required /></label></div><label><span>Descripcion *</span><textarea rows={6} value={draft.description} onChange={(e) => update("description", e.target.value)} required /></label><div className="studio-form__grid"><label><span>Creador o autor</span><input value={draft.creator} onChange={(e) => update("creator", e.target.value)} /></label><label><span>Etiquetas</span><input value={draft.tags} onChange={(e) => update("tags", e.target.value)} placeholder="mobiliario, vintage, interior" /><small>Separadas por comas · maximo 20</small></label></div></section>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Archivos</p><h2>Modelo y preview</h2></div></div><div className="studio-form__grid"><label className="studio-file"><span>Modelo .glb *</span><input type="file" accept=".glb,model/gltf-binary" onChange={(e) => setModelFile(e.target.files?.[0] ?? null)} /><small>{modelFile?.name ?? (existing ? "Modelo actual configurado" : "Maximo 200 MB")}</small></label><label className="studio-file"><span>Imagen de preview</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => setPreviewFile(e.target.files?.[0] ?? null)} /><small>{previewFile?.name ?? (existing?.preview_path ? "Preview actual configurado" : "Maximo 10 MB")}</small></label></div>{viewerUrl && <div className="admin-model-preview"><ModelViewer url={viewerUrl} /><span>Vista previa antes de publicar</span></div>}</section>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Derechos y version</p><h2>Uso del archivo</h2></div></div><div className="studio-form__grid"><label><span>Licencia *</span><input value={draft.license} onChange={(e) => update("license", e.target.value)} required /></label><label><span>Version</span><input value={draft.version} onChange={(e) => update("version", e.target.value)} /></label></div><label><span>Derechos de uso</span><textarea rows={3} value={draft.usage_rights} onChange={(e) => update("usage_rights", e.target.value)} /></label></section>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Ficha tecnica</p><h2>Metadatos opcionales</h2></div></div><div className="studio-form__grid studio-form__grid--four"><label><span>Poligonos</span><input type="number" min="0" value={draft.polygon_count} onChange={(e) => update("polygon_count", e.target.value)} /></label><label><span>Materiales</span><input type="number" min="0" value={draft.material_count} onChange={(e) => update("material_count", e.target.value)} /></label><label><span>Texturas</span><input type="number" min="0" value={draft.texture_count} onChange={(e) => update("texture_count", e.target.value)} /></label><label><span>Software de origen</span><input value={draft.source_software} onChange={(e) => update("source_software", e.target.value)} /></label></div></section>
    <section className="studio-panel"><div className="studio-form__grid"><label><span>Estado</span><select value={draft.status} onChange={(e) => update("status", e.target.value as ContentStatus)}><option value="draft">Borrador</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></label><div className="studio-check-stack"><label className="studio-check"><input type="checkbox" checked={draft.download_enabled} onChange={(e) => update("download_enabled", e.target.checked)} /><span>Permitir descarga</span></label><label className="studio-check"><input type="checkbox" checked={draft.featured} onChange={(e) => update("featured", e.target.checked)} /><span>Marcar como destacada</span></label></div></div>{draft.status === "published" && <p className="studio-form__notice">La pieza sera publica si su coleccion tambien esta publicada.</p>}</section>
    {error && <p className="studio-form__message studio-form__message--error" role="alert">{error}</p>}<div className="admin-editor__actions"><button className="studio-button studio-button--primary" disabled={busy}>{busy ? "Guardando..." : itemId ? "Guardar cambios" : "Crear pieza"}</button><button className="studio-button" type="button" onClick={() => router.back()} disabled={busy}>Cancelar</button></div>
  </form>;
}
