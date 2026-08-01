"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import AuthView from "@/components/AuthView";
import WebARViewer from "@/components/WebARViewer";
import { useSession } from "@/hooks/useSession";
import { getModel, getModelTitle, type ModelRow } from "@/lib/models";

type ModelRequest = {
  id: string;
  model: ModelRow | null;
  error: string | null;
};

export default function ModelARPage() {
  const { id } = useParams<{ id: string }>();
  const { session, loading: authLoading } = useSession();
  const [request, setRequest] = useState<ModelRequest>({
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
            : "Este modelo no existe o no tienes acceso a el.",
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
        <p>Abriendo realidad aumentada...</p>
      </main>
    );
  }

  if (!session) return <AuthView />;

  if (loading) {
    return (
      <main className="app-loading">
        <span className="app-loading__spinner" />
        <p>Preparando el modelo...</p>
      </main>
    );
  }

  if (!model || error) {
    return (
      <main className="detail-state detail-state--error">
        <span>AR</span>
        <h1>Modelo no disponible</h1>
        <p>{error}</p>
        <a href={`/models/${id}`}>Volver al modelo</a>
      </main>
    );
  }

  return (
    <WebARViewer
      modelUrl={model.url}
      title={getModelTitle(model.name)}
      backHref={`/models/${model.id}`}
    />
  );
}
