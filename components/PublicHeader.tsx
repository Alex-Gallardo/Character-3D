import Link from "next/link";

export default function PublicHeader() {
  return (
    <header className="public-header">
      <div className="public-header__inner">
        <Link className="app-brand" href="/collections" aria-label="Ir al catalogo">
          <span className="app-brand__mark">3D</span>
          <span>GLB Studio</span>
        </Link>
        <nav aria-label="Navegacion principal">
          <Link href="/collections">Colecciones</Link>
          <Link href="/admin">Administrar</Link>
        </nav>
      </div>
    </header>
  );
}
