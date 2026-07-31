"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ARLauncher from "@/components/ARLauncher";
import AuthView from "@/components/AuthView";
import { useSession } from "@/hooks/useSession";
import {
  formatModelDate,
  formatModelSize,
  getModel,
  getModelTitle,
  type ModelRow,
} from "@/lib/models";

const ModelViewer = dynamic(() => import("@/components/ModelViewer"), {
  ssr: false,
  loading: () => (
    <div className="detail-viewer__loading">
      <span className="app-loading__spinner" />
      <p>Cargando modelo...</p>
    </div>
  ),
});

export default function ModelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { session, loading: authLoading } = useSession();
  const [request, setRequest] = useState<{
    id: string;
    model: ModelRow | null;
    error: string | null;
  }>({
    id: "",
    model: null,
    error: null,
  });
  const userId = session?.user.id;
  const loading = request.id !== id;
  const model = request.id === id ? request.model : null;
  const error = request.id === id ? request.error : null;

  useEffect(() => {
    if (!userId || !id) return;

    let active = true;

    void getModel(id, userId)
      .then((result) => {
        if (!active) return;
        setRequest({
          id,
          model: result,
          error: result
            ? null
            : "Este modelo no existe o no tienes acceso a él.",
        });
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setRequest({
          id,
          model: null,
          error:
            loadError instanceof Error
              ? loadError.message
              : "No se pudo cargar el modelo.",
        });
      });

    return () => {
      active = false;
    };
  }, [id, userId]);

  if (authLoading) {
    return (
      <main className="app-loading">
        <span className="app-loading__spinner" />
        <p>Abriendo modelo...</p>
      </main>
    );
  }

  if (!session) {
    return <AuthView />;
  }

  return (
    <main className="detail-page">
      <AppHeader
        user={session.user}
        backHref="/"
        backLabel="Biblioteca"
      />

      {loading && (
        <div className="detail-state">
          <span className="app-loading__spinner" />
          <p>Preparando la escena...</p>
        </div>
      )}

      {!loading && error && (
        <div className="detail-state detail-state--error">
          <span>404</span>
          <h1>Modelo no disponible</h1>
          <p>{error}</p>
          <Link href="/">Volver a la biblioteca</Link>
        </div>
      )}

      {!loading && model && (
        <div className="detail-content">
          <section className="detail-heading">
            <div>
              <p className="detail-heading__eyebrow">Vista del modelo</p>
              <h1>{getModelTitle(model.name)}</h1>
            </div>
            <span className="detail-heading__badge">GLB</span>
          </section>

          <section className="detail-viewer" aria-label={`Visor de ${model.name}`}>
            <ModelViewer key={model.url} url={model.url} />
            <div className="detail-viewer__hint">
              <span>Arrastra para rotar</span>
              <span>Pellizca para acercar</span>
            </div>
          </section>

          <ARLauncher
            key={`ar-${model.url}`}
            url={model.url}
            title={getModelTitle(model.name)}
            modelId={model.id}
            userId={session.user.id}
          />

          <section className="detail-info" aria-label="Información del modelo">
            <div>
              <span>Archivo</span>
              <strong>{model.name}</strong>
            </div>
            <div>
              <span>Tamaño</span>
              <strong>{formatModelSize(model.size_bytes)}</strong>
            </div>
            <div>
              <span>Subido</span>
              <strong>{formatModelDate(model.created_at)}</strong>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
