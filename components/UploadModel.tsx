"use client";

import { useRef, useState } from "react";
import { BUCKET, supabase } from "@/lib/supabase";

type Props = {
  userId: string;
  onUploaded: () => void;
};

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export default function UploadModel({ userId, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);

    if (!file.name.toLowerCase().endsWith(".glb")) {
      setError("Ese archivo no es .glb. Solo se aceptan modelos GLB.");
      return;
    }

    setBusy(true);
    try {
      const path = `${userId}/${Date.now()}-${safeName(file.name)}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, {
          contentType: "model/gltf-binary",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path, 60 * 60);
      if (signedError) throw signedError;

      const { error: dbError } = await supabase.from("models").insert({
        name: file.name,
        owner: userId,
        path,
        url: signedData.signedUrl,
        size_bytes: file.size,
      });
      if (dbError) throw dbError;

      onUploaded();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(`No se pudo subir: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`dropzone ${dragging ? "is-dragging" : ""} ${busy ? "is-busy" : ""}`}
      role="button"
      tabIndex={busy ? -1 : 0}
      aria-disabled={busy}
      aria-label="Seleccionar un archivo GLB para subir"
      onClick={() => {
        if (!busy) inputRef.current?.click();
      }}
      onKeyDown={(event) => {
        if (!busy && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) void handleFile(file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".glb"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = "";
        }}
      />

      {busy ? (
        <p className="dropzone__title">Subiendo modelo...</p>
      ) : (
        <>
          <p className="dropzone__title">Arrastra un .glb o haz clic</p>
          <p className="dropzone__hint">Se guarda en tu espacio privado</p>
        </>
      )}

      {error && <p className="dropzone__error">{error}</p>}
    </div>
  );
}
