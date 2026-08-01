"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const links = [
  { href: "/admin", label: "Resumen", mark: "01" },
  { href: "/admin/collections", label: "Colecciones", mark: "02" },
  { href: "/admin/categories", label: "Categorias", mark: "03" },
  { href: "/admin/analytics", label: "Analitica", mark: "04" },
];

export default function AdminShell({ children, name, email }: { children: React.ReactNode; name: string; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  async function logout() { await supabase.auth.signOut(); router.replace("/admin/login"); router.refresh(); }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="app-brand" href="/admin"><span className="app-brand__mark">3D</span><span>GLB Studio</span></Link>
        <nav aria-label="Navegacion administrativa">
          {links.map((link) => {
            const active = link.href === "/admin" ? pathname === link.href : pathname.startsWith(link.href);
            return <Link href={link.href} className={active ? "is-active" : ""} key={link.href}><span>{link.mark}</span>{link.label}</Link>;
          })}
        </nav>
        <div className="admin-sidebar__account"><span>{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>{email}</small></div><button type="button" onClick={logout}>Salir</button></div>
      </aside>
      <div className="admin-main">
        <header className="admin-mobile-header"><Link className="app-brand" href="/admin"><span className="app-brand__mark">3D</span><span>Studio</span></Link><nav>{links.map((link) => <Link href={link.href} aria-label={link.label} key={link.href}>{link.mark}</Link>)}</nav></header>
        {children}
      </div>
    </div>
  );
}
