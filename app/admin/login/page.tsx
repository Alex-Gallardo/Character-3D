import { Suspense } from "react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return <Suspense fallback={<main className="app-loading"><span className="app-loading__spinner" /><p>Preparando acceso...</p></main>}><AdminLoginForm /></Suspense>;
}
