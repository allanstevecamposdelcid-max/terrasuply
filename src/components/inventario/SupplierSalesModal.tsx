"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { isoToLocalDateStr } from "@/lib/date";
import { money, plural } from "@/lib/format";
import { fetchSuppliers } from "@/lib/suppliers";
import { useAsyncData, rows } from "@/lib/hooks";
import { useDateRange } from "@/lib/useDateRange";
import Modal, { ModalActions } from "@/components/ui/Modal";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import Field from "@/components/ui/Field";

/* =====================
   VENTA DE PROVEEDOR
   Suma el costo (qty × costo unitario al momento de la venta)
   de todo lo vendido de los productos de un proveedor.
===================== */

type Line = { product_id: string; product_name: string; qty: number; subtotal: number };

type SaleItemWithDate = {
  product_id: string;
  qty: number;
  unit_cost: number;
  sales: { created_at: string } | null;
};

const NO_LINES: Line[] = [];
const NO_SUPPLIERS: string[] = [];

async function fetchSupplierReport(supplier: string, from: string, to: string): Promise<Line[]> {
  if (!supplier) return [];

  const prods = rows<{ id: string; name: string }>(
    await supabase.from("products").select("id,name").eq("supplier", supplier)
  );
  if (prods.length === 0) return [];

  const items = rows<SaleItemWithDate>(
    await supabase
      .from("sale_items")
      .select("product_id,qty,unit_cost,sales(created_at)")
      .in(
        "product_id",
        prods.map((p) => p.id)
      )
  );

  const nameById = new Map(prods.map((p) => [p.id, p.name]));
  const byProduct = new Map<string, { qty: number; subtotal: number }>();

  for (const i of items) {
    const saleDate = i.sales?.created_at;
    if (!saleDate) continue;
    const d = isoToLocalDateStr(saleDate);
    if ((from && d < from) || (to && d > to)) continue;
    const prev = byProduct.get(i.product_id) || { qty: 0, subtotal: 0 };
    byProduct.set(i.product_id, {
      qty: prev.qty + i.qty,
      subtotal: prev.subtotal + i.qty * i.unit_cost,
    });
  }

  return Array.from(byProduct.entries())
    .map(([product_id, v]) => ({ product_id, product_name: nameById.get(product_id) || "—", ...v }))
    .sort((a, b) => b.subtotal - a.subtotal);
}

export default function SupplierSalesModal({
  initialSupplier,
  onClose,
}: {
  initialSupplier: string;
  onClose: () => void;
}) {
  const [supplier, setSupplier] = useState(initialSupplier);
  const range = useDateRange("all");
  const { from, to } = range;

  const { data: suppliers } = useAsyncData(fetchSuppliers, [], NO_SUPPLIERS);
  const report = useAsyncData(
    () => fetchSupplierReport(supplier, from, to),
    [supplier, from, to],
    NO_LINES
  );
  const lines = report.data;
  const busy = report.loading || report.updating;

  const total = lines.reduce((s, l) => s + l.subtotal, 0);
  const units = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <Modal
      title="Venta de proveedor"
      subtitle="Costo de lo vendido por proveedor"
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} cancelLabel="Cerrar" />}
    >
      <Field label="Proveedor">
        <select className="w-full" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
          <option value="">Selecciona un proveedor…</option>
          {suppliers.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Field>

      <DateRangeFilter range={range} stacked />

      {!supplier ? (
        <p className="text-sm text-muted text-center py-4">Elige un proveedor para ver el reporte.</p>
      ) : busy ? (
        <div className="space-y-2" aria-busy="true" aria-label="Calculando">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card-soft h-14 animate-pulse" />
          ))}
        </div>
      ) : lines.length === 0 ? (
        <p className="text-sm text-muted text-center py-4">
          Este proveedor no tiene ventas en el periodo seleccionado.
        </p>
      ) : (
        <div className="card-soft">
          <ul className="px-3.5">
            {lines.map((l) => (
              <li
                key={l.product_id}
                className="flex items-center justify-between gap-3 py-2.5 border-t first:border-t-0 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{l.product_name}</p>
                  <p className="text-xs text-muted">
                    {plural(l.qty, "unidad", "unidades")} · {money(l.subtotal / l.qty)} c/u
                  </p>
                </div>
                <p className="font-semibold tabular-nums shrink-0">{money(l.subtotal)}</p>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between px-3.5 py-3 border-t font-bold">
            <span>
              Total <span className="text-xs font-normal text-muted">· {plural(units, "unidad", "unidades")}</span>
            </span>
            <span className="tabular-nums">{money(total)}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}
