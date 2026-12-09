import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { THEME_SCRIPT } from "@/lib/themeScript";
import "./globals.css";

// En iPhone/Mac se usa la fuente del sistema (SF Pro, la de la App Store);
// Inter es la más parecida para Windows y Android.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Sistema Contable",
  description: "Sistema de ventas y control diario",
};

// El color de la barra del navegador (theme-color) lo pone el script del
// tema, porque cambia con el tema elegido.

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: el script del tema puede poner
    // data-theme="light" en <html> antes de que cargue React.
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
