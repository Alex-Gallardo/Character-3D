"use client";

import Link from "next/link";

export default function ARLauncher({
  modelId,
  title,
}: {
  modelId: string;
  title: string;
}) {
  return (
    <section className="ar-launcher" aria-labelledby="ar-launcher-title">
      <div className="ar-launcher__copy">
        <span className="ar-launcher__mark" aria-hidden="true">
          AR
        </span>
        <div>
          <p className="ar-launcher__eyebrow">Realidad aumentada</p>
          <h2 id="ar-launcher-title">Proyecta el modelo en tu espacio</h2>
          <p>
            Abre una experiencia dedicada, habilita la camara y coloca {title}{" "}
            sobre una superficie plana.
          </p>
        </div>
      </div>

      <div className="ar-launcher__action">
        <Link
          className="ar-launcher__button"
          href={`/models/${modelId}/ar`}
        >
          <span>Ver en tu espacio</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
        <p className="ar-launcher__status">
          La camara solo se activa despues de que concedas permiso.
        </p>
      </div>
    </section>
  );
}
