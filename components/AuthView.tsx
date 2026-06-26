"use client";

import { FormEvent, useState } from "react";
import { supabase } from "@/lib/supabase";

type AuthMode = "sign-in" | "sign-up";

export default function AuthView() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignUp = mode === "sign-up";

  async function handleGoogleLogin() {
    setError(null);
    setNotice(null);
    setBusy(true);

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (authError) {
      setError(authError.message);
      setBusy(false);
    }
  }

  async function handleEmailAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    const credentials = {
      email: email.trim(),
      password,
    };

    const { error: authError } = isSignUp
      ? await supabase.auth.signUp({
          ...credentials,
          options: {
            emailRedirectTo: window.location.origin,
          },
        })
      : await supabase.auth.signInWithPassword(credentials);

    if (authError) {
      setError(authError.message);
      setBusy(false);
      return;
    }

    if (isSignUp) {
      setNotice("Cuenta creada. Si Supabase requiere confirmación, revisa tu correo.");
    }

    setBusy(false);
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero" aria-label="Presentación">
        <div className="auth-hero__content">
          <p className="auth-hero__eyebrow">GLB Workspace</p>
          <h1 className="auth-hero__title">Tus modelos 3D, listos para ver y compartir.</h1>
          <p className="auth-hero__copy">
            Sube archivos GLB, protégelos por usuario y revísalos en un visor suave con
            rotación, zoom y paneo.
          </p>
          <div className="auth-hero__stats" aria-label="Funciones principales">
            <span>Supabase Auth</span>
            <span>Storage privado</span>
            <span>Three.js</span>
          </div>
        </div>
      </section>

      <section className="auth-card" aria-label="Autenticación">
        <div className="auth-card__head">
          <p className="auth-card__kicker">Bienvenido</p>
          <h2>{isSignUp ? "Crear cuenta" : "Iniciar sesión"}</h2>
          <p>
            {isSignUp
              ? "Regístrate con email o continúa con Google."
              : "Entra para acceder a tu biblioteca de modelos."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Modo de autenticación">
          <button
            type="button"
            className={mode === "sign-in" ? "is-active" : ""}
            onClick={() => setMode("sign-in")}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={mode === "sign-up" ? "is-active" : ""}
            onClick={() => setMode("sign-up")}
          >
            Crear cuenta
          </button>
        </div>

        <button
          type="button"
          className="auth-google"
          disabled={busy}
          onClick={handleGoogleLogin}
        >
          <span aria-hidden="true">G</span>
          Continuar con Google
        </button>

        <div className="auth-divider">
          <span>o usa tu correo</span>
        </div>

        <form className="auth-form" onSubmit={handleEmailAuth}>
          <label>
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="tu@email.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={6}
              required
            />
          </label>

          {error && <p className="auth-message auth-message--error">{error}</p>}
          {notice && <p className="auth-message auth-message--notice">{notice}</p>}

          <button type="submit" className="auth-submit" disabled={busy}>
            {busy ? "Procesando..." : isSignUp ? "Crear cuenta" : "Entrar"}
          </button>
        </form>
      </section>
    </main>
  );
}
