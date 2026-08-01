import { Suspense } from "react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import ItemForm from "@/components/admin/ItemForm";
export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <main className="admin-content admin-content--narrow"><AdminPageHeader eyebrow="Edicion" title="Editar pieza" description="Actualiza archivos, metadatos y publicacion." /><Suspense fallback={<div className="admin-table-loading">Preparando formulario...</div>}><ItemForm itemId={id} /></Suspense></main>; }
