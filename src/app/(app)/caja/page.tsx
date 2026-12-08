"use client";

import { useMemo, useState } from "react";
import { Wallet, TrendingUp, TrendingDown, Plus, Trash2, Pin, PinOff, Receipt } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { localDateTimeToUtcIso } from "@/lib/date";
import { useAsyncData, useToday, rows } from "@/lib/hooks";
import { confirmDialog, failed, toast } from "@/lib/feedback";
import { money, formatDate } from "@/lib/format";
import { summarizePeriod, expenseInRange, type SaleFinance } from "@/lib/finance";
import { useDateRange } from "@/lib/useDateRange";
import PageHeader from "@/components/ui/PageHeader";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import StatCard from "@/components/ui/StatCard";
import EmptyState, { LoadingCards } from "@/components/ui/EmptyState";
import Field, { MoneyInput } from "@/components/ui/Field";
import Panel from "@/components/ui/Panel";
import ListCard, { ListRow } from "@/components/ui/ListCard";
import Button, { IconButton } from "@/components/ui/Button";
import Switch from "@/components/ui/Switch";

/* =====================
   TYPES
===================== */

type Expense = {
  id: string;
  description: string;
  amount: number;
  expense_date: string;
  is_fixed: boolean;
};

/* =====================
   PAGE
===================== */

const EMPTY = { sales: [] as SaleFinance[], expenses: [] as Expense[] };

async function fetchCaja(from: string, to: string) {
  let salesQuery = supabase
    .from("sales")
    .select("total, dtf_cost, other_supplies_cost, advance_payment, sale_items ( qty, unit_cost )");
  if (from) salesQuery = salesQuery.gte("created_at", localDateTimeToUtcIso(from, "00:00:00"));
  if (to) salesQuery = salesQuery.lte("created_at", localDateTimeToUtcIso(to, "23:59:59.999"));

  // Se traen todos los gastos y se filtran acá: un gasto fijo cuenta
  // siempre, sin importar el rango de fecha.
  const [s, e] = await Promise.all([
    salesQuery,
    supabase
      .from("expenses")
      .select("id,description,amount,expense_date,is_fixed")
      .order("expense_date", { ascending: false }),
  ]);

  return {
    sales: rows<SaleFinance>(s),
    expenses: rows<Expense>(e).filter((x) => expenseInRange(x, from, to)),
  };
}

