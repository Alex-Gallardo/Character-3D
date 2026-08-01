"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import AnalyticsTracker from "@/components/AnalyticsTracker";

const ModelViewer = dynamic(() => import("@/components/ModelViewer"), {
  ssr: false,
  loading: () => <div className="studio-viewer__loading">Preparando el visor 3D...</div>,
});

export default function PublicModelViewer({ url, itemId }: { url: string; itemId: string }) {
  const [opened, setOpened] = useState(false);

  if (!opened) {
    return (
      <button className="studio-viewer__launch" type="button" onClick={() => setOpened(true)}>
        <span>Vista 3D interactiva</span>
        <strong>Abrir visor</strong>
        <small>Rota, acerca y explora el modelo desde cualquier angulo.</small>
      </button>
    );
  }

  return (
    <div className="studio-viewer__canvas">
      <AnalyticsTracker event="viewer_open" itemId={itemId} />
      <ModelViewer url={url} />
      <p>Arrastra para rotar · pellizca o usa la rueda para acercar</p>
    </div>
  );
}
