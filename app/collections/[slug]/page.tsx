import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import PublicHeader from "@/components/PublicHeader";
import { formatBytes } from "@/lib/domain";
import { getPublishedCollection, getPublishedItemsForCollection } from "@/lib/public-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const collection = await getPublishedCollection((await params).slug);
    return collection
      ? { title: collection.name, description: collection.summary }
      : { title: "Coleccion no encontrada" };
  } catch {
    return { title: "Coleccion" };
  }
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collection = await getPublishedCollection(slug).catch(() => null);
  if (!collection) notFound();
  const items = await getPublishedItemsForCollection(collection.id).catch(() => []);

  return (
    <main className="public-page">
      <PublicHeader />
      <AnalyticsTracker event="collection_view" collectionId={collection.id} />
      <section
        className="collection-hero"
        style={collection.cover_url ? { backgroundImage: `linear-gradient(90deg, rgba(8,11,18,.96), rgba(8,11,18,.55)), url(${collection.cover_url})` } : undefined}
      >
        <Link href="/collections" className="studio-back">← Todas las colecciones</Link>
        <div className="collection-hero__content">
          <div
            className="collection-hero__avatar"
            style={collection.avatar_url ? { backgroundImage: `url(${collection.avatar_url})` } : undefined}
            aria-hidden="true"
          >{collection.avatar_url ? "" : collection.name.charAt(0)}</div>
          <div>
            <p className="studio-kicker">Coleccion · {items.length} piezas</p>
            <h1>{collection.name}</h1>
            <p>{collection.description || collection.summary}</p>
          </div>
        </div>
      </section>

      <section className="catalog-section">
        <header className="catalog-section__head">
          <div><p className="studio-kicker">Inventario 3D</p><h2>Piezas de la coleccion</h2></div>
        </header>
        {items.length === 0 && (
          <div className="studio-state"><span>GLB</span><h3>Sin piezas publicadas</h3><p>Esta coleccion se esta preparando.</p></div>
        )}
        <div className="item-grid">
          {items.map((item, index) => (
            <Link className="item-card" href={`/items/${item.slug}`} key={item.id}>
              <div
                className="item-card__preview"
                style={item.preview_url ? { backgroundImage: `url(${item.preview_url})` } : undefined}
              >
                <span>{String(index + 1).padStart(2, "0")}</span><strong>GLB</strong>
                {!item.preview_url && <i aria-hidden="true" />}
              </div>
              <div className="item-card__body">
                <p>{item.category?.name ?? "Pieza 3D"}</p>
                <h3>{item.title}</h3>
                <span>{formatBytes(item.file_size_bytes)} · Ver pieza →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
