/* =====================
   ESTADO DE STOCK
   Reglas compartidas por Dashboard, Inventario y los
   buscadores de productos.
===================== */

export type StockLevel = "agotado" | "bajo" | "ok";

export type StockInfo = { stock: number; min_stock: number };

export function stockLevel(p: StockInfo): StockLevel {
  if (p.stock <= 0) return "agotado";
  if (p.stock <= p.min_stock) return "bajo";
  return "ok";
}

/**
 * Solo con la paleta de la app: blanco = urgente (agotado),
 * azul = requiere acción (bajo), gris = normal.
 */
export const STOCK_META: Record<
  StockLevel,
  { label: string; text: string; pill: string; bar: string }
> = {
  agotado: {
    label: "Agotado",
    text: "text-fg",
    pill: "pill-strong",
    bar: "bg-fg",
  },
  bajo: {
    label: "Stock bajo",
    text: "text-accent",
    pill: "pill-accent",
    bar: "bg-accent",
  },
  ok: {
    label: "Disponible",
    text: "text-fg",
    pill: "",
    bar: "bg-fg-muted",
  },
};

/** Porcentaje 0–100 del stock respecto al mínimo (para barras de progreso). */
export function stockRatio(p: StockInfo): number {
  if (p.min_stock <= 0) return p.stock > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, (p.stock / p.min_stock) * 100));
}

/** Los más urgentes primero: agotados, luego el menor stock relativo al mínimo. */
export function byStockUrgency(a: StockInfo, b: StockInfo): number {
  return stockRatio(a) - stockRatio(b) || a.stock - b.stock;
}

/** Unidades que faltan para volver al mínimo + 1 (sugerencia de compra). */
export function suggestedRestock(p: StockInfo): number {
  return Math.max(p.min_stock - p.stock + 1, 0);
}
