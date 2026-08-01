"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(
    searchParams.get("error") === "forbidden"
      ? "Tu cuenta no tiene permisos administrativos."
      : searchParams.get("error") === "oauth"
        ? "No se pudo completar el acceso con Google."
        : null
  );
  const next = searchParams.get("next")?.startsWith("/") ? searchParams.get("next")! : "/admin";

  async function verifyAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("No se pudo validar la sesion.");
    const { data, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (error) throw error;
    if (data?.role !== "admin") {
      await supabase.auth.signOut();
      throw new Error("Esta cuenta no tiene permisos administrativos.");
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setMessage(error.message); setBusy(false); return; }
    try {
      await verifyAdmin();
      router.replace(next); router.refresh();
    } catch (loginError) {
      setMessage(loginError instanceof Error ? loginError.message : "Acceso no permitido.");
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true); setMessage(null);
    const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback } });
    if (error) { setMessage(error.message); setBusy(false); }
  }

  async function handleRecovery() {
    if (!email.trim()) { setMessage("Escribe tu correo para enviar la recuperacion."); return; }
    setBusy(true); setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setMessage(error ? error.message : "Revisa tu correo para restablecer la contraseña.");
    setBusy(false);
  }

  return (
    <main className="admin-login">
      <section className="admin-login__intro">
        <Link className="app-brand" href="/collections"><span className="app-brand__mark">3D</span><span>GLB Studio</span></Link>
        <div><p className="studio-kicker">Panel editorial</p><h1>Publica experiencias 3D con control total.</h1><p>Organiza colecciones, valida modelos y sigue el interes de tu audiencia desde un solo lugar.</p></div>
        <small>Acceso reservado para administradores.</small>
      </section>
      <section className="admin-login__card" aria-labelledby="login-title">
        <div><p className="studio-kicker">Bienvenido</p><h2 id="login-title">Iniciar sesion</h2><p>Usa una cuenta con rol administrador.</p></div>
        <button className="admin-google" type="button" disabled={busy} onClick={handleGoogle}><span>G</span>Continuar con Google</button>
        <div className="admin-login__divider"><span>o usa tu correo</span></div>
        <form className="studio-form" onSubmit={handleLogin}>
          <label><span>Correo electronico</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label><span>Contraseña</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" minLength={6} required /></label>
          {message && <p className="studio-form__message" role="status">{message}</p>}
          <button className="studio-button studio-button--primary" type="submit" disabled={busy}>{busy ? "Validando..." : "Entrar al panel"}</button>
          <button className="studio-link-button" type="button" disabled={busy} onClick={handleRecovery}>Olvide mi contraseña</button>
        </form>
      </section>
    </main>
  );
}
