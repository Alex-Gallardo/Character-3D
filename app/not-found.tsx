import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";

export default function NotFound() {
  return (
    <main className="public-page">
      <PublicHeader />
      <div className="studio-not-found">
        <span>404</span><h1>Esta pieza no esta disponible</h1>
        <p>Puede que siga en borrador, se haya archivado o que la direccion no sea correcta.</p>
        <Link className="studio-button studio-button--primary" href="/collections">Volver al catalogo</Link>
      </div>
    </main>
  );
}
