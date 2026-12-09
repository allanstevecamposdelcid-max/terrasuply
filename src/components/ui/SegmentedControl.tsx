"use client";

export type Segment<T extends string> = {
  value: T;
  label: string;
  count?: number;
  /** Resalta el contador en azul (ej. atrasados, agotados). */
  highlight?: boolean;
};

/**
 * Selector de opciones estilo iOS (filtros de estado, atajos de fecha).
 * Con `gridOnMobile` se acomoda en 2 columnas en pantallas chicas
 * para que ninguna opción quede cortada.
 */
export default function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className = "",
  gridOnMobile = false,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Segment<T>[];
  className?: string;
  gridOnMobile?: boolean;
}) {
  const layout = gridOnMobile
    ? "grid grid-cols-2 w-full sm:inline-flex sm:w-auto"
    : "inline-flex max-w-full overflow-x-auto";

  return (
    <div className={`bg-fill rounded-[10px] p-[3px] gap-[2px] ${layout} ${className}`} role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-[13px] font-semibold
              whitespace-nowrap transition-all
              ${active ? "bg-tint-strong text-fg shadow-sm shadow-shade/40" : "text-muted hover:text-fg"}`}
          >
            {o.label}
            {o.count !== undefined && (
              <span
                className={`min-w-[18px] px-1 rounded-full text-[11px] leading-[18px] text-center tabular-nums
                  ${o.highlight && o.count > 0 ? "bg-accent text-white" : active ? "bg-white/15 light:bg-fill" : "bg-tint"}`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
