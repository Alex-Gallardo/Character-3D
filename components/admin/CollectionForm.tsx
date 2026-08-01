"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { COLLECTION_MEDIA_BUCKET, supabase } from "@/lib/supabase";
import { slugify, storageSafeName, type CollectionRow, type ContentStatus } from "@/lib/domain";

type Draft = Pick<CollectionRow, "name" | "slug" | "summary" | "description" | "status" | "featured">;
const empty: Draft = { name: "", slug: "", summary: "", description: "", status: "draft", featured: false };

export default function CollectionForm({ collectionId }: { collectionId?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(empty);
  const [slugTouched, setSlugTouched] = useState(Boolean(collectionId));
  const [existing, setExisting] = useState<CollectionRow | null>(null);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [loading, setLoading] = useState(Boolean(collectionId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!collectionId) return;
    void supabase.from("collections").select("*").eq("id", collectionId).maybeSingle().then(({ data, error: loadError }) => {
      if (loadError || !data) setError(loadError?.message ?? "Coleccion no encontrada.");
      else { const row = data as CollectionRow; setExisting(row); setDraft({ name: row.name, slug: row.slug, summary: row.summary, description: row.description, status: row.status, featured: row.featured }); }
      setLoading(false);
    });
  }, [collectionId]);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  function validateImage(file: File | null, label: string) {
    if (!file) return;
    if (!file.type.startsWith("image/")) throw new Error(`${label} debe ser una imagen.`);
    if (file.size > 10 * 1024 * 1024) throw new Error(`${label} no puede superar 10 MB.`);
  }
  async function uploadImage(id: string, file: File, kind: "avatar" | "cover") {
    const path = `collections/${id}/${kind}-${Date.now()}-${storageSafeName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from(COLLECTION_MEDIA_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;
    return path;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null);
    const id = collectionId ?? crypto.randomUUID();
    const slug = slugify(draft.slug || draft.name);
    const uploaded: string[] = [];
    try {
      if (!slug) throw new Error("El slug no es valido.");
      validateImage(avatar, "El avatar"); validateImage(cover, "La portada");
      const { data: duplicate } = await supabase.from("collections").select("id").eq("slug", slug).neq("id", id).maybeSingle();
      if (duplicate) throw new Error("El slug ya esta en uso.");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("La sesion expiro. Vuelve a iniciar sesion.");
      const avatarPath = avatar ? await uploadImage(id, avatar, "avatar") : existing?.avatar_path ?? null;
      if (avatar && avatarPath) uploaded.push(avatarPath);
      const coverPath = cover ? await uploadImage(id, cover, "cover") : existing?.cover_path ?? null;
      if (cover && coverPath) uploaded.push(coverPath);
      const payload = { id, ...draft, slug, name: draft.name.trim(), summary: draft.summary.trim(), description: draft.description.trim(), avatar_path: avatarPath, cover_path: coverPath, author_id: existing?.author_id ?? user.id, published_at: draft.status === "published" ? existing?.published_at ?? new Date().toISOString() : null };
      const { error: saveError } = collectionId ? await supabase.from("collections").update(payload).eq("id", id) : await supabase.from("collections").insert(payload);
      if (saveError) throw saveError;
      const obsolete = [avatar && existing?.avatar_path, cover && existing?.cover_path].filter((path): path is string => Boolean(path));
      if (obsolete.length) await supabase.storage.from(COLLECTION_MEDIA_BUCKET).remove(obsolete);
      router.push(`/admin/collections/${id}/items`); router.refresh();
    } catch (saveError) {
      if (uploaded.length) await supabase.storage.from(COLLECTION_MEDIA_BUCKET).remove(uploaded);
      setError(saveError instanceof Error ? saveError.message : "No se pudo guardar la coleccion."); setBusy(false);
    }
  }

  if (loading) return <div className="admin-table-loading">Cargando coleccion...</div>;
  return <form className="studio-form admin-editor" onSubmit={submit}>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Informacion principal</p><h2>Identidad editorial</h2></div></div>
      <div className="studio-form__grid"><label><span>Nombre *</span><input value={draft.name} onChange={(e) => { update("name", e.target.value); if (!slugTouched) update("slug", slugify(e.target.value)); }} minLength={2} maxLength={120} required /></label><label><span>Slug *</span><input value={draft.slug} onChange={(e) => { setSlugTouched(true); update("slug", slugify(e.target.value)); }} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /><small>/collections/{draft.slug || "mi-coleccion"}</small></label></div>
      <label><span>Resumen *</span><textarea value={draft.summary} onChange={(e) => update("summary", e.target.value)} maxLength={240} rows={3} required /><small>{draft.summary.length}/240</small></label>
      <label><span>Descripcion</span><textarea value={draft.description} onChange={(e) => update("description", e.target.value)} rows={7} /></label>
    </section>
    <section className="studio-panel"><div className="studio-panel__head"><div><p className="studio-kicker">Presentacion</p><h2>Avatar y portada</h2></div></div><div className="studio-form__grid"><label className="studio-file"><span>Avatar · 1:1</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => setAvatar(e.target.files?.[0] ?? null)} /><small>{avatar?.name ?? (existing?.avatar_path ? "Imagen actual configurada" : "PNG, JPG, WebP o AVIF · max. 10 MB")}</small></label><label className="studio-file"><span>Portada · horizontal</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => setCover(e.target.files?.[0] ?? null)} /><small>{cover?.name ?? (existing?.cover_path ? "Imagen actual configurada" : "PNG, JPG, WebP o AVIF · max. 10 MB")}</small></label></div></section>
    <section className="studio-panel"><div className="studio-form__grid"><label><span>Estado</span><select value={draft.status} onChange={(e) => update("status", e.target.value as ContentStatus)}><option value="draft">Borrador</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></label><label className="studio-check"><input type="checkbox" checked={draft.featured} onChange={(e) => update("featured", e.target.checked)} /><span>Destacar en el catalogo</span></label></div>{draft.status === "published" && <p className="studio-form__notice">Al guardar, la coleccion sera visible. Solo se mostraran sus piezas publicadas.</p>}</section>
    {error && <p className="studio-form__message studio-form__message--error" role="alert">{error}</p>}
    <div className="admin-editor__actions"><button className="studio-button studio-button--primary" disabled={busy}>{busy ? "Guardando..." : collectionId ? "Guardar cambios" : "Crear coleccion"}</button><button className="studio-button" type="button" onClick={() => router.back()} disabled={busy}>Cancelar</button></div>
  </form>;
}
