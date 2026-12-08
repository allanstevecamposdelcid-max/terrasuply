/* =====================
   CÁLCULOS FINANCIEROS
   Misma lógica para Dashboard, Caja y Ventas: antes estaba
   copiada en cada pantalla y era fácil que se desalinearan.

   Regla del negocio: los ingresos se cuentan por lo que ya se
   cobró (anticipo + pagos registrados), no por el total del pedido.
===================== */

import { todayLocalStr } from "./date";

export type SaleItemCost = { qty: number; unit_cost: number };

export type SaleFinance = {
  total: number;
  advance_payment: number | null;
  dtf_cost: number | null;
  other_supplies_cost: number | null;
  shipping_cost?: number | null;
  sale_items: SaleItemCost[];
};

export type ExpenseLike = {
  amount: number;
  expense_date: string;
  is_fixed: boolean;
};

export function itemsCost(sale: Pick<SaleFinance, "sale_items">): number {
  return sale.sale_items.reduce((sum, i) => sum + i.unit_cost * i.qty, 0);
}

/** Ganancia de una venta sobre lo cobrado hasta ahora. */
export function saleProfit(sale: SaleFinance): number {
  return (
    (sale.advance_payment || 0) -
    itemsCost(sale) -
    (sale.dtf_cost || 0) -
    (sale.other_supplies_cost || 0)
  );
}

/**
 * Redondea a centavos. Las restas con decimales dejan residuos
 * (1200 − 1176.80 − 23.20 = 0.00000000000004) que hacían aparecer
 * "Cobrar saldo (Q0.00)" en ventas ya pagadas.
 */
export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Lo que falta cobrar, descontando la comisión de paquetería. */
export function saldoPendiente(sale: SaleFinance): number {
  const bruto = Math.max(sale.total - (sale.advance_payment || 0), 0);
  return Math.max(roundMoney(bruto - (sale.shipping_cost || 0)), 0);
}

/** Un gasto fijo cuenta siempre; uno normal solo dentro del rango. */
export function expenseInRange(e: ExpenseLike, from: string, to: string): boolean {
  if (e.is_fixed) return true;
  if (from && e.expense_date < from) return false;
  if (to && e.expense_date > to) return false;
  return true;
}

export type PeriodSummary = {
  ingresos: number;
  costoProductos: number;
  dtf: number;
  otrosInsumos: number;
  gastos: number;
  ganancia: number;
};

export function summarizePeriod(
  sales: SaleFinance[],
  expenses: Pick<ExpenseLike, "amount">[]
): PeriodSummary {
  const ingresos = sales.reduce((s, x) => s + (x.advance_payment || 0), 0);
  const costoProductos = sales.reduce((s, x) => s + itemsCost(x), 0);
  const dtf = sales.reduce((s, x) => s + (x.dtf_cost || 0), 0);
  const otrosInsumos = sales.reduce((s, x) => s + (x.other_supplies_cost || 0), 0);
  const gastos = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  return {
    ingresos,
    costoProductos,
    dtf,
    otrosInsumos,
    gastos,
    ganancia: ingresos - costoProductos - dtf - otrosInsumos - gastos,
  };
}

/* =====================
   ESTADO DE PEDIDOS
===================== */

export type OrderStatus = "pendiente" | "enviado";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  enviado: "Finalizado",
};

export function isOverdue(
  sale: { delivery_date: string | null; status: OrderStatus },
  today: string = todayLocalStr()
): boolean {
  return !!sale.delivery_date && sale.status !== "enviado" && sale.delivery_date < today;
}

/** Venta con más de `days` días sin costo DTF registrado. */
export function isDtfMissing(
  sale: { dtf_cost: number | null; created_at: string },
  days = 2
): boolean {
  if (sale.dtf_cost !== null) return false;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return sale.created_at <= cutoff.toISOString();
}
