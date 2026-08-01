"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type Phase =
  | "loading-engine"
  | "ready"
  | "requesting"
  | "starting"
  | "active"
  | "error";

type TrackingState = "initializing" | "limited" | "normal";
type ModelState = "idle" | "loading" | "ready" | "error";

type XR8PipelineModule = {
  name: string;
  onStart?: (context: { canvas: HTMLCanvasElement }) => void;
  onUpdate?: (context: {
    processCpuResult?: {
      reality?: {
        trackingStatus?: string;
        trackingReason?: string;
      };
    };
  }) => void;
  onCameraStatusChange?: (context: { status?: string }) => void;
  onException?: (error: unknown) => void;
  onDetach?: () => void;
};

type XR8Api = {
  GlTextureRenderer: { pipelineModule: () => XR8PipelineModule };
  Threejs: {
    pipelineModule: () => XR8PipelineModule;
    xrScene: () => {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
    };
  };
  XrConfig: {
    camera: () => { BACK: string };
    device: () => { MOBILE: string };
  };
  XrController: {
    configure: (options: {
      disableWorldTracking: boolean;
      enableLighting: boolean;
      scale: "responsive" | "absolute";
    }) => void;
    pipelineModule: () => XR8PipelineModule;
    updateCameraProjectionMatrix: (options: {
      origin: THREE.Vector3;
      facing: THREE.Quaternion;
    }) => void;
  };
  addCameraPipelineModules: (modules: XR8PipelineModule[]) => void;
  removeCameraPipelineModules?: (modules: string[]) => void;
  run: (options: {
    canvas: HTMLCanvasElement;
    allowedDevices: string;
    cameraConfig: { direction: string };
    glContextConfig: WebGLContextAttributes;
  }) => void;
  stop?: () => void;
};

type XRWindow = Window &
  typeof globalThis & {
    XR8?: XR8Api;
    THREE?: typeof THREE;
  };

type SceneController = {
  module: XR8PipelineModule;
  place: () => boolean;
  rotate: (radians: number) => void;
  resize: (factor: number) => void;
  reset: () => void;
  dispose: () => void;
};

const ENGINE_SCRIPT = "/vendor/8thwall/xr.js";
const PIPELINE_NAMES = ["gltexturerenderer", "threejsrenderer", "reality", "glb-viewer-ar"];
let enginePromise: Promise<XR8Api> | null = null;

function loadEngine() {
  const xrWindow = window as XRWindow;

  if (xrWindow.XR8) return Promise.resolve(xrWindow.XR8);
  if (enginePromise) return enginePromise;

  xrWindow.THREE = THREE;

  enginePromise = new Promise<XR8Api>((resolve, reject) => {
    let settled = false;
    const finish = () => {
      if (settled || !xrWindow.XR8) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(xrWindow.XR8);
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      reject(new Error("No se pudo cargar el motor de realidad aumentada."));
    };
    const timeoutId = window.setTimeout(fail, 25_000);

    window.addEventListener("xrloaded", finish, { once: true });

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${ENGINE_SCRIPT}"]`
    );

    if (existing) {
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener("error", fail, { once: true });
      finish();
      return;
    }

    const script = document.createElement("script");
    script.src = ENGINE_SCRIPT;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-preload-chunks", "slam");
    script.addEventListener("load", finish, { once: true });
    script.addEventListener("error", fail, { once: true });
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    enginePromise = null;
    throw error;
  });

  return enginePromise;
}

function getPreflightError() {
  if (!window.isSecureContext) {
    return "La camara requiere HTTPS. Abre la aplicacion desde una direccion segura.";
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return "Este navegador no permite acceder a la camara desde la web.";
  }

  if (!("WebAssembly" in window)) {
    return "Este navegador no incluye WebAssembly, necesario para detectar superficies.";
  }

  if (!("DeviceOrientationEvent" in window)) {
    return "Este navegador no permite usar el movimiento del dispositivo.";
  }

  const testCanvas = document.createElement("canvas");
  const webgl = testCanvas.getContext("webgl2") ?? testCanvas.getContext("webgl");
  if (!webgl) {
    return "Este navegador no tiene WebGL disponible para mostrar realidad aumentada.";
  }
  webgl.getExtension("WEBGL_lose_context")?.loseContext();

  return null;
}

function sizeCameraCanvas(canvas: HTMLCanvasElement) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  const rawWidth = Math.max(1, Math.round(window.innerWidth * pixelRatio));
  const rawHeight = Math.max(1, Math.round(window.innerHeight * pixelRatio));
  const scale = Math.min(1, 1280 / Math.max(rawWidth, rawHeight));
  const width = Math.max(1, Math.round(rawWidth * scale));
  const height = Math.max(1, Math.round(rawHeight * scale));

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

