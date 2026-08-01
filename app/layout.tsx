import type { Metadata } from "next";
import "./globals.css";
import "./glb-viewer.css";
import "./studio.css";

export const metadata: Metadata = {
  title: {
    default: "GLB Studio | Colecciones 3D",
    template: "%s | GLB Studio",
  },
  description: "Catalogo de colecciones y piezas 3D listo para explorar, visualizar y descargar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
