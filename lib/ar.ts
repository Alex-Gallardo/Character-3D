import type { ModelViewerElement } from "@google/model-viewer";
import { Upload } from "tus-js-client";

import { BUCKET, supabase, supabaseUrl } from "@/lib/supabase";

const USDZ_CONTENT_TYPE = "model/vnd.usdz+zip";
const SIGNED_URL_TTL_SECONDS = 60 * 60;
const STORAGE_TIMEOUT_MS = 15_000;
const DEFAULT_CONVERSION_TIMEOUT_MS = 90_000;
const MESHOPT_DECODER_BOOTSTRAP_PATH = "/meshopt-decoder.js";
const TUS_CHUNK_SIZE = 6 * 1024 * 1024;
const MIN_UPLOAD_TIMEOUT_MS = 2 * 60_000;
const MAX_UPLOAD_TIMEOUT_MS = 15 * 60_000;

export type ARPlatform = "ios" | "android" | "other";
export type ARPreparationStage =
  | "checking"
  | "converting"
  | "uploading"
  | "signing";

type USDZCapableViewer = ModelViewerElement & {
  prepareUSDZ: () => Promise<string>;
};

type PreparationOptions = {
  viewer: ModelViewerElement;
  userId: string;
  modelId: string;
  conversionTimeoutMs?: number;
  preferLocalResult?: boolean;
  onStage?: (stage: ARPreparationStage) => void;
};

function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs: number,
  message: string
) {
  return new Promise<T>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error(message)), timeoutMs);

    Promise.resolve(promise).then(
      (value) => {
        window.clearTimeout(timeout);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timeout);
        reject(error);
      }
    );
  });
}

