import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CollectionsManager from "@/components/admin/CollectionsManager";

export default function AdminCollectionsPage() { return <main className="admin-content"><AdminPageHeader eyebrow="Contenido editorial" title="Colecciones" description="Busca, filtra y gestiona las colecciones del catalogo." actionHref="/admin/collections/new" actionLabel="Nueva coleccion" /><CollectionsManager /></main>; }
