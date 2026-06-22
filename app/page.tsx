// app/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import UploadModel from "@/components/UploadModel";
import "./glb-viewer.css";

// El visor se importa dinámico y SIN SSR. Three.js necesita `window`, que no
// existe en el servidor: si lo renderizás en el server, Next revienta.
const ModelViewer = dynamic(() => import("@/components/ModelViewer"), {
  ssr: false,
  loading: () => <div className="viewer__placeholder">Cargando visor…</div>,
});

type ModelRow = {
  id: string;
  name: string;
  url: string;
  size_bytes: number | null;
  created_at: string;
};

function formatSize(bytes: number | null) {
  if (!bytes) return "—";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
}

export default function Page() {
  const [models, setModels] = useState<ModelRow[]>([]);
  const [selected, setSelected] = useState<ModelRow | null>(null);
  const [loading, setLoading] = useState(true);

  // Trae la lista de modelos desde Postgres.
  const loadModels = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("models")
      .select("id, name, url, size_bytes, created_at")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setModels(data);
      // Si no hay nada seleccionado, mostrá el más reciente.
      setSelected((prev) => prev ?? data[0] ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  return (
    <main className="layout">
      <aside className="panel">
        <header className="panel__head">
          <h1 className="panel__title">Modelos GLB</h1>
          <p className="panel__sub">Subí, elegí y rotá</p>
        </header>

        <UploadModel onUploaded={loadModels} />

        <nav className="list">
          {loading && <p className="list__empty">Cargando…</p>}
          {!loading && models.length === 0 && (
            <p className="list__empty">Todavía no hay modelos. Subí el primero.</p>
          )}
          {models.map((m) => (
            <button
              key={m.id}
              className={`list__item ${selected?.id === m.id ? "is-active" : ""}`}
              onClick={() => setSelected(m)}
            >
              <span className="list__name">{m.name}</span>
              <span className="list__size">{formatSize(m.size_bytes)}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="viewer">
        {selected ? (
          // key fuerza a remontar el canvas al cambiar de modelo: evita fugas
          // de memoria y estados de cámara mezclados entre modelos.
          <ModelViewer key={selected.id} url={selected.url} />
        ) : (
          <div className="viewer__placeholder">
            Elegí un modelo de la izquierda para verlo acá.
          </div>
        )}
      </section>
    </main>
  );
}
