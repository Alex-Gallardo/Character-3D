"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import StatusBadge from "@/components/admin/StatusBadge";
import { formatBytes, formatDate, type CollectionRow, type ItemRow } from "@/lib/domain";
import { supabase } from "@/lib/supabase";

export default function ItemsManager({ collectionId }: { collectionId: string }) {
  const [collection, setCollection] = useState<CollectionRow | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const [collectionResult, itemsResult] = await Promise.all([
      supabase.from("collections").select("*").eq("id", collectionId).maybeSingle(),
      supabase.from("items").select("*").eq("collection_id", collectionId).order("updated_at", { ascending: false }),
    ]);
    const loadError = collectionResult.error ?? itemsResult.error;
    if (loadError) setError(loadError.message); else { setCollection(collectionResult.data as CollectionRow); setItems((itemsResult.data ?? []) as ItemRow[]); }
    setLoading(false);
  }, [collectionId]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  async function remove(item: ItemRow) {
    if (!window.confirm(`Eliminar "${item.title}" y sus archivos? Esta accion no se puede deshacer.`)) return;
    setError(null);
    const removals = [supabase.storage.from(item.model_bucket).remove([item.model_path])];
    if (item.preview_bucket && item.preview_path) removals.push(supabase.storage.from(item.preview_bucket).remove([item.preview_path]));
    const storageResults = await Promise.all(removals);
    const storageError = storageResults.find((result) => result.error)?.error;
    if (storageError) { setError(`No se eliminaron los archivos: ${storageError.message}`); return; }
    const { error: deleteError } = await supabase.from("items").delete().eq("id", item.id);
    if (deleteError) setError(deleteError.message); else void load();
  }

  const visible = items.filter((item) => `${item.title} ${item.slug}`.toLowerCase().includes(query.toLowerCase()));
  if (loading) return <div className="admin-table-loading">Cargando piezas...</div>;
  return <>
    <div className="collection-admin-summary"><div><p className="studio-kicker">Coleccion activa</p><h2>{collection?.name ?? "Coleccion"}</h2><p>{items.length} {items.length === 1 ? "pieza" : "piezas"} en el inventario.</p></div><div><Link className="studio-button" href={`/admin/collections/${collectionId}`}>Editar coleccion</Link><Link className="studio-button studio-button--primary" href={`/admin/items/new?collection=${collectionId}`}>Nueva pieza</Link></div></div>
    <section className="studio-panel"><div className="admin-toolbar"><label><span className="sr-only">Buscar piezas</span><input type="search" placeholder="Buscar piezas..." value={query} onChange={(e) => setQuery(e.target.value)} /></label></div>
      {error && <div className="studio-state studio-state--error"><span>!</span><h3>No se pudo completar la operacion</h3><p>{error}</p></div>}
      {!error && visible.length === 0 && <div className="studio-state"><span>GLB</span><h3>{items.length ? "No hay coincidencias" : "Coleccion vacia"}</h3><p>{items.length ? "Prueba con otro termino." : "Sube la primera pieza GLB de esta coleccion."}</p></div>}
      {!error && visible.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Pieza</th><th>Estado</th><th>Tamaño</th><th>Actualizada</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><span>/{item.slug}</span></td><td><StatusBadge status={item.status} /></td><td>{formatBytes(item.file_size_bytes)}</td><td>{formatDate(item.updated_at)}</td><td><div className="admin-row-actions"><Link href={`/admin/items/${item.id}/edit`}>Editar</Link>{item.status === "published" && <Link href={`/items/${item.slug}`} target="_blank">Ver</Link>}<button type="button" onClick={() => void remove(item)}>Eliminar</button></div></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}
