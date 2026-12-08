/* =====================
   FORMATO — dinero, fechas y plurales
   Un solo lugar para que todas las pantallas muestren
   los datos igual.
===================== */

/** Q1,234.50 · negativos: −Q1,234.50 (el signo va antes de la Q). */
export function money(n: number | null | undefined): string {
  const value = Number(n) || 0;
  const abs = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  // Sin colores para pérdidas: el signo tiene que verse claro.
  return value < 0 && abs !== "0.00" ? `−Q${abs}` : `Q${abs}`;
}

/**
 * Convierte "YYYY-MM-DD" (fecha sin hora) o un timestamp ISO a Date.
 * Una fecha sin hora se interpreta a medianoche LOCAL: `new Date("2026-01-05")`
 * la tomaría como UTC y en Guatemala mostraría el día anterior.
 */
function toDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(value + "T00:00:00")
    : new Date(value);
}

/** 07 dic 2026 */
export function formatDate(value: string): string {
  return toDate(value).toLocaleDateString("es-GT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** 07 dic */
export function formatShortDate(value: string): string {
  return toDate(value).toLocaleDateString("es-GT", {
    day: "2-digit",
    month: "short",
  });
}

/** plural(3, "producto") → "3 productos"; plural(1, "unidad", "unidades") → "1 unidad" */
export function plural(n: number, singular: string, pluralForm?: string): string {
  return `${n} ${n === 1 ? singular : pluralForm ?? singular + "s"}`;
}

/** Quita los caracteres que rompen un filtro `.or()` de PostgREST. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()%*\\]/g, " ").trim();
}
