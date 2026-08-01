import type { Metadata } from "next";
import "./globals.css";
import "./glb-viewer.css";

export const metadata: Metadata = {
  title: "GLB Viewer",
  description: "Visor privado de modelos GLB con Supabase Auth.",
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
