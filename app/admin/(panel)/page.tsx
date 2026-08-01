import AdminPageHeader from "@/components/admin/AdminPageHeader";
import DashboardOverview from "@/components/admin/DashboardOverview";

export default function AdminPage() {
  return <main className="admin-content"><AdminPageHeader eyebrow="Centro de control" title="Resumen del estudio" description="Estado editorial, inventario y actividad reciente." actionHref="/admin/collections/new" actionLabel="Nueva coleccion" /><DashboardOverview /></main>;
}