async function requestDevicePermissions() {
  const orientationEvent = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<"granted" | "denied">;
  };

  const motionPermission = orientationEvent?.requestPermission
    ? orientationEvent.requestPermission()
    : Promise.resolve<"granted">("granted");

  const cameraPermission = navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });

  const [motionResult, stream] = await Promise.all([
    motionPermission,
    cameraPermission,
  ]);

  stream.getTracks().forEach((track) => track.stop());

  if (motionResult !== "granted") {
    throw new DOMException(
      "Se necesita acceso al movimiento del dispositivo.",
      "NotAllowedError"
    );
  }
}

function readableError(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "No se concedieron los permisos de camara y movimiento. Puedes habilitarlos en la configuracion del navegador y reintentar.";
  }

  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "No se encontro una camara disponible en este dispositivo.";
  }

  if (error instanceof Error) return error.message;
  return "No fue posible iniciar la experiencia de realidad aumentada.";
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    materials.forEach((material) => material?.dispose());
  });
}

function createSceneController({
  xr8,
  modelUrl,
  onStarted,
  onTracking,
  onModelState,
  onPlaced,
  onError,
}: {
  xr8: XR8Api;
  modelUrl: string;
  onStarted: () => void;
  onTracking: (state: TrackingState) => void;
  onModelState: (state: ModelState) => void;
  onPlaced: (placed: boolean) => void;
  onError: (error: unknown) => void;
}): SceneController {
  const raycaster = new THREE.Raycaster();
  const screenCenter = new THREE.Vector2(0, 0);
  const clock = new THREE.Clock();
  let scene: THREE.Scene | null = null;
  let ground: THREE.Mesh | null = null;
  let reticle: THREE.Mesh | null = null;
  let modelRoot: THREE.Group | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  let disposed = false;
  let placed = false;
  let trackingState: TrackingState = "initializing";
  let userScale = 1;

  const setTrackingState = (next: TrackingState) => {
    if (trackingState === next) return;
    trackingState = next;
    onTracking(next);
  };

  const pipelineModule: XR8PipelineModule = {
    name: "glb-viewer-ar",
    onCameraStatusChange: ({ status }) => {
      if (status === "failed") {
        onError(new Error("El navegador no pudo abrir la camara tras conceder permiso."));
      }
    },
    onException: onError,
    onStart: () => {
      const xrScene = xr8.Threejs.xrScene();
      scene = xrScene.scene;

      xrScene.renderer.shadowMap.enabled = true;
      xrScene.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const ambient = new THREE.HemisphereLight(0xffffff, 0x42506a, 2.1);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
      keyLight.position.set(2, 5, 2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      scene.add(keyLight);

      ground = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.22 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      reticle = new THREE.Mesh(
        new THREE.RingGeometry(0.09, 0.12, 48),
        new THREE.MeshBasicMaterial({
          color: 0x7ee7d5,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        })
      );
      reticle.rotation.x = -Math.PI / 2;
      reticle.position.y = 0.006;
      reticle.visible = false;
      scene.add(reticle);

      xrScene.camera.position.set(0, 2, 3);
      xr8.XrController.updateCameraProjectionMatrix({
        origin: xrScene.camera.position,
        facing: xrScene.camera.quaternion,
      });

      onModelState("loading");
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      loader.load(
        modelUrl,
        (gltf) => {
          if (disposed || !scene) {
            disposeObject(gltf.scene);
            return;
          }

          const model = gltf.scene;
          model.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          });

          const initialBounds = new THREE.Box3().setFromObject(model);
          const initialSize = initialBounds.getSize(new THREE.Vector3());
          const largestSide = Math.max(initialSize.x, initialSize.y, initialSize.z);
          const fitScale = largestSide > 0 ? 0.7 / largestSide : 1;
          model.scale.setScalar(fitScale);
          model.updateMatrixWorld(true);

          const fittedBounds = new THREE.Box3().setFromObject(model);
          const center = fittedBounds.getCenter(new THREE.Vector3());
          model.position.set(-center.x, -fittedBounds.min.y, -center.z);

          modelRoot = new THREE.Group();
          modelRoot.add(model);
          modelRoot.visible = false;
          scene.add(modelRoot);

          if (gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
          }

          onModelState("ready");
        },
        undefined,
        (error) => {
          onModelState("error");
          onError(error);
        }
      );

      onStarted();
    },
    onUpdate: ({ processCpuResult }) => {
      if (!ground || !reticle) return;

      const reality = processCpuResult?.reality;
      const nextTrackingState: TrackingState =
        reality?.trackingStatus === "NORMAL"
          ? "normal"
          : reality?.trackingReason === "INITIALIZING"
            ? "initializing"
            : "limited";
      setTrackingState(nextTrackingState);

      const { camera } = xr8.Threejs.xrScene();
      raycaster.setFromCamera(screenCenter, camera);
      const hit = raycaster.intersectObject(ground, false)[0];

      reticle.visible = Boolean(hit) && nextTrackingState === "normal" && !placed;
      if (hit) reticle.position.set(hit.point.x, 0.006, hit.point.z);

      mixer?.update(Math.min(clock.getDelta(), 0.1));
    },
    onDetach: () => setTrackingState("limited"),
  };

  return {
    module: pipelineModule,
    place: () => {
      if (!modelRoot || !reticle?.visible || trackingState !== "normal") {
        return false;
      }

      modelRoot.position.set(reticle.position.x, 0, reticle.position.z);
      modelRoot.visible = true;
      placed = true;
      reticle.visible = false;
      onPlaced(true);
      return true;
    },
    rotate: (radians) => {
      if (modelRoot?.visible) modelRoot.rotation.y += radians;
    },
    resize: (factor) => {
      if (!modelRoot?.visible) return;
      userScale = THREE.MathUtils.clamp(userScale * factor, 0.35, 2.5);
      modelRoot.scale.setScalar(userScale);
    },
    reset: () => {
      if (!modelRoot) return;
      placed = false;
      userScale = 1;
      modelRoot.visible = false;
      modelRoot.rotation.set(0, 0, 0);
      modelRoot.scale.setScalar(1);
      onPlaced(false);
    },
    dispose: () => {
      disposed = true;
      mixer?.stopAllAction();
      if (modelRoot) disposeObject(modelRoot);
      if (ground) disposeObject(ground);
      if (reticle) disposeObject(reticle);
      scene = null;
      ground = null;
      reticle = null;
      modelRoot = null;
      mixer = null;
    },
  };
}

