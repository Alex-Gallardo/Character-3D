import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireAdmin();
  const name = profile.full_name || user.user_metadata?.full_name || user.email || "Administrador";
  return <AdminShell name={name} email={user.email ?? ""}>{children}</AdminShell>;
}
