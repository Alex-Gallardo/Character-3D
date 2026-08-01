import AdminPageHeader from "@/components/admin/AdminPageHeader";
import ItemsManager from "@/components/admin/ItemsManager";
export default async function CollectionItemsPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <main className="admin-content"><AdminPageHeader eyebrow="Inventario" title="Piezas de la coleccion" description="Carga, valida, publica y organiza modelos GLB." /><ItemsManager collectionId={id} /></main>; }
