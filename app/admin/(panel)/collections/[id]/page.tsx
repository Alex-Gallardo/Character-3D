import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CollectionForm from "@/components/admin/CollectionForm";
export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <main className="admin-content admin-content--narrow"><AdminPageHeader eyebrow="Edicion" title="Editar coleccion" description="Actualiza contenido, imagenes y visibilidad." actionHref={`/admin/collections/${id}/items`} actionLabel="Gestionar piezas" /><CollectionForm collectionId={id} /></main>; }