export default function CajaPage() {
  const range = useDateRange("today");
  const { from, to } = range;
  const { data, loading, updating, reload, setData } = useAsyncData(
    () => fetchCaja(from, to),
    [from, to],
    EMPTY,
    { cacheKey: "caja" }
  );
  const { sales, expenses } = data;
  const today = useToday();

  // Formulario de gasto (la fecha sigue a "hoy" hasta que se cambie a mano)
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [expenseDateInput, setExpenseDate] = useState<string | null>(null);
  const expenseDate = expenseDateInput ?? today;
  const [isFixed, setIsFixed] = useState(false);
  const [saving, setSaving] = useState(false);
  const canSave = desc.trim() !== "" && Number(amount) > 0;

  const resumen = useMemo(() => summarizePeriod(sales, expenses), [sales, expenses]);
  const fijos = expenses.filter((e) => e.is_fixed);
  const variables = expenses.filter((e) => !e.is_fixed);

  /* ===== ACCIONES ===== */

  async function addExpense() {
    if (!canSave || saving) return;
    setSaving(true);
    const { error } = await supabase.from("expenses").insert({
      description: desc.trim(),
      amount,
      expense_date: expenseDate,
      is_fixed: isFixed,
    });
    setSaving(false);
    if (failed(error)) return;
    toast.success(`Gasto agregado: ${desc.trim()} · ${money(Number(amount))}`);
    setDesc("");
    setAmount("");
    setIsFixed(false);
    reload();
  }

  async function deleteExpense(e: Expense) {
    const ok = await confirmDialog({
      title: `¿Eliminar “${e.description}”?`,
      message: `${money(e.amount)} · ${formatDate(e.expense_date)}`,
      confirmLabel: "Eliminar",
      destructive: true,
    });
    if (!ok) return;
    const { error } = await supabase.from("expenses").delete().eq("id", e.id);
    if (failed(error)) return;
    setData((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== e.id) }));
    toast.success("Gasto eliminado");
    reload();
  }

  async function toggleFixed(e: Expense) {
    const is_fixed = !e.is_fixed;
    // Optimista: pasa de una lista a la otra al instante.
    setData((d) => ({ ...d, expenses: d.expenses.map((x) => (x.id === e.id ? { ...x, is_fixed } : x)) }));
    const { error } = await supabase.from("expenses").update({ is_fixed }).eq("id", e.id);
    if (failed(error)) {
      reload();
      return;
    }
    toast.success(is_fixed ? "Ahora es un gasto fijo" : "Ya no es un gasto fijo");
    // Un gasto fijo cuenta en todos los periodos: el total puede cambiar.
    reload();
  }

  /* ===== UI ===== */

  return (
    <div className="space-y-5">
      <PageHeader title="Caja" subtitle="Ingresos, gastos y efectivo del periodo" />

      <DateRangeFilter range={range} />

      {/* RESUMEN (se atenúa mientras llegan los datos del nuevo rango) */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 transition-opacity ${
          loading || updating ? "opacity-50" : ""
        }`}
        aria-busy={loading || updating}
      >
        <StatCard label="Ingresos" value={money(resumen.ingresos)} icon={<TrendingUp size={14} />} />
        <StatCard
          label="Gastos"
          value={money(resumen.gastos)}
          icon={<TrendingDown size={14} />}
          hint={fijos.length > 0 ? `Incluye ${money(fijos.reduce((s, e) => s + e.amount, 0))} fijos` : undefined}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatCard label="Caja neta" value={money(resumen.ganancia)} icon={<Wallet size={14} />} gated />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] items-start">
        {/* NUEVO GASTO */}
        <Panel title="Registrar gasto" icon={<Plus size={17} />} className="lg:sticky lg:top-6">
          <form
            className="space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              addExpense();
            }}
          >
            <Field label="Descripción">
              <input
                className="w-full"
                placeholder="Ej: Bolsas, transporte, luz…"
                value={desc}
                enterKeyHint="next"
                onChange={(e) => setDesc(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Monto">
                <MoneyInput value={amount} onChange={setAmount} enterKeyHint="done" />
              </Field>
              <Field label="Fecha">
                <input
                  type="date"
                  className="w-full"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
              </Field>
            </div>

            <Switch
              checked={isFixed}
              onChange={setIsFixed}
              label="Gasto fijo"
              description="Se cuenta en todos los periodos, sin volver a registrarlo."
            />

            <Button type="submit" variant="primary" full icon={Plus} loading={saving} loadingText="Guardando…" disabled={!canSave}>
              Agregar gasto
            </Button>
          </form>
        </Panel>

        {/* LISTA DE GASTOS */}
        <div className="space-y-4 min-w-0">
          {loading ? (
            <LoadingCards count={2} className="h-40" />
          ) : expenses.length === 0 ? (
            <EmptyState
              icon={<Receipt size={22} />}
              title="No hay gastos en este periodo"
              description="Los gastos que registres aparecerán aquí."
            />
          ) : (
            <>
              {fijos.length > 0 && (
                <ExpenseList title="Gastos fijos" items={fijos} onToggle={toggleFixed} onDelete={deleteExpense} />
              )}
              {variables.length > 0 && (
                <ExpenseList title="Gastos del periodo" items={variables} onToggle={toggleFixed} onDelete={deleteExpense} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================
   LISTA DE GASTOS
===================== */

function ExpenseList({
  title,
  items,
  onToggle,
  onDelete,
}: {
  title: string;
  items: Expense[];
  onToggle: (e: Expense) => void;
  onDelete: (e: Expense) => void;
}) {
  const total = items.reduce((s, e) => s + Number(e.amount || 0), 0);

  return (
    <ListCard title={title} aside={<p className="text-[15px] font-semibold tabular-nums">{money(total)}</p>}>
      {items.map((e) => (
        <ListRow key={e.id} className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium truncate">{e.description}</p>
            <p className="text-xs text-muted">{formatDate(e.expense_date)}</p>
          </div>
          <p className="text-[15px] font-semibold tabular-nums shrink-0">{money(e.amount)}</p>
          <div className="flex items-center shrink-0 -mr-2">
            <IconButton
              icon={e.is_fixed ? PinOff : Pin}
              label={e.is_fixed ? "Quitar de gastos fijos" : "Marcar como gasto fijo"}
              active={e.is_fixed}
              onClick={() => onToggle(e)}
            />
            <IconButton icon={Trash2} label="Eliminar gasto" onClick={() => onDelete(e)} />
          </div>
        </ListRow>
      ))}
    </ListCard>
  );
}
