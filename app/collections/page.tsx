import type { Metadata } from "next";
import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import { getPublishedCollections } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Colecciones 3D",
  description: "Explora colecciones editoriales y piezas 3D publicadas en GLB Studio.",
};

export default async function CollectionsPage() {
  let collections: Awaited<ReturnType<typeof getPublishedCollections>> = [];
  let unavailable = false;

  try {
    collections = await getPublishedCollections();
  } catch {
    unavailable = true;
  }

  return (
    <main className="public-page">
      <PublicHeader />
      <section className="catalog-hero">
        <div>
          <p className="studio-kicker">Archivo digital · GLB Studio</p>
          <h1>Colecciones que puedes explorar desde todos sus angulos.</h1>
          <p>
            Piezas 3D seleccionadas, documentadas y listas para abrir directamente
            en tu navegador.
          </p>
        </div>
        <div className="catalog-hero__object" aria-hidden="true">
          <span>3D</span><i /><i /><i />
        </div>
      </section>

      <section className="catalog-section" aria-labelledby="collections-title">
        <header className="catalog-section__head">
          <div>
            <p className="studio-kicker">Catalogo publico</p>
            <h2 id="collections-title">Colecciones publicadas</h2>
          </div>
          <span>{collections.length} disponibles</span>
        </header>

        {unavailable && (
          <div className="studio-state studio-state--error">
            <span>!</span><h3>El catalogo aun no esta configurado</h3>
            <p>Aplica la migracion de Supabase y vuelve a cargar esta pagina.</p>
          </div>
        )}

        {!unavailable && collections.length === 0 && (
          <div className="studio-state">
            <span>3D</span><h3>La primera coleccion esta en camino</h3>
            <p>Cuando el equipo publique contenido, aparecera aqui.</p>
          </div>
        )}

        <div className="collection-grid">
          {collections.map((collection, index) => (
            <Link className="collection-card" href={`/collections/${collection.slug}`} key={collection.id}>
              <div
                className="collection-card__cover"
                style={collection.cover_url ? { backgroundImage: `url(${collection.cover_url})` } : undefined}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {collection.featured && <strong>Destacada</strong>}
              </div>
              <div className="collection-card__body">
                <div
                  className="collection-card__avatar"
                  style={collection.avatar_url ? { backgroundImage: `url(${collection.avatar_url})` } : undefined}
                  aria-hidden="true"
                >{collection.avatar_url ? "" : collection.name.charAt(0)}</div>
                <div>
                  <h3>{collection.name}</h3>
                  <p>{collection.summary}</p>
                  <span>{collection.item_count} {collection.item_count === 1 ? "pieza" : "piezas"} · Explorar →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
