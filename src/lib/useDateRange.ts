"use client";

import { useState } from "react";
import { addDaysToDateStr } from "./date";
import { useToday } from "./hooks";

export type DateRange = {
  from: string;
  to: string;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
  setToday: () => void;
  setThisMonth: () => void;
  setLast7Days: () => void;
  clear: () => void;
  /** Cuál atajo coincide con el rango actual, para resaltarlo. */
  preset: "today" | "month" | "7d" | "all" | "custom";
};

/**
 * Rango de fechas con atajos (Hoy / 7 días / Este mes / Todo).
 * Con `initial = "today"` arranca en el día de hoy; mientras el usuario
 * no elija otra fecha, sigue a `useToday()` (fecha local del navegador,
 * sin desajuste de hidratación).
 */
export function useDateRange(initial: "today" | "all" = "all"): DateRange {
  const today = useToday();
  const fallback = initial === "today" ? today : "";

  // null = "sin elegir todavía" → usa el valor por defecto.
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const from = fromState ?? fallback;
  const to = toState ?? fallback;

  const monthStart = today.slice(0, 7) + "-01";
  const weekStart = addDaysToDateStr(today, -6);

  const preset: DateRange["preset"] =
    !from && !to
      ? "all"
      : to !== today
      ? "custom"
      : from === today
      ? "today"
      : from === monthStart
      ? "month"
      : from === weekStart
      ? "7d"
      : "custom";

  const setRange = (f: string, t: string) => {
    setFrom(f);
    setTo(t);
  };

  return {
    from,
    to,
    setFrom,
    setTo,
    setToday: () => setRange(today, today),
    setThisMonth: () => setRange(monthStart, today),
    setLast7Days: () => setRange(weekStart, today),
    clear: () => setRange("", ""),
    preset,
  };
}
