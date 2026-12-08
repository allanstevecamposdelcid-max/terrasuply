"use client";

import { useMemo } from "react";
import { TrendingUp, Clock, CheckCircle, Wallet, Shirt, Printer, Wrench } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { isoToLocalDateStr } from "@/lib/date";
import { useAsyncData, useIsClient, useToday, rows } from "@/lib/hooks";
import { money } from "@/lib/format";
import { summarizePeriod, expenseInRange, type OrderStatus, type SaleItemCost } from "@/lib/finance";
import { useDateRange } from "@/lib/useDateRange";
import PageHeader from "@/components/ui/PageHeader";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import StatCard from "@/components/ui/StatCard";
import { Section } from "@/components/ui/Panel";
import { ProfitValue } from "@/components/ProfitGate";
import AlertsBell from "@/components/alerts/AlertsBell";

/* ======================
   TYPES
====================== */

type Sale = {
  total: number;
  dtf_cost: number | null;
  other_supplies_cost: number;
  advance_payment: number;
  status: OrderStatus;
  created_at: string;
  sale_items: SaleItemCost[];
};

type Expense = {
  amount: number;
  expense_date: string;
  is_fixed: boolean;
};

/** "lunes, 7 de diciembre" */
function longDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("es-GT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/* ======================
   PAGE
   Los pendientes ("Requiere atención") no se listan aquí: se avisan al
   entrar a la app y se vuelven a abrir con la campana del encabezado
   (components/alerts).
====================== */

const EMPTY = { sales: [] as Sale[], expenses: [] as Expense[] };

async function fetchDashboard() {
  const [s, e] = await Promise.all([
    supabase.from("sales").select(`
      total, dtf_cost, other_supplies_cost, advance_payment, status, created_at,
      sale_items ( qty, unit_cost )
    `),
    supabase.from("expenses").select("amount, expense_date, is_fixed"),
  ]);
  return { sales: rows<Sale>(s), expenses: rows<Expense>(e) };
}

export default function DashboardPage() {
  const { data } = useAsyncData(fetchDashboard, [], EMPTY, { cacheKey: "inicio" });
  const { sales, expenses } = data;
  const range = useDateRange("all");
  const { from, to } = range;
  const today = useToday();
  // La fecha del encabezado solo se escribe en el navegador: la página se
  // genera al compilar y ahí "hoy" sería otro día.
  const isClient = useIsClient();

  const salesFiltradas = useMemo(
    () =>
      sales.filter((s) => {
        const d = isoToLocalDateStr(s.created_at);
        return (!from || d >= from) && (!to || d <= to);
      }),
    [sales, from, to]
  );

  const resumen = useMemo(
    () =>
      summarizePeriod(
        salesFiltradas,
        expenses.filter((e) => expenseInRange(e, from, to))
      ),
    [salesFiltradas, expenses, from, to]
  );

  const cobradoPorEstado = useMemo(() => {
    const sum = (st: OrderStatus) =>
      salesFiltradas
        .filter((s) => s.status === st)
        .reduce((acc, s) => acc + (s.advance_payment || 0), 0);
    return { pendiente: sum("pendiente"), enviado: sum("enviado") };
  }, [salesFiltradas]);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={isClient ? longDate(today) : ""} title="Inicio" actions={<AlertsBell />} />

      <Section title="Resultados del periodo">
        <DateRangeFilter range={range} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <StatCard label="Ventas" value={money(resumen.ingresos)} icon={<TrendingUp size={14} />} gated />
          <StatCard label="Pendiente" value={money(cobradoPorEstado.pendiente)} icon={<Clock size={14} />} gated />
          <StatCard
            label="Finalizado"
            value={money(cobradoPorEstado.enviado)}
            icon={<CheckCircle size={14} />}
            gated
          />
          <StatCard label="Ganancia" value={money(resumen.ganancia)} icon={<Wallet size={14} />} gated />
        </div>

        {/* Costos: una sola tarjeta (filas en móvil, columnas en PC) */}
        <div className="card">
          <p className="eyebrow px-5 pt-4">Costos del periodo</p>
          <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line-strong">
            {[
              { label: "Gasto en playeras", value: resumen.costoProductos, icon: <Shirt size={15} /> },
              { label: "Costo DTF", value: resumen.dtf, icon: <Printer size={15} /> },
              { label: "Otros insumos", value: resumen.otrosInsumos, icon: <Wrench size={15} /> },
            ].map((c) => (
              <div
                key={c.label}
                className="flex sm:flex-col items-center sm:items-start justify-between gap-2 px-5 py-3.5 sm:py-4"
              >
                <span className="flex items-center gap-2 text-[14px] text-muted [&>svg]:text-accent">
                  {c.icon}
                  {c.label}
                </span>
                <ProfitValue value={money(c.value)} className="text-[19px] font-semibold tabular-nums" />
              </div>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
