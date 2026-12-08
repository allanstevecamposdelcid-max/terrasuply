import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// En iPhone/Mac se usa la fuente del sistema (SF Pro, la de la App Store);
// Inter es la más parecida para Windows y Android.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Sistema Contable",
  description: "Sistema de ventas y control diario",
};

export const viewport: Viewport = {
  themeColor: "#151515",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`dark ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
