"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) { setMessage("Las contraseñas no coinciden."); return; }
    setBusy(true); setMessage(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setMessage(error.message); setBusy(false); return; }
    router.replace("/admin"); router.refresh();
  }

  return <main className="admin-reset"><form className="studio-panel studio-form" onSubmit={submit}><p className="studio-kicker">Seguridad</p><h1>Nueva contraseña</h1><p>Usa al menos 8 caracteres.</p><label><span>Nueva contraseña</span><input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required /></label><label><span>Confirmar contraseña</span><input type="password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></label>{message && <p className="studio-form__message">{message}</p>}<button className="studio-button studio-button--primary" disabled={busy}>{busy ? "Guardando..." : "Guardar contraseña"}</button></form></main>;
}
