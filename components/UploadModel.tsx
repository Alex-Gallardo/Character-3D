// components/UploadModel.tsx
"use client";

import { useRef, useState } from "react";
import { supabase, BUCKET } from "@/lib/supabase";

type Props = {
  // Se dispara cuando una subida termina bien, para que el padre refresque la lista.
  onUploaded: () => void;
};

// Limpia el nombre del archivo para que sea seguro como path en Storage
// (sin espacios ni caracteres raros que rompan la URL).
function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export default function UploadModel({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);

    // Validación: solo aceptamos .glb.
    if (!file.name.toLowerCase().endsWith(".glb")) {
      setError("Ese archivo no es .glb. Solo se aceptan modelos GLB.");
      return;
    }

    setBusy(true);
    try {
      // path único: timestamp + nombre saneado. Evita pisar archivos con el
      // mismo nombre. (Con auth acá iría `${userId}/...`).
      const path = `${Date.now()}-${safeName(file.name)}`;

      // 1. Sube el binario al bucket de Storage.
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
          contentType: "model/gltf-binary",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      // 2. Bucket público => URL directa y permanente.
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const url = data.publicUrl;

      // 3. Guarda los metadatos en la tabla para poder listarlos después.
      const { error: dbError } = await supabase.from("models").insert({
        name: file.name,
        path,
        url,
        size_bytes: file.size,
      });
      if (dbError) throw dbError;

      onUploaded();
    } catch (err) {
      // Mensaje claro y accionable: el error más común acá es RLS mal configurada.
      const msg = err instanceof Error ? err.message : "Error desconocido";
      setError(`No se pudo subir: ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`dropzone ${dragging ? "is-dragging" : ""} ${busy ? "is-busy" : ""}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".glb"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = ""; // permite volver a elegir el mismo archivo
        }}
      />

      {busy ? (
        <p className="dropzone__title">Subiendo…</p>
      ) : (
        <>
          <p className="dropzone__title">Arrastrá un .glb o hacé clic</p>
          <p className="dropzone__hint">Se sube a Supabase Storage</p>
        </>
      )}

      {error && <p className="dropzone__error">{error}</p>}
    </div>
  );
}
