// components/ModelViewer.tsx
"use client"; // WebGL solo existe en el navegador, nunca en el servidor.

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stage, useGLTF } from "@react-three/drei";
import { Suspense } from "react";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// Carga el GLB desde una URL y mete su escena en la del canvas.
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url, true, false, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  // <primitive> inyecta un objeto Three.js "crudo" dentro del árbol de r3f.
  return <primitive object={scene} />;
}

export default function ModelViewer({ url }: { url: string }) {
  return (
    <Canvas
      // dpr limita el render en pantallas retina para no fundir la GPU.
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5], fov: 50 }}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Mientras descarga el modelo no hay nada que mostrar. */}
      <Suspense fallback={null}>
        {/*
          Stage resuelve el problema #1 del novato en 3D: "lo cargué y se ve
          todo negro". Un GLB sin luces no se ilumina solo. Stage agrega luz +
          entorno y, además, centra y encuadra el modelo aunque venga con
          coordenadas raras.
        */}
        <Stage environment="city" intensity={0.5} adjustCamera>
          <Model url={url} />
        </Stage>
      </Suspense>

      {/*
        OrbitControls te regala rotar / zoom / paneo con mouse y touch sin que
        escribas nada de matemática de cámara. Esto es "rotar el modelo".
        Poné autoRotate si querés que gire solo.
      */}
      <OrbitControls makeDefault enableRotate enableZoom enablePan />
    </Canvas>
  );
}
