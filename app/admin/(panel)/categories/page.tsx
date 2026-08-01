import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CategoriesManager from "@/components/admin/CategoriesManager";
export default function CategoriesPage() { return <main className="admin-content"><AdminPageHeader eyebrow="Organizacion" title="Categorias" description="Crea una taxonomia consistente para el catalogo." /><CategoriesManager /></main>; }
