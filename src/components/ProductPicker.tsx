"use client";

import { useState } from "react";
import { Package } from "lucide-react";
import { money } from "@/lib/format";
import { StockBadge } from "@/components/ui/StockBadge";
import { useDropdown } from "@/components/ui/useDropdown";
import ProductThumb from "@/components/inventario/ProductThumb";

export type PickerProduct = {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  min_stock?: number;
  price: number;
  image_url?: string | null;
};

/**
 * Buscador de productos para agregar al carrito (Nueva venta y
 * Editar venta). Filtra en el navegador por nombre o SKU, se maneja
 * con flechas y Enter, y deshabilita los agotados si se pide.
 */
export default function ProductPicker<P extends PickerProduct>({
  products,
  onSelect,
  disableOutOfStock = true,
  placeholder = "Buscar producto o código…",
}: {
  products: P[];
  onSelect: (p: P) => void;
  disableOutOfStock?: boolean;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");

  const isDisabled = (p: P) => disableOutOfStock && p.stock <= 0;

  const term = q.trim().toLowerCase();
  const filtered = (
    term
      ? products.filter(
          (p) => p.name.toLowerCase().includes(term) || (p.sku ?? "").toLowerCase().includes(term)
        )
      : [...products]
  )
    // Los que se pueden vender primero; los agotados al final.
    .sort((a, b) => Number(isDisabled(a)) - Number(isDisabled(b)))
    .slice(0, 50);

  const dd = useDropdown(filtered, (p) => {
    if (isDisabled(p)) return;
    onSelect(p);
    setQ("");
  });

  return (
    <div {...dd.rootProps} className="relative scroll-mt-20">
      <div className="input-group">
        <Package size={16} className="text-muted shrink-0" />
        <input
          className="input-bare w-full"
          placeholder={placeholder}
          value={q}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => {
            setQ(e.target.value);
            dd.onType();
          }}
          {...dd.inputProps}
          onKeyDown={(e) => {
            dd.inputProps.onKeyDown(e);
            // Enter es para elegir un producto: nunca debe guardar el formulario.
            if (e.key === "Enter") e.preventDefault();
          }}
        />
      </div>

      {dd.open && (
        <div className="dropdown-panel absolute z-30 left-0 right-0 mt-1.5 max-h-64" role="listbox">
          {filtered.length === 0 ? (
            <p className="px-4 py-3 text-xs text-muted">Sin resultados</p>
          ) : (
            filtered.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={idx === dd.active}
                disabled={isDisabled(p)}
                className="dropdown-item flex items-center gap-3"
                {...dd.optionProps(idx)}
              >
                <ProductThumb src={p.image_url} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{p.name}</p>
                  <p className="text-xs text-muted truncate">
                    {p.sku ? `${p.sku} · ` : ""}
                    {money(p.price)} · Stock: {p.stock}
                  </p>
                </div>
                <StockBadge product={{ stock: p.stock, min_stock: p.min_stock ?? 0 }} compact />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
