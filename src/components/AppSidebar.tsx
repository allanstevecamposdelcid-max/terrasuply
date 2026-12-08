"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Package, X } from "lucide-react";
import { NAV_SECTIONS, activeHref } from "./layout/nav";
import { useSidebar } from "./layout/SidebarContext";
import AlertsBell from "./alerts/AlertsBell";

/* =====================
   MARCA
===================== */

function Brand({ showText, onNavigate }: { showText: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="flex items-center gap-2.5 min-w-0 rounded-lg"
      aria-label="Terra Suply — Inicio"
    >
      <Package size={22} strokeWidth={1.9} className="shrink-0" />
      {showText && <span className="text-[19px] font-semibold tracking-tight truncate">Terra Suply</span>}
    </Link>
  );
}

/** Etiqueta flotante para el sidebar reducido a íconos. */
function Tooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50
        whitespace-nowrap rounded-lg bg-surface border border-line-strong text-[13px] font-medium px-2.5 py-1.5
        shadow-lg shadow-black/50 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0
        transition-all duration-150"
    >
      {label}
    </span>
  );
}

/* =====================
   LISTA DE NAVEGACIÓN (compartida por PC y móvil)
===================== */

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const current = activeHref(usePathname());

  return (
    <nav className={collapsed ? "px-2 space-y-4" : "px-4 space-y-6"} aria-label="Navegación principal">
      {NAV_SECTIONS.map((section, i) => (
        <div key={section.title}>
          {/* Como en la App Store: la primera sección va sin título. */}
          {i > 0 &&
            (collapsed ? (
              <div className="mx-auto w-6 h-px bg-line mb-4" aria-hidden />
            ) : (
              <p className="px-2.5 mb-1.5 text-[12px] font-semibold text-muted">{section.title}</p>
            ))}

          <ul className="space-y-0.5">
            {section.items.map(({ href, label, icon: Icon }) => {
              const active = current === href;
              return (
                <li key={href} className="relative group">
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? label : undefined}
                    className={`flex items-center h-9 rounded-lg text-[15px] font-medium transition-colors duration-150
                      ${collapsed ? "justify-center w-10 mx-auto" : "gap-3 px-2.5"}
                      ${active ? "bg-active" : "hover:bg-active/60"}`}
                  >
                    <Icon size={20} strokeWidth={2} className="text-accent shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </Link>
                  {collapsed && <Tooltip label={label} />}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/* =====================
   SIDEBAR
===================== */

export default function AppSidebar() {
  const { collapsed, toggleCollapsed, mobileOpen, closeMobile } = useSidebar();

  return (
    <>
      {/* ── PC: sidebar fijo, se reduce a íconos con el botón o Ctrl+B ── */}
      <aside
        className={`hidden md:flex sticky top-0 h-dvh shrink-0 flex-col bg-sidebar border-r border-line z-40
          transition-[width] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]
          ${collapsed ? "w-[var(--sidebar-w-collapsed)]" : "w-[var(--sidebar-w)]"}`}
      >
        <div
          className={`h-16 flex items-center shrink-0 overflow-hidden
            ${collapsed ? "justify-center" : "justify-between pl-5 pr-3"}`}
        >
          <Brand showText={!collapsed} />
          {!collapsed && (
            <div className="flex items-center gap-2 shrink-0">
              <AlertsBell className="text-accent hover:text-accent" />
              <button
                type="button"
                onClick={toggleCollapsed}
                className="btn-icon"
                aria-label="Contraer menú"
                title="Contraer menú (Ctrl+B)"
              >
                <PanelLeftClose size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Reducido a íconos: la campana va debajo de la marca. */}
        {collapsed && (
          <div className="shrink-0 pb-4 px-2 relative group flex justify-center">
            <AlertsBell className="text-accent hover:text-accent" />
            <Tooltip label="Avisos" />
          </div>
        )}

        {/* Sin overflow al estar reducido: si no, se cortarían las etiquetas flotantes. */}
        <div className={`flex-1 min-h-0 pb-4 ${collapsed ? "" : "overflow-y-auto"}`}>
          <NavList collapsed={collapsed} />
        </div>

        {collapsed && (
          <div className="shrink-0 p-3 flex justify-center">
            <button
              type="button"
              onClick={toggleCollapsed}
              className="btn-icon"
              aria-label="Expandir menú"
              title="Expandir menú (Ctrl+B)"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}
      </aside>

      {/* ── Móvil: drawer lateral ── */}
      <div className="md:hidden" aria-hidden={!mobileOpen}>
        <div
          onClick={closeMobile}
          className={`fixed inset-0 z-[55] bg-black/60 transition-opacity duration-300
            ${mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        />

        <aside
          className={`fixed top-0 left-0 z-[56] h-dvh w-[300px] max-w-[86vw] flex flex-col
            bg-sidebar border-r border-line shadow-2xl shadow-black/60 pt-safe
            transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
            ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
          aria-label="Menú"
          inert={!mobileOpen}
        >
          <div className="h-16 flex items-center justify-between pl-5 pr-3 shrink-0">
            <Brand showText onNavigate={closeMobile} />
            <button type="button" onClick={closeMobile} className="btn-icon" aria-label="Cerrar menú">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <NavList collapsed={false} onNavigate={closeMobile} />
          </div>
        </aside>
      </div>
    </>
  );
}
