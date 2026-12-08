"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { suggestedRestock } from "@/lib/stock";
import { failed, toast } from "@/lib/feedback";
import { plural } from "@/lib/format";
import Modal, { ModalActions } from "@/components/ui/Modal";
import { StockBadge } from "@/components/ui/StockBadge";
import QtyStepper from "@/components/ui/QtyStepper";
import type { Product } from "./types";

const QUICK = [5, 10, 12, 24];

/**
 * Reabastecer: suma unidades al stock sin abrir todo el formulario
 * del producto. Sugiere lo necesario para superar el mínimo.
 */
export default function RestockModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [qty, setQty] = useState<number | "">(() => Math.max(suggestedRestock(product), 1));
  const [saving, setSaving] = useState(false);
  const n = Number(qty || 0);

  async function save() {
    if (n <= 0 || saving) return;
    setSaving(true);

    // Leer el stock actual justo antes de sumar, por si cambió por una venta.
    const { data, error: readError } = await supabase
      .from("products")
      .select("stock")
      .eq("id", product.id)
      .single();

    if (failed(readError)) {
      setSaving(false);
      return;
    }

    const nuevo = Number(data?.stock || 0) + n;
    const { error } = await supabase.from("products").update({ stock: nuevo }).eq("id", product.id);

    setSaving(false);
    if (failed(error)) return;
    toast.success(`+${plural(n, "unidad", "unidades")} · “${product.name}” queda en ${nuevo}`);
    onSaved();
  }

  return (
    <Modal
      title="Reabastecer"
      subtitle={product.name}
      onClose={onClose}
      onSubmit={save}
      size="sm"
      footer={
        <ModalActions onCancel={onClose} busy={saving} disabled={n <= 0} confirmLabel={`Agregar ${n}`} />
      }
    >
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">Stock actual</span>
        <span className="flex items-center gap-2">
          <span className="font-semibold tabular-nums">{product.stock}</span>
          <StockBadge product={product} />
        </span>
      </div>

      <QtyStepper value={qty} onChange={setQty} size="lg" label="Unidades a agregar" autoFocus />

      <div className="grid grid-cols-4 gap-2">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setQty(q)}
            aria-pressed={n === q}
            className={`btn btn-sm px-0 ${n === q ? "btn-primary" : "btn-soft"}`}
          >
            {q}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted">
        Quedará en <span className="font-semibold text-fg">{product.stock + n}</span> unidades
        (mínimo {product.min_stock}).
      </p>
    </Modal>
  );
}
