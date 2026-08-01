"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatDate, type CollectionRow, type ContentStatus } from "@/lib/domain";
import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 8;

export default function CollectionsManager() {
  const [rows, setRows] = useState<CollectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ContentStatus>("all");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const { data, error: loadError } = await supabase.from("collections").select("*").order("updated_at", { ascending: false });
    if (loadError) setError(loadError.message); else setRows((data ?? []) as CollectionRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  const filtered = useMemo(() => rows.filter((row) => (status === "all" || row.status === status) && `${row.name} ${row.slug}`.toLowerCase().includes(query.toLowerCase())), [query, rows, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);

  async function remove(collection: CollectionRow) {
    if (!window.confirm(`Eliminar "${collection.name}" y todas sus piezas? Esta accion no se puede deshacer.`)) return;
    const { data: items } = await supabase.from("items").select("model_bucket, model_path, preview_bucket, preview_path").eq("collection_id", collection.id);
    for (const item of items ?? []) {
      if (item.model_path) await supabase.storage.from(item.model_bucket).remove([item.model_path]);
      if (item.preview_bucket && item.preview_path) await supabase.storage.from(item.preview_bucket).remove([item.preview_path]);
    }
    const media = [collection.avatar_path, collection.cover_path].filter((path): path is string => Boolean(path));
    if (media.length) await supabase.storage.from("collection-media").remove(media);
    const { error: deleteError } = await supabase.from("collections").delete().eq("id", collection.id);
    if (deleteError) setError(deleteError.message); else void load();
  }

  return <section className="studio-panel">
    <div className="admin-toolbar"><label><span className="sr-only">Buscar colecciones</span><input type="search" placeholder="Buscar por nombre o slug..." value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></label><select aria-label="Filtrar por estado" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}><option value="all">Todos los estados</option><option value="draft">Borrador</option><option value="published">Publicado</option><option value="archived">Archivado</option></select></div>
    {loading && <div className="admin-table-loading">Cargando colecciones...</div>}
    {error && <div className="studio-state studio-state--error"><span>!</span><h3>No se pudo completar la operacion</h3><p>{error}</p><button onClick={() => void load()}>Intentar de nuevo</button></div>}
    {!loading && !error && visible.length === 0 && <div className="studio-state"><span>3D</span><h3>No hay resultados</h3><p>Crea una coleccion o ajusta los filtros.</p></div>}
    {!loading && !error && visible.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Coleccion</th><th>Estado</th><th>Actualizada</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{visible.map((collection) => <tr key={collection.id}><td><strong>{collection.name}</strong><span>/{collection.slug}</span></td><td><StatusBadge status={collection.status} /></td><td>{formatDate(collection.updated_at)}</td><td><div className="admin-row-actions"><Link href={`/admin/collections/${collection.id}`}>Editar</Link><Link href={`/admin/collections/${collection.id}/items`}>Piezas</Link><button type="button" onClick={() => void remove(collection)}>Eliminar</button></div></td></tr>)}</tbody></table></div>}
    {filtered.length > PAGE_SIZE && <nav className="admin-pagination" aria-label="Paginacion"><button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</button><span>Pagina {Math.min(page, pages)} de {pages}</span><button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Siguiente</button></nav>}
  </section>;
}
