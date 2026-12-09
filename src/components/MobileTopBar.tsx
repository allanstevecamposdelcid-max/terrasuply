"use client";

import Link from "next/link";
import { Menu, Package } from "lucide-react";
import { useSidebar } from "./layout/SidebarContext";
import ThemeToggle from "./ui/ThemeToggle";

/**
 * Barra superior en móvil (estilo iOS): menú, marca y sol/luna del tema.
 * El nombre de la sección ya lo muestra el título grande de cada página.
 */
export default function MobileTopBar() {
  const { openMobile, mobileOpen } = useSidebar();

  return (
    <header className="md:hidden sticky top-0 z-40 pt-safe bg-sidebar/80 backdrop-blur-xl border-b border-line">
      <div className="h-14 flex items-center gap-1 px-2">
        <button
          type="button"
          onClick={openMobile}
          className="btn-icon w-10 h-10 text-accent hover:text-accent"
          aria-label="Abrir menú"
          aria-expanded={mobileOpen}
        >
          <Menu size={22} />
        </button>

        <Link href="/" className="flex items-center gap-2 min-w-0 flex-1 px-1" aria-label="Terra Suply — Inicio">
          <Package size={20} strokeWidth={1.9} className="shrink-0" />
          <span className="text-[17px] font-semibold tracking-tight truncate">Terra Suply</span>
        </Link>

        <ThemeToggle variant="icon" className="w-10 h-10 text-accent hover:text-accent" />
      </div>
    </header>
  );
}
