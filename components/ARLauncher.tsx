"use client";

import type { ModelViewerElement } from "@google/model-viewer";
import { useEffect, useRef, useState } from "react";
import {
  buildSceneViewerIntent,
  ensureModelViewerReady,
  getARPlatform,
  getCachedUSDZUrl,
  getOrCreateUSDZ,
  type ARPlatform,
  type ARPreparationStage,
} from "@/lib/ar";

type ARState =
  | "checking"
  | "preparing"
  | "prepared"
  | "mobile"
  | "available"
  | "launching"
  | "unavailable"
  | "error";

type ARStatusEvent = Event & {
  detail?: {
    status?: string;
  };
};

const preparationLabels: Record<ARPreparationStage, string> = {
  checking: "Buscando una versión AR preparada...",
  converting: "Convirtiendo el modelo a USDZ...",
  uploading: "Guardando la versión AR...",
  signing: "Finalizando el acceso seguro...",
};

export default function ARLauncher({
  url,
  title,
  modelId,
  userId,
}: {
  url: string;
  title: string;
  modelId: string;
  userId: string;
}) {
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const quickLookLinkRef = useRef<HTMLAnchorElement | null>(null);
  const [platform, setPlatform] = useState<ARPlatform>("other");
  const [state, setState] = useState<ARState>("checking");
  const [iosSrc, setIosSrc] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [preparationStage, setPreparationStage] =
    useState<ARPreparationStage>("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (iosSrc?.startsWith("blob:")) URL.revokeObjectURL(iosSrc);
    };
  }, [iosSrc]);

  useEffect(() => {
    let active = true;
    let availabilityTimer: ReturnType<typeof setTimeout> | undefined;
    const viewer = viewerRef.current;

    if (!viewer) return;
    setErrorMessage(null);

    const handleARStatus = (event: Event) => {
      const status = (event as ARStatusEvent).detail?.status;

      if (status === "failed" && active) {
        setState("error");
      }
    };

    viewer.addEventListener("ar-status", handleARStatus);

    void ensureModelViewerReady()
      .then(async () => {
        const platform = getARPlatform();
        setPlatform(platform);

        if (platform === "ios") {
          setState("preparing");
          viewer.setAttribute("ar-usdz-max-texture-size", "1024");
          const signedUSDZUrl = await getOrCreateUSDZ({
            viewer,
            userId,
            modelId,
            conversionTimeoutMs: 120_000,
            preferLocalResult: true,
            onStage: setPreparationStage,
          });

          if (!active) return;

          viewer.iosSrc = signedUSDZUrl;
          setIosSrc(signedUSDZUrl);
          setState("available");
          return;
        }

        if (platform === "android") {
          setState("available");
          return;
        }

        let attempts = 0;

        const checkAvailability = () => {
          if (!active) return;

          if (viewer.canActivateAR) {
            setState("available");
            return;
          }

          attempts += 1;

          if (attempts >= 10) {
            setState("preparing");
            void getCachedUSDZUrl({
              userId,
              modelId,
              onStage: setPreparationStage,
            })
              .then((signedUSDZUrl) => {
                if (!active) return;

                if (!signedUSDZUrl) {
                  setState("mobile");
                  return;
                }

                viewer.iosSrc = signedUSDZUrl;
                setIosSrc(signedUSDZUrl);
                setState("prepared");
              })
              .catch((error: unknown) => {
                if (!active) return;
                setErrorMessage(
                  error instanceof Error
                    ? error.message
                    : "No se pudo preparar el modelo para AR."
                );
                setState("error");
              });
            return;
          }

          availabilityTimer = setTimeout(checkAvailability, 150);
        };

        checkAvailability();
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "No se pudo preparar el modelo para AR."
        );
        setState("error");
      });

    return () => {
      active = false;
      clearTimeout(availabilityTimer);
      viewer.removeEventListener("ar-status", handleARStatus);
    };
  }, [modelId, retryToken, url, userId]);

  function launchAR() {
    const viewer = viewerRef.current;

    if (!viewer || (state !== "available" && state !== "error")) return;

    if (
      state === "error" &&
      platform !== "android" &&
      !viewer.canActivateAR
    ) {
      setState("checking");
      setRetryToken((current) => current + 1);
      return;
    }

    setState("launching");

    if (platform === "ios" && iosSrc) {
      quickLookLinkRef.current?.click();
      setState("available");
      return;
    }

    if (platform === "android" && !viewer.canActivateAR) {
      window.location.href = buildSceneViewerIntent({
        modelUrl: url,
        title,
        fallbackUrl: window.location.href,
      });
      setState("available");
      return;
    }

    void viewer
      .activateAR()
      .then(() => setState("available"))
      .catch(() => setState("error"));
  }

  const isDisabled =
    state === "checking" ||
    state === "preparing" ||
    state === "prepared" ||
    state === "mobile" ||
    state === "launching" ||
    state === "unavailable";
  const buttonLabel =
    state === "checking"
      ? "Comprobando AR..."
      : state === "preparing"
        ? "Preparando versión AR..."
        : state === "prepared"
          ? "AR listo para abrir en móvil"
          : state === "mobile"
            ? "Abre esta pieza desde tu móvil"
          : state === "launching"
            ? "Abriendo cámara..."
            : state === "unavailable"
              ? "AR no disponible"
              : state === "error"
                ? "Reintentar realidad aumentada"
                : "Ver en tu espacio";

  return (
    <section className="ar-launcher" aria-labelledby="ar-launcher-title">
      <model-viewer
        ref={viewerRef}
        className="ar-launcher__host"
        src={url}
        alt={`Vista en realidad aumentada de ${title}`}
        aria-hidden="true"
        tabIndex={-1}
        ar
        ar-modes="webxr scene-viewer quick-look"
        ar-placement="floor"
        ar-scale="auto"
        ar-usdz-max-texture-size="1024"
        ios-src={iosSrc ?? undefined}
        loading="eager"
        xr-environment
      />

      <a
        ref={quickLookLinkRef}
        className="ar-launcher__native-link"
        rel="ar"
        href={iosSrc ?? undefined}
        aria-hidden="true"
        tabIndex={-1}
      >
        {/* Quick Look requires an image as the direct child of the AR link. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
          alt=""
        />
      </a>

      <div className="ar-launcher__copy">
        <span className="ar-launcher__mark" aria-hidden="true">
          AR
        </span>
        <div>
          <p className="ar-launcher__eyebrow">Realidad aumentada</p>
          <h2 id="ar-launcher-title">Proyecta el modelo en tu espacio</h2>
          <p>
            Apunta la cámara hacia el suelo, mueve el dispositivo para detectar
            una superficie plana y toca para colocar la pieza.
          </p>
        </div>
      </div>

      <div className="ar-launcher__action">
        <button
          type="button"
          className="ar-launcher__button"
          onClick={launchAR}
          disabled={isDisabled}
          aria-busy={
            state === "checking" ||
            state === "preparing" ||
            state === "launching"
          }
        >
          <span>{buttonLabel}</span>
          {state === "available" && <span aria-hidden="true">&rarr;</span>}
        </button>
        {state === "preparing" && (
          <p className="ar-launcher__status" role="status">
            {preparationLabels[preparationStage]} Esta preparación tiene un
            tiempo máximo y solo ocurre una vez por modelo.
          </p>
        )}
        {state === "prepared" && (
          <p className="ar-launcher__status" role="status">
            El archivo USDZ quedó guardado. Abre esta ficha desde tu iPhone o
            iPad para iniciar Quick Look inmediatamente.
          </p>
        )}
        {state === "mobile" && (
          <p className="ar-launcher__status" role="status">
            Este modelo se preparará directamente en el iPhone o iPad y se
            abrirá con Quick Look, sin depender del límite de almacenamiento.
          </p>
        )}
        {state === "unavailable" && (
          <p className="ar-launcher__status" role="status">
            Este navegador no ofrece AR de superficie. Prueba desde un iPhone,
            iPad o dispositivo Android compatible.
          </p>
        )}
        {state === "error" && (
          <p
            className="ar-launcher__status ar-launcher__status--error"
            role="alert"
          >
            {errorMessage ??
              "No se pudo preparar o abrir el modelo AR. Vuelve a intentarlo."}
          </p>
        )}
      </div>
    </section>
  );
}
