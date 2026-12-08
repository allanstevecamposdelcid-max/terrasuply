"use client";

import { Bell } from "lucide-react";
import { useAlerts } from "./AlertsProvider";

/** Campana para volver a abrir los avisos; el número es lo pendiente. */
export default function AlertsBell({ className = "" }: { className?: string }) {
  const { summary, open, show } = useAlerts();
  const count = summary?.total ?? 0;

  return (
    <button
      type="button"
      onClick={show}
      className={`btn-icon relative ${className}`}
      aria-label={count > 0 ? `Avisos: ${count} pendientes` : "Avisos"}
      aria-haspopup="dialog"
      aria-expanded={open}
    >
      <Bell size={19} strokeWidth={2.1} />
      {count > 0 && (
        // Anclado a la esquina de la campana y crece hacia la derecha,
        // para no taparla con números de dos cifras.
        <span
          aria-hidden
          className="absolute left-1/2 top-[3px] ml-[3px] min-w-4 h-4 px-[4px] rounded-full bg-fg text-page
            text-[10px] font-bold leading-4 text-center tabular-nums ring-2 ring-sidebar"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
