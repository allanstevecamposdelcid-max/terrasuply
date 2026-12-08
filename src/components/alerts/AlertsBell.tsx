"use client";

import { Bell } from "lucide-react";
import { useAlerts } from "./AlertsProvider";

/**
 * Campana para volver a abrir los avisos (solo en Inicio); el número es
 * lo pendiente. Botón redondo gris, como los botones secundarios.
 */
export default function AlertsBell() {
  const alerts = useAlerts();
  // Fuera de la app (páginas públicas) no hay avisos.
  if (!alerts) return null;

  const { summary, open, show } = alerts;
  const count = summary?.total ?? 0;

  return (
    <button
      type="button"
      onClick={show}
      className="btn-icon relative w-9 h-9 bg-fill text-accent hover:text-accent hover:bg-[rgb(118_118_128/0.36)]"
      aria-label={count > 0 ? `Avisos: ${count} pendientes` : "Avisos"}
      title="Avisos"
      aria-haspopup="dialog"
      aria-expanded={open}
    >
      <Bell size={18} strokeWidth={2.1} />
      {count > 0 && (
        // En la esquina del botón y creciendo hacia la derecha, para no
        // tapar la campana con números de dos cifras.
        <span
          aria-hidden
          className="absolute left-[20px] -top-[5px] min-w-4 h-4 px-[4px] rounded-full bg-fg text-page
            text-[10px] font-bold leading-4 text-center tabular-nums ring-2 ring-page"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
