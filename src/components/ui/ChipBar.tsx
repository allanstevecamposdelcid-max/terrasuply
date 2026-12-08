"use client";

import { useEffect, useRef } from "react";

export type Chip<T extends string> = { value: T; label: string; count?: number };

/**
 * Fila de categorías que se desliza de lado (como las categorías de la
 * App Store). La elegida queda en azul y siempre a la vista.
 */
export default function ChipBar<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Chip<T>[];
  /** Nombre accesible del grupo (ej. "Categorías"). */
  label: string;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  // Lleva la opción elegida a la vista (sin mover la página hacia arriba o abajo).
  useEffect(() => {
    const bar = barRef.current;
    const chip = bar?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!bar || !chip) return;
    const left = chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2;
    bar.scrollTo({ left: Math.max(left, 0), behavior: "smooth" });
  }, [value]);

  return (
    <div
      ref={barRef}
      role="tablist"
      aria-label={label}
      className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 py-0.5"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold
              whitespace-nowrap transition ${active ? "bg-accent text-white" : "bg-fill text-fg hover:bg-white/[0.14]"}`}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={`text-[12px] tabular-nums ${active ? "text-white/80" : "text-muted"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