export default function WebARViewer({
  modelUrl,
  title,
  backHref,
}: {
  modelUrl: string;
  title: string;
  backHref: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const xr8Ref = useRef<XR8Api | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const mountedRef = useRef(true);
  const startTimerRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<Phase>("loading-engine");
  const [tracking, setTracking] = useState<TrackingState>("initializing");
  const [modelState, setModelState] = useState<ModelState>("idle");
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopSession = useCallback(() => {
    if (startTimerRef.current) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }

    controllerRef.current?.dispose();
    controllerRef.current = null;

    const xr8 = xr8Ref.current;
    if (xr8) {
      try {
        xr8.stop?.();
        xr8.removeCameraPipelineModules?.(PIPELINE_NAMES);
      } catch {
        // The engine may already have released the camera during page teardown.
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const handleResize = () => {
      if (canvasRef.current) sizeCameraCanvas(canvasRef.current);
    };
    handleResize();

    void loadEngine()
      .then((xr8) => {
        if (!mountedRef.current) return;
        xr8Ref.current = xr8;
        setPhase("ready");
      })
      .catch((loadError: unknown) => {
        if (!mountedRef.current) return;
        setError(readableError(loadError));
        setPhase("error");
      });

    const handlePageHide = () => stopSession();
    window.addEventListener("resize", handleResize);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pagehide", handlePageHide);
      stopSession();
    };
  }, [stopSession]);

  const failSession = useCallback(
    (sessionError: unknown) => {
      if (!mountedRef.current) return;
      setError(readableError(sessionError));
      setPhase("error");
      stopSession();
    },
    [stopSession]
  );

  async function startSession() {
    const canvas = canvasRef.current;
    if (!canvas || phase === "requesting" || phase === "starting") return;

    const preflightError = getPreflightError();
    if (preflightError) {
      setError(preflightError);
      setPhase("error");
      return;
    }

    setError(null);
    setPhase("requesting");
    setTracking("initializing");
    setModelState("idle");
    setPlaced(false);

    try {
      await requestDevicePermissions();
      if (!mountedRef.current) return;

      setPhase("starting");
      const xr8 = xr8Ref.current ?? (await loadEngine());
      if (!mountedRef.current) return;
      xr8Ref.current = xr8;

      xr8.XrController.configure({
        disableWorldTracking: false,
        enableLighting: true,
        scale: "responsive",
      });

      const controller = createSceneController({
        xr8,
        modelUrl,
        onStarted: () => {
          if (!mountedRef.current) return;
          if (startTimerRef.current) window.clearTimeout(startTimerRef.current);
          startTimerRef.current = null;
          setPhase("active");
        },
        onTracking: (next) => {
          if (mountedRef.current) setTracking(next);
        },
        onModelState: (next) => {
          if (mountedRef.current) setModelState(next);
        },
        onPlaced: (next) => {
          if (mountedRef.current) setPlaced(next);
        },
        onError: failSession,
      });
      controllerRef.current = controller;

      xr8.addCameraPipelineModules([
        xr8.GlTextureRenderer.pipelineModule(),
        xr8.Threejs.pipelineModule(),
        xr8.XrController.pipelineModule(),
        controller.module,
      ]);

      startTimerRef.current = window.setTimeout(() => {
        failSession(new Error("La camara tardo demasiado en iniciar. Reintenta la sesion."));
      }, 20_000);

      sizeCameraCanvas(canvas);
      xr8.run({
        canvas,
        allowedDevices: xr8.XrConfig.device().MOBILE,
        cameraConfig: { direction: xr8.XrConfig.camera().BACK },
        glContextConfig: {
          alpha: false,
          antialias: true,
          preserveDrawingBuffer: false,
        },
      });

    } catch (sessionError: unknown) {
      failSession(sessionError);
    }
  }

  const sessionVisible = phase === "starting" || phase === "active";
  const canPlace =
    phase === "active" && tracking === "normal" && modelState === "ready";
  const statusText =
    modelState === "loading"
      ? "Cargando modelo 3D..."
      : tracking === "initializing"
        ? "Mueve el telefono lentamente para encontrar el suelo"
        : tracking === "limited"
          ? "Apunta a una superficie con textura y buena luz"
          : placed
            ? "Modelo colocado"
            : "Superficie lista. Coloca el modelo";

  return (
    <main className="ar-experience">
      <canvas ref={canvasRef} className="ar-experience__canvas" />

      <header className="ar-experience__header">
        <Link href={backHref} onClick={stopSession} aria-label="Cerrar realidad aumentada">
          <span aria-hidden="true">&larr;</span>
          <span>Cerrar</span>
        </Link>
        <strong>{title}</strong>
      </header>

      {!sessionVisible && (
        <section className="ar-permission" aria-live="polite">
          <span className="ar-permission__mark" aria-hidden="true">AR</span>
          <p className="ar-permission__eyebrow">Vista en tu espacio</p>
          <h1>Coloca el modelo sobre una superficie</h1>
          <p>
            Al continuar, el navegador solicitara acceso a la camara y al
            movimiento del dispositivo. No se graba ni se envia video.
          </p>

          {phase === "error" && error && (
            <p className="ar-permission__error" role="alert">{error}</p>
          )}

          <button
            type="button"
            onClick={() => void startSession()}
            disabled={phase === "loading-engine" || phase === "requesting"}
          >
            {phase === "loading-engine"
              ? "Preparando experiencia..."
              : phase === "requesting"
                ? "Esperando permiso..."
                : phase === "error"
                  ? "Reintentar"
                  : "Activar camara"}
          </button>

          <small>Necesitas una conexion HTTPS y un navegador movil moderno.</small>
        </section>
      )}

      {sessionVisible && (
        <>
          <div className={`ar-tracking ar-tracking--${tracking}`} role="status">
            <span />
            {phase === "starting" ? "Abriendo camara..." : statusText}
          </div>

          <div className="ar-crosshair" aria-hidden="true" />

          <div className="ar-controls">
            {!placed ? (
              <button
                type="button"
                className="ar-controls__place"
                disabled={!canPlace}
                onClick={() => controllerRef.current?.place()}
              >
                {modelState === "loading" ? "Cargando modelo..." : "Colocar aqui"}
              </button>
            ) : (
              <>
                <div className="ar-controls__tools" aria-label="Ajustar modelo">
                  <button type="button" onClick={() => controllerRef.current?.rotate(-Math.PI / 12)} aria-label="Girar a la izquierda">&#8634;</button>
                  <button type="button" onClick={() => controllerRef.current?.resize(0.85)} aria-label="Reducir modelo">&minus;</button>
                  <button type="button" onClick={() => controllerRef.current?.resize(1.18)} aria-label="Aumentar modelo">+</button>
                  <button type="button" onClick={() => controllerRef.current?.rotate(Math.PI / 12)} aria-label="Girar a la derecha">&#8635;</button>
                </div>
                <button type="button" className="ar-controls__reset" onClick={() => controllerRef.current?.reset()}>
                  Volver a colocar
                </button>
              </>
            )}
          </div>
        </>
      )}

      <a
        className="ar-experience__attribution"
        href="https://github.com/8thwall/engine/blob/main/LICENSE"
        target="_blank"
        rel="noreferrer"
      >
        AR Engine &copy; Niantic Spatial
      </a>
    </main>
  );
}
