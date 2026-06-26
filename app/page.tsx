"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, BUCKET } from "@/lib/supabase";
import AuthView from "@/components/AuthView";
import UploadModel from "@/components/UploadModel";
import "./glb-viewer.css";

const ModelViewer = dynamic(() => import("@/components/ModelViewer"), {
  ssr: false,
  loading: () => <div className="viewer__placeholder">Cargando visor...</div>,
});

type ModelRow = {
  id: string;
  name: string;
  path: string;
  url: string;
  size_bytes: number | null;
  created_at: string;
};

async function fetchModels(userId: string) {
  return supabase
    .from("models")
    .select("id, name, path, url, size_bytes, created_at")
    .eq("owner", userId)
    .order("created_at", { ascending: false });
}

async function withSignedUrls(models: ModelRow[]) {
  return Promise.all(
    models.map(async (model) => {
      const { data } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(model.path, 60 * 60);

      return {
        ...model,
        url: data?.signedUrl ?? model.url,
      };
    })
  );
}

function formatSize(bytes: number | null) {
  if (!bytes) return "-";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
}

function getDisplayName(user: User) {
  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email ||
    "Usuario"
  );
}

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [models, setModels] = useState<ModelRow[]>([]);
  const [selected, setSelected] = useState<ModelRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadModels = useCallback(async (userId: string) => {
    setLoading(true);
    setLoadError(null);

    const { data, error } = await fetchModels(userId);

    if (error) {
      setLoadError(error.message);
      setLoading(false);
      return;
    }

    const rows = await withSignedUrls((data ?? []) as ModelRow[]);
    setModels(rows);
    setSelected((prev) => {
      if (!prev) return rows[0] ?? null;
      return rows.find((model) => model.id === prev.id) ?? rows[0] ?? null;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const { data } = await supabase.auth.getSession();

      if (!active) return;

      setSession(data.session);
      setAuthLoading(false);

      if (data.session?.user.id) {
        void loadModels(data.session.user.id);
      }
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);

      if (nextSession?.user.id) {
        void loadModels(nextSession.user.id);
      } else {
        setModels([]);
        setSelected(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadModels]);

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  if (authLoading) {
    return (
      <main className="auth-shell">
        <div className="viewer__placeholder">Preparando tu espacio...</div>
      </main>
    );
  }

  if (!session) {
    return <AuthView />;
  }

  const userName = getDisplayName(session.user);

  return (
    <main className="layout">
      <aside className="panel">
        <header className="panel__head">
          <div>
            <p className="panel__eyebrow">Biblioteca privada</p>
            <h1 className="panel__title">Modelos GLB</h1>
            <p className="panel__sub">Sube, elige y rota tus archivos 3D</p>
          </div>
          <button className="panel__logout" type="button" onClick={handleLogout}>
            Salir
          </button>
        </header>

        <div className="user-card">
          <span className="user-card__avatar">{userName.charAt(0).toUpperCase()}</span>
          <div>
            <p>{userName}</p>
            <span>{session.user.email}</span>
          </div>
        </div>

        <UploadModel userId={session.user.id} onUploaded={() => loadModels(session.user.id)} />

        <nav className="list" aria-label="Modelos subidos">
          {loading && <p className="list__empty">Cargando...</p>}
          {loadError && <p className="list__error">No se pudo cargar: {loadError}</p>}
          {!loading && !loadError && models.length === 0 && (
            <p className="list__empty">Todavía no hay modelos. Sube el primero.</p>
          )}
          {models.map((model) => (
            <button
              key={model.id}
              className={`list__item ${selected?.id === model.id ? "is-active" : ""}`}
              onClick={() => setSelected(model)}
            >
              <span className="list__name">{model.name}</span>
              <span className="list__size">{formatSize(model.size_bytes)}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="viewer">
        {selected ? (
          <ModelViewer key={`${selected.id}-${selected.url}`} url={selected.url} />
        ) : (
          <div className="viewer__placeholder">
            Elige un modelo de la izquierda para verlo aquí.
          </div>
        )}
      </section>
    </main>
  );
}
