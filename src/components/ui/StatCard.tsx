"use client";

import { ProfitValue } from "@/components/ProfitGate";

/**
 * Tarjeta de métrica (Inicio, Caja): etiqueta en mayúsculas y la cifra
 * grande en blanco. Con `gated` el valor queda oculto detrás del PIN.
 */
export default function StatCard({
  label,
  value,
  icon,
  valueClass = "",
  gated = false,
  hint,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  valueClass?: string;
  gated?: boolean;
  hint?: React.ReactNode;
}) {
  const cls = `text-[24px] md:text-[28px] font-bold tracking-tight tabular-nums leading-tight ${valueClass}`;

  return (
    <div className="card p-4 md:p-5 flex flex-col gap-2 min-w-0 h-full">
      <div className="eyebrow flex items-center gap-1.5 min-w-0">
        {icon && <span className="text-accent shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
      </div>
      {gated ? <ProfitValue value={value} className={cls} /> : <p className={cls}>{value}</p>}
      {hint && <div className="text-[12px] text-muted">{hint}</div>}
    </div>
  );
}

/** Mini métrica dentro de una tarjeta (ej. totales de una venta). */
export function MiniStat({
  label,
  value,
  icon,
  valueClass = "",
  gated = false,
  className = "",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  valueClass?: string;
  gated?: boolean;
  className?: string;
}) {
  const cls = `font-semibold text-[15px] tabular-nums ${valueClass}`;
  return (
    <div className={`card-soft px-3 py-2 min-w-0 ${className}`}>
      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.02em] text-muted mb-0.5">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      {gated ? <ProfitValue value={value} className={cls} /> : <p className={cls}>{value}</p>}
    </div>
  );
}
