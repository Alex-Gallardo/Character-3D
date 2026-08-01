"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import AuthView from "@/components/AuthView";
import UploadModel from "@/components/UploadModel";
import { useSession } from "@/hooks/useSession";
import {
  formatModelDate,
  formatModelSize,
  getModels,
  getModelTitle,
  type ModelRow,
} from "@/lib/models";

export default function Page() {
  const { session, loading: authLoading } = useSession();
  const [models, setModels] = useState<ModelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    let active = true;

    void getModels(userId)
      .then((result) => {
        if (active) setModels(result);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los modelos."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, userId]);

  function refreshModels() {
    setLoading(true);
    setLoadError(null);
    setRefreshKey((current) => current + 1);
  }

  if (authLoading) {
    return (
      <main className="app-loading">
        <span className="app-loading__spinner" />
        <p>Preparando tu biblioteca...</p>
      </main>
    );
  }

  if (!session) {
    return <AuthView />;
  }

  return (
    <main className="library-page">
      <AppHeader user={session.user} />

      <div className="library-content">
        <section className="library-intro">
          <div>
            <p className="library-intro__eyebrow">Tu espacio 3D</p>
            <h1>Biblioteca de modelos</h1>
            <p>
              Todos tus archivos GLB, organizados y listos para explorar.
            </p>
          </div>
          <span className="library-intro__count">
            {models.length} {models.length === 1 ? "modelo" : "modelos"}
          </span>
        </section>

        <section className="library-upload" aria-label="Subir modelo">
          <div className="library-upload__copy">
            <span className="library-upload__icon" aria-hidden="true">+</span>
            <div>
              <h2>Agrega un nuevo modelo</h2>
              <p>Arrastra un archivo GLB o selecciónalo desde tu dispositivo.</p>
            </div>
          </div>
          <UploadModel
            userId={session.user.id}
            onUploaded={refreshModels}
          />
        </section>

        <section className="models-section" aria-labelledby="models-heading">
          <div className="models-section__head">
            <h2 id="models-heading">Modelos recientes</h2>
            {!loading && models.length > 0 && (
              <span>Ordenados por fecha de subida</span>
            )}
          </div>

          {loading && (
            <div className="models-grid" aria-label="Cargando modelos">
              {[0, 1, 2].map((item) => (
                <div className="model-card model-card--loading" key={item}>
                  <div className="model-card__visual" />
                  <div className="model-card__skeleton" />
                </div>
              ))}
            </div>
          )}

          {loadError && (
            <div className="library-state library-state--error">
              <h3>No pudimos abrir tu biblioteca</h3>
              <p>{loadError}</p>
              <button type="button" onClick={refreshModels}>
                Intentar de nuevo
              </button>
            </div>
          )}

          {!loading && !loadError && models.length === 0 && (
            <div className="library-state">
              <span className="library-state__mark">GLB</span>
              <h3>Tu biblioteca está lista</h3>
              <p>Sube tu primer modelo para verlo aparecer aquí.</p>
            </div>
          )}

          {!loading && !loadError && models.length > 0 && (
            <div className="models-grid">
              {models.map((model, index) => (
                <Link
                  className="model-card"
                  href={`/models/${model.id}`}
                  key={model.id}
                  aria-label={`Abrir ${getModelTitle(model.name)}`}
                >
                  <div className="model-card__visual">
                    <span className="model-card__index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="model-card__format">GLB</span>
                    <span className="model-card__shape" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className="model-card__body">
                    <div className="model-card__title-row">
                      <h3>{getModelTitle(model.name)}</h3>
                      <span className="model-card__open" aria-hidden="true">
                        &gt;
                      </span>
                    </div>
                    <div className="model-card__meta">
                      <span>{formatModelSize(model.size_bytes)}</span>
                      <span>{formatModelDate(model.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
