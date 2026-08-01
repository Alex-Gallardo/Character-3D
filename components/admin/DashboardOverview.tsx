"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatDate, type CollectionRow, type ItemRow } from "@/lib/domain";

type Summary = { collections: number; items: number; published: number; downloads: number; recent: ItemRow[]; collectionsList: CollectionRow[] };

export default function DashboardOverview() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      supabase.from("collections").select("id", { count: "exact", head: true }),
      supabase.from("items").select("id", { count: "exact", head: true }),
      supabase.from("items").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("analytics_daily").select("event_count").eq("event_name", "download"),
      supabase.from("items").select("*").order("updated_at", { ascending: false }).limit(5),
      supabase.from("collections").select("*").order("updated_at", { ascending: false }).limit(5),
    ]).then((results) => {
      const firstError = results.find((result) => result.error)?.error;
      if (firstError) throw firstError;
      if (!active) return;
      const downloads = (results[3].data ?? []).reduce((sum, row) => sum + Number(row.event_count), 0);
      setData({ collections: results[0].count ?? 0, items: results[1].count ?? 0, published: results[2].count ?? 0, downloads, recent: (results[4].data ?? []) as ItemRow[], collectionsList: (results[5].data ?? []) as CollectionRow[] });
    }).catch((loadError: unknown) => active && setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el panel."));
    return () => { active = false; };
  }, []);

  if (error) return <div className="studio-state studio-state--error"><span>!</span><h3>No se pudo cargar el resumen</h3><p>{error}</p></div>;
  if (!data) return <div className="admin-skeleton"><span /><span /><span /><span /></div>;

  const collectionNames = new Map(data.collectionsList.map((collection) => [collection.id, collection.name]));
  return <>
    <section className="metric-grid" aria-label="Indicadores generales">
      <article><span>Colecciones</span><strong>{data.collections}</strong><small>en total</small></article>
      <article><span>Piezas</span><strong>{data.items}</strong><small>{data.published} publicadas</small></article>
      <article><span>Descargas</span><strong>{data.downloads}</strong><small>registradas</small></article>
      <article><span>Tasa publicada</span><strong>{data.items ? Math.round(data.published / data.items * 100) : 0}%</strong><small>del inventario</small></article>
    </section>
    <section className="studio-panel admin-recent"><div className="studio-panel__head"><div><p className="studio-kicker">Actividad editorial</p><h2>Actualizaciones recientes</h2></div><Link href="/admin/collections">Ver inventario</Link></div>
      {data.recent.length === 0 ? <div className="studio-state"><span>GLB</span><h3>Aun no hay piezas</h3><p>Crea una coleccion y sube el primer modelo.</p></div> : <div className="admin-list">{data.recent.map((item) => <Link href={`/admin/items/${item.id}/edit`} key={item.id}><div className="admin-list__mark">3D</div><div><strong>{item.title}</strong><span>{collectionNames.get(item.collection_id) ?? "Coleccion"}</span></div><time>{formatDate(item.updated_at)}</time><span>→</span></Link>)}</div>}
    </section>
  </>;
}
