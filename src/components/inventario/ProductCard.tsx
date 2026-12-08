"use client";

import { Pencil, Trash2, Tag, Store, PackagePlus, LayoutGrid } from "lucide-react";
import { money } from "@/lib/format";
import { stockLevel, STOCK_META } from "@/lib/stock";
import { categoryOf } from "@/lib/catalog";
import { StockBadge, StockBar } from "@/components/ui/StockBadge";
import Button, { IconButton } from "@/components/ui/Button";
import ProductThumb from "./ProductThumb";
import type { Product } from "./types";

export default function ProductCard({
  product: p,
  showCategory = false,
  onEdit,
  onDelete,
  onRestock,
  onSupplierClick,
}: {
  product: Product;
  /** En búsquedas de todo el inventario se muestra a qué categoría pertenece. */
  showCategory?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onRestock: () => void;
  onSupplierClick: (supplier: string) => void;
}) {
  const level = stockLevel(p);
  const meta = STOCK_META[level];

  return (
    <div className="card flex flex-col min-w-0">
      <div className="p-4 md:p-5 space-y-3 flex-1">
        {/* Encabezado: foto como ícono de app + nombre */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onEdit}
            className="shrink-0 rounded-[14px]"
            title={p.image_url ? "Editar producto" : "Agregar foto"}
            aria-label={p.image_url ? `Editar ${p.name}` : `Agregar foto a ${p.name}`}
          >
            <ProductThumb src={p.image_url} alt={p.name} size="lg" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[17px] font-semibold leading-tight line-clamp-2 min-w-0">{p.name}</p>
              <StockBadge product={p} hideOk />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-xs text-muted">
              {showCategory && (
                <span className="flex items-center gap-1 min-w-0">
                  <LayoutGrid size={11} className="shrink-0" />
                  <span className="truncate">{categoryOf(p)}</span>
                </span>
              )}
              {p.sku && (
                <span className="flex items-center gap-1 min-w-0">
                  <Tag size={11} className="shrink-0" />
                  <span className="truncate">{p.sku}</span>
                </span>
              )}
              {p.supplier && (
                <button
                  type="button"
                  onClick={() => onSupplierClick(p.supplier!)}
                  className="flex items-center gap-1 min-w-0 hover:text-accent transition"
                  title="Ver venta de este proveedor"
                >
                  <Store size={11} className="shrink-0" />
                  <span className="truncate underline decoration-dotted underline-offset-2">{p.supplier}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stock */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="flex items-baseline gap-1">
              <span className={`text-[28px] font-bold tabular-nums leading-none ${meta.text}`}>{p.stock}</span>
              <span className="text-xs text-muted">en stock</span>
            </span>
            <span className="text-[11px] text-muted">mín. {p.min_stock}</span>
          </div>
          <StockBar product={p} />
        </div>

        {/* Precio / costo en una línea: menos cajas, menos ruido visual */}
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-muted">Precio</span>
            <span className="font-semibold tabular-nums">{money(p.price)}</span>
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-muted">Costo</span>
            <span className="font-semibold tabular-nums">{money(p.cost)}</span>
          </span>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-1 px-3 py-2.5 border-t">
        {/* Si el stock está bien, el botón pasa a segundo plano */}
        <Button
          size="sm"
          variant={level === "ok" ? "ghost" : "soft"}
          icon={PackagePlus}
          onClick={onRestock}
          className={`flex-1 ${level === "ok" ? "text-muted" : ""}`}
        >
          Reabastecer
        </Button>
        <IconButton icon={Pencil} label="Editar producto" onClick={onEdit} />
        <IconButton icon={Trash2} label="Eliminar producto" onClick={onDelete} />
      </div>
    </div>
  );
}
