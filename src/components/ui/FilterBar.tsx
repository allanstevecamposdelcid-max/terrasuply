"use client";

import SearchInput from "./SearchInput";

/**
 * Barra de búsqueda + filtros, igual en todas las listas (Ventas,
 * Inventario). Con filtros activos muestra cuántos resultados hay y un
 * botón para limpiarlos.
 */
export default function FilterBar({
  search,
  children,
  active = false,
  summary,
  onClear,
}: {
  search: { value: string; onChange: (v: string) => void; placeholder: string };
  /** Filtros (SegmentedControl, etc.). */
  children?: React.ReactNode;
  /** ¿Hay búsqueda o filtro aplicado? */
  active?: boolean;
  /** Ej. "12 de 131 ventas". */
  summary?: React.ReactNode;
  onClear?: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
        <SearchInput {...search} className="flex-1 lg:max-w-sm" />
        {children}
      </div>

      {active && (
        <div className="flex items-center justify-between gap-3 px-1 min-h-7 text-[13px]" aria-live="polite">
          <span className="text-muted tabular-nums">{summary}</span>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="font-semibold text-accent px-2 py-1 -mr-2 rounded-full hover:bg-fill transition"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}
