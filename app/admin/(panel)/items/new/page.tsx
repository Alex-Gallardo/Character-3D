import { Suspense } from "react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import ItemForm from "@/components/admin/ItemForm";
export default function NewItemPage() { return <main className="admin-content admin-content--narrow"><AdminPageHeader eyebrow="Nueva pieza" title="Incorpora un modelo 3D" description="Carga el GLB, revisa su vista previa y completa sus metadatos." /><Suspense fallback={<div className="admin-table-loading">Preparando formulario...</div>}><ItemForm /></Suspense></main>; }
