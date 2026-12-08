import { supabase } from "./supabaseClient";
import { rows } from "./hooks";
import { todayLocalStr } from "./date";
import { isOverdue, isDtfMissing, type OrderStatus } from "./finance";
import { stockLevel } from "./stock";

/* =====================
   AVISOS ("Requiere atención")
   Pedidos atrasados, productos en o bajo el mínimo y ventas sin costo
   DTF. Se avisan al entrar a la app y quedan en la campana de Inicio. Usan las
   mismas reglas que los filtros de Ventas e Inventario.
===================== */

export type AlertSummary = {
  atrasados: number;
  /** Días que lleva el pedido más atrasado. */
  diasMax: number;
  /** Productos en o bajo el mínimo (incluye agotados). */
  stock: number;
  agotados: number;
  sinDtf: number;
  total: number;
};

type SaleRow = {
  delivery_date: string | null;
  status: OrderStatus;
  dtf_cost: number | null;
  created_at: string;
};

type ProductRow = { stock: number; min_stock: number };

const DAY_MS = 86_400_000;

export async function fetchAlerts(): Promise<AlertSummary> {
  // Solo las columnas que hacen falta para contar: es una consulta ligera.
  const [s, p] = await Promise.all([
    supabase.from("sales").select("delivery_date, status, dtf_cost, created_at"),
    supabase.from("products").select("stock, min_stock").eq("active", true),
  ]);
  const today = todayLocalStr();
  const todayMs = Date.parse(today + "T00:00:00");

  let atrasados = 0;
  let diasMax = 0;
  let sinDtf = 0;
  for (const sale of rows<SaleRow>(s)) {
    if (isOverdue(sale, today)) {
      atrasados++;
      const days = Math.round((todayMs - Date.parse(sale.delivery_date + "T00:00:00")) / DAY_MS);
      diasMax = Math.max(diasMax, days);
    }
    if (isDtfMissing(sale)) sinDtf++;
  }

  let stock = 0;
  let agotados = 0;
  for (const product of rows<ProductRow>(p)) {
    const level = stockLevel(product);
    if (level !== "ok") stock++;
    if (level === "agotado") agotados++;
  }

  return { atrasados, diasMax, stock, agotados, sinDtf, total: atrasados + stock + sinDtf };
}
