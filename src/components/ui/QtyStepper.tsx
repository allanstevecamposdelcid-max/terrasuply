"use client";

import { Minus, Plus } from "lucide-react";

/**
 * Cantidad con botones − y + (carrito, editar venta, reabastecer).
 * En el celular es mucho más rápido tocar + que abrir el teclado.
 * Al salir del campo, el número se ajusta al mínimo y al máximo.
 */
export default function QtyStepper({
  value,
  onChange,
  min = 1,
  max,
  size = "md",
  invalid = false,
  label = "Cantidad",
  autoFocus,
}: {
  value: number | "";
  onChange: (v: number | "") => void;
  min?: number;
  /** Tope (stock disponible). Sin tope si no se pasa. */
  max?: number | null;
  size?: "md" | "lg";
  invalid?: boolean;
  label?: string;
  autoFocus?: boolean;
}) {
  const n = Number(value || 0);
  const top = max ?? Infinity;
  const clamp = (v: number) => Math.min(Math.max(v, min), top);
  const box = size === "lg" ? "h-12" : "h-10";
  const btn = size === "lg" ? "w-12" : "w-10";

  return (
    <div
      className={`input-group p-0 gap-0 overflow-hidden ${box} ${invalid ? "border-fg" : ""}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={`${btn} h-full flex items-center justify-center text-accent shrink-0 hover:bg-fill transition`}
        onClick={() => onChange(clamp(n - 1))}
        disabled={n <= min}
        aria-label="Restar uno"
      >
        <Minus size={size === "lg" ? 18 : 16} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max ?? undefined}
        aria-label={label}
        autoFocus={autoFocus}
        className={`input-bare w-full min-w-0 h-full text-center font-semibold tabular-nums ${
          size === "lg" ? "text-xl" : ""
        }`}
        value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        onBlur={() => onChange(clamp(Number.isFinite(n) && n > 0 ? Math.round(n) : min))}
        onWheel={(e) => e.currentTarget.blur()}
      />
      <button
        type="button"
        className={`${btn} h-full flex items-center justify-center text-accent shrink-0 hover:bg-fill transition`}
        onClick={() => onChange(clamp(n + 1))}
        disabled={n >= top}
        aria-label="Sumar uno"
      >
        <Plus size={size === "lg" ? 18 : 16} />
      </button>
    </div>
  );
}
