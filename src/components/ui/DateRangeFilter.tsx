"use client";

import type { DateRange } from "@/lib/useDateRange";
import SegmentedControl from "./SegmentedControl";

/**
 * Filtro de fechas con atajos. Se usa con el hook `useDateRange` en
 * Inicio, Caja y el reporte de proveedor, así se ve igual en todos.
 * `stacked` lo deja siempre en columna (para modales angostos).
 */
export default function DateRangeFilter({ range, stacked = false }: { range: DateRange; stacked?: boolean }) {
  const presetValue = range.preset === "custom" ? ("custom" as const) : range.preset;

  return (
    <div className={`flex flex-col gap-3 ${stacked ? "" : "lg:flex-row lg:items-end"}`}>
      <SegmentedControl
        value={presetValue}
        className={stacked ? "w-full [&>button]:flex-1" : ""}
        onChange={(v) => {
          if (v === "today") range.setToday();
          else if (v === "7d") range.setLast7Days();
          else if (v === "month") range.setThisMonth();
          else if (v === "all") range.clear();
        }}
        options={[
          { value: "today", label: "Hoy" },
          { value: "7d", label: "7 días" },
          { value: "month", label: "Este mes" },
          { value: "all", label: "Todo" },
        ]}
      />

      <div className={`grid grid-cols-2 gap-2 ${stacked ? "" : "lg:ml-auto"}`}>
        <label className="flex flex-col gap-1 min-w-0">
          <span className="text-[12px] font-medium text-muted">Desde</span>
          <input
            type="date"
            className={`w-full ${stacked ? "" : "lg:w-40"}`}
            value={range.from}
            max={range.to || undefined}
            onChange={(e) => range.setFrom(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 min-w-0">
          <span className="text-[12px] font-medium text-muted">Hasta</span>
          <input
            type="date"
            className={`w-full ${stacked ? "" : "lg:w-40"}`}
            value={range.to}
            min={range.from || undefined}
            onChange={(e) => range.setTo(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
