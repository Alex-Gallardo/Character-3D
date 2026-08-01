import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import PublicHeader from "@/components/PublicHeader";
import PublicModelViewer from "@/components/PublicModelViewer";
import { formatBytes, formatDate } from "@/lib/domain";
import { getPublishedItem } from "@/lib/public-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const item = await getPublishedItem((await params).slug);
    return item ? { title: item.title, description: item.description } : { title: "Pieza no encontrada" };
  } catch {
    return { title: "Pieza 3D" };
  }
}

function Metric({ label, value }: { label: string; value: string | number | null }) {
  if (value === null || value === "") return null;
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

export default async function ItemPage({ params }: Props) {
  const item = await getPublishedItem((await params).slug).catch(() => null);
  if (!item) notFound();
  const collection = await getPublishedCollectionById(item.collection_id);

  return (
    <main className="public-page">
      <PublicHeader />
      <AnalyticsTracker event="item_view" itemId={item.id} collectionId={item.collection_id} />
      <article className="item-detail">
        <nav className="studio-breadcrumb" aria-label="Migas de pan">
          <Link href="/collections">Colecciones</Link><span>/</span>
          {collection && <><Link href={`/collections/${collection.slug}`}>{collection.name}</Link><span>/</span></>}
          <span>{item.title}</span>
        </nav>

        <header className="item-detail__head">
          <div><p className="studio-kicker">{item.category?.name ?? "Pieza 3D"} · v{item.version}</p><h1>{item.title}</h1><p>{item.description}</p></div>
          <div className="item-detail__actions">
            {item.download_enabled && <Link className="studio-button studio-button--primary" href={`/items/${item.slug}/download`}>Descargar .glb</Link>}
            <span>{formatBytes(item.file_size_bytes)}</span>
          </div>
        </header>

        <section className="studio-viewer" aria-label={`Visor de ${item.title}`}>
          {item.model_url ? <PublicModelViewer url={item.model_url} itemId={item.id} /> : <div className="studio-viewer__loading">Modelo temporalmente no disponible.</div>}
        </section>

        <div className="item-detail__columns">
          <section className="item-detail__description"><p className="studio-kicker">Sobre la pieza</p><h2>Informacion editorial</h2><p>{item.description || "Sin descripcion adicional."}</p>
            {item.tags.length > 0 && <div className="studio-tags">{item.tags.map((tag) => <span key={tag.id}>{tag.name}</span>)}</div>}
          </section>
          <section className="item-metadata" aria-label="Metadatos tecnicos">
            <Metric label="Creador" value={item.creator} />
            <Metric label="Licencia" value={item.license} />
            <Metric label="Poligonos" value={item.polygon_count?.toLocaleString("es-GT") ?? null} />
            <Metric label="Materiales" value={item.material_count} />
            <Metric label="Texturas" value={item.texture_count} />
            <Metric label="Software" value={item.source_software} />
            <Metric label="Publicado" value={formatDate(item.published_at)} />
          </section>
        </div>
      </article>
    </main>
  );
}

async function getPublishedCollectionById(id: string) {
  const collections = await import("@/lib/public-data").then((mod) => mod.getPublishedCollections()).catch(() => []);
  return collections.find((collection) => collection.id === id) ?? null;
}