export function getARPlatform(): ARPlatform {
  if (typeof navigator === "undefined") return "other";

  const userAgent = navigator.userAgent;
  const isIPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

  if (/iPad|iPhone|iPod/i.test(userAgent) || isIPadOS) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

export async function ensureModelViewerReady() {
  const modelViewerGlobal = globalThis as typeof globalThis & {
    ModelViewerElement?: { meshoptDecoderLocation?: string };
  };

  modelViewerGlobal.ModelViewerElement ??= {};
  modelViewerGlobal.ModelViewerElement.meshoptDecoderLocation = new URL(
    MESHOPT_DECODER_BOOTSTRAP_PATH,
    window.location.href
  ).href;

  await withTimeout(
    import("@google/model-viewer"),
    STORAGE_TIMEOUT_MS,
    "El componente de realidad aumentada tardó demasiado en cargar."
  );
  await withTimeout(
    customElements.whenDefined("model-viewer"),
    STORAGE_TIMEOUT_MS,
    "El visor de realidad aumentada no pudo inicializarse."
  );
}

function getUSDZLocation(userId: string, modelId: string) {
  const fileName = `${modelId}.usdz`;
  const folder = `${userId}/ar`;
  return {
    fileName,
    folder,
    path: `${folder}/${fileName}`,
  };
}

async function createSignedUSDZUrl(path: string) {
  const request = supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  const { data, error } = await withTimeout(
    request,
    STORAGE_TIMEOUT_MS,
    "Supabase tardó demasiado en firmar el archivo USDZ."
  );

  if (error) throw error;
  return data.signedUrl;
}

export async function getCachedUSDZUrl({
  userId,
  modelId,
  onStage,
}: Omit<
  PreparationOptions,
  "viewer" | "conversionTimeoutMs" | "preferLocalResult"
>) {
  onStage?.("checking");
  const { fileName, folder, path } = getUSDZLocation(userId, modelId);
  const request = supabase.storage.from(BUCKET).list(folder, {
    limit: 1,
    search: fileName,
  });
  const { data: existingFiles, error } = await withTimeout(
    request,
    STORAGE_TIMEOUT_MS,
    "Supabase tardó demasiado en buscar la versión USDZ."
  );

  if (error) throw error;
  if (!existingFiles?.some((file) => file.name === fileName)) return null;

  onStage?.("signing");
  return createSignedUSDZUrl(path);
}

async function prepareUSDZObjectUrl(
  viewer: ModelViewerElement,
  conversionTimeoutMs: number
) {
  const objectUrl = await withTimeout(
    (viewer as USDZCapableViewer).prepareUSDZ(),
    conversionTimeoutMs,
    "La conversión USDZ excedió el tiempo permitido."
  );

  if (!objectUrl) {
    throw new Error("No se pudo convertir el modelo GLB a USDZ.");
  }

  return objectUrl;
}

async function createUSDZBlob(
  viewer: ModelViewerElement,
  conversionTimeoutMs: number
) {
  const objectUrl = await prepareUSDZObjectUrl(viewer, conversionTimeoutMs);

  try {
    const response = await fetch(objectUrl);
    if (!response.ok) throw new Error("No se pudo leer el archivo USDZ generado.");

    const generatedBlob = await response.blob();
    if (!generatedBlob.size) throw new Error("El archivo USDZ generado está vacío.");

    return new Blob([generatedBlob], { type: USDZ_CONTENT_TYPE });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadUSDZ({
  blob,
  userId,
  modelId,
}: {
  blob: Blob;
  userId: string;
  modelId: string;
}) {
  const { path } = getUSDZLocation(userId, modelId);
  const { data, error } = await withTimeout(
    supabase.auth.getSession(),
    STORAGE_TIMEOUT_MS,
    "Supabase tardó demasiado en validar la sesión."
  );

  if (error) throw error;
  if (!data.session) {
    throw new Error("La sesión expiró antes de guardar la versión USDZ.");
  }

  const projectUrl = new URL(supabaseUrl);
  const endpoint = projectUrl.hostname.endsWith(".supabase.co")
    ? `${projectUrl.protocol}//${projectUrl.hostname.replace(
        ".supabase.co",
        ".storage.supabase.co"
      )}/storage/v1/upload/resumable`
    : new URL("/storage/v1/upload/resumable", projectUrl).href;
  const uploadTimeoutMs = Math.min(
    MAX_UPLOAD_TIMEOUT_MS,
    Math.max(
      MIN_UPLOAD_TIMEOUT_MS,
      Math.ceil(blob.size / TUS_CHUNK_SIZE) * 60_000
    )
  );

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      callback();
    };
    const upload = new Upload(blob, {
      endpoint,
      retryDelays: [0, 3_000, 5_000, 10_000, 20_000],
      headers: {
        authorization: `Bearer ${data.session.access_token}`,
        "x-upsert": "true",
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: TUS_CHUNK_SIZE,
      metadata: {
        bucketName: BUCKET,
        objectName: path,
        contentType: USDZ_CONTENT_TYPE,
        cacheControl: "3600",
      },
      onError: (uploadError) =>
        finish(() =>
          reject(
            new Error(
              `${uploadError.message} (USDZ: ${(blob.size / 1024 / 1024).toFixed(1)} MB)`
            )
          )
        ),
      onSuccess: () => finish(resolve),
    });

    const timeoutId = window.setTimeout(() => {
      void upload.abort();
      finish(() =>
        reject(
          new Error(
            "La subida reanudable del USDZ excedió el tiempo permitido."
          )
        )
      );
    }, uploadTimeoutMs);

    void upload
      .findPreviousUploads()
      .then((previousUploads) => {
        if (previousUploads.length > 0) {
          upload.resumeFromPreviousUpload(previousUploads[0]);
        }
        upload.start();
      })
      .catch((uploadError: unknown) =>
        finish(() =>
          reject(
            uploadError instanceof Error
              ? uploadError
              : new Error("No se pudo iniciar la subida reanudable del USDZ.")
          )
        )
      );
  });

  return path;
}

export async function getOrCreateUSDZ({
  viewer,
  userId,
  modelId,
  conversionTimeoutMs = DEFAULT_CONVERSION_TIMEOUT_MS,
  preferLocalResult = false,
  onStage,
}: PreparationOptions) {
  const cachedUrl = await getCachedUSDZUrl({ userId, modelId, onStage });
  if (cachedUrl) return cachedUrl;

  onStage?.("converting");
  if (preferLocalResult) {
    return prepareUSDZObjectUrl(viewer, conversionTimeoutMs);
  }

  const blob = await createUSDZBlob(viewer, conversionTimeoutMs);

  onStage?.("uploading");
  const path = await uploadUSDZ({ blob, userId, modelId });

  onStage?.("signing");
  return createSignedUSDZUrl(path);
}

export async function prepareUploadedModelForAR({
  file,
  userId,
  modelId,
  onStage,
}: {
  file: File;
  userId: string;
  modelId: string;
  onStage?: (stage: ARPreparationStage) => void;
}) {
  await ensureModelViewerReady();

  const sourceUrl = URL.createObjectURL(file);
  const viewer = document.createElement("model-viewer") as ModelViewerElement;
  viewer.src = sourceUrl;
  viewer.loading = "eager";
  viewer.setAttribute("ar-usdz-max-texture-size", "1024");
  viewer.setAttribute("aria-hidden", "true");
  viewer.tabIndex = -1;
  viewer.style.cssText =
    "position:fixed;left:-10000px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
  document.body.appendChild(viewer);

  try {
    return await getOrCreateUSDZ({
      viewer,
      userId,
      modelId,
      conversionTimeoutMs: DEFAULT_CONVERSION_TIMEOUT_MS,
      onStage,
    });
  } finally {
    viewer.remove();
    URL.revokeObjectURL(sourceUrl);
  }
}

export function buildSceneViewerIntent({
  modelUrl,
  title,
  fallbackUrl,
}: {
  modelUrl: string;
  title: string;
  fallbackUrl: string;
}) {
  const params = new URLSearchParams({
    file: modelUrl,
    mode: "ar_preferred",
    title,
  });

  return `intent://arvr.google.com/scene-viewer/1.2?${params.toString()}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end;`;
}
