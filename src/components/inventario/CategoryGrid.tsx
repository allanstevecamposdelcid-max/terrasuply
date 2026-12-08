"use client";

import { Package, ChevronRight } from "lucide-react";
import { plural } from "@/lib/format";
import { stockLevel, type StockLevel } from "@/lib/stock";
import type { CategoryGroup } from "@/lib/catalog";
import type { Product } from "./types";

/**
 * Portada de Inventario: una tarjeta por categoría con sus fotos, cuántos
 * productos tiene y si alguno necesita reabastecerse. Así la pantalla no
 * muestra todo el inventario de una vez.
 */
export default function CategoryGrid({
  groups,
  onSelect,
}: {
  groups: CategoryGroup<Product>[];
  onSelect: (name: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
      {groups.map((g) => (
        <button
          key={g.name}
          type="button"
          onClick={() => onSelect(g.name)}
          className="card p-2.5 md:p-3 text-left flex flex-col min-w-0 transition hover:bg-active active:scale-[0.98]"
        >
          <Cover group={g} />
          <div className="px-1 pt-2.5 pb-0.5 min-w-0">
            <p className="flex items-center gap-1 text-[15px] font-semibold leading-tight">
              <span className="truncate">{g.name}</span>
              <ChevronRight size={15} className="text-faint shrink-0" />
            </p>
            <p className="text-[13px] text-muted mt-0.5">{plural(g.items.length, "producto")}</p>
            {g.alerts > 0 && (
              <p className="mt-2">
                {g.agotados > 0 ? (
                  <span className="pill pill-strong">{plural(g.agotados, "agotado")}</span>
                ) : (
                  <span className="pill pill-accent">{g.alerts} por reabastecer</span>
                )}
              </p>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

/** Punto de estado con la paleta de la app: blanco agotado, azul bajo, gris normal. */
const DOT: Record<StockLevel, string> = { agotado: "bg-fg", bajo: "bg-accent", ok: "bg-faint" };

/**
 * Mosaico con hasta 4 fotos. Sin fotos, una vista previa de los primeros
 * productos con su estado de stock, en vez de un recuadro vacío.
 */
function Cover({ group }: { group: CategoryGroup<Product> }) {
  const { images, items } = group;
  if (images.length === 0) {
    const shown = items.slice(0, 3);
    const rest = items.length - shown.length;
    return (
      <div className="aspect-[4/3] rounded-[12px] bg-fill px-3 flex flex-col justify-center gap-2 min-w-0 overflow-hidden">
        {shown.map((p) => (
          <span key={p.id} className="flex items-center gap-2 min-w-0 text-[13px] leading-tight text-muted">
            <span aria-hidden className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT[stockLevel(p)]}`} />
            <span className="truncate">{p.name}</span>
          </span>
        ))}
        {rest > 0 && (
          <span className="flex items-center gap-2 text-[12px] text-faint">
            <Package aria-hidden size={12} className="shrink-0 -ml-[3px]" />+{rest} más
          </span>
        )}
      </div>
    );
  }
  if (images.length === 1) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={images[0]} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-[12px] object-cover bg-fill" />
    );
  }
  const cells = [...images, ...Array(4 - images.length).fill(null)].slice(0, 4) as (string | null)[];
  return (
    <div className="aspect-[4/3] rounded-[12px] overflow-hidden grid grid-cols-2 grid-rows-2 gap-0.5 bg-surface">
      {cells.map((src, i) =>
        src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={src} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover bg-fill" />
        ) : (
          <span key={i} className="bg-fill" />
        )
      )}
    </div>
  );
}
