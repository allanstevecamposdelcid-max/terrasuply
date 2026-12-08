"use client";

import { useState } from "react";
import { Trash2, Printer, Wrench, Calendar } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { rows, useAsyncData } from "@/lib/hooks";
import { failed, toast } from "@/lib/feedback";
import { money } from "@/lib/format";
import Modal, { ModalActions } from "@/components/ui/Modal";
import Field, { MoneyInput } from "@/components/ui/Field";
import { IconButton } from "@/components/ui/Button";
import QtyStepper from "@/components/ui/QtyStepper";
import ProductPicker from "@/components/ProductPicker";
import type { Sale } from "./types";

/* =====================
   EDITAR VENTA
   Cambiar cantidades/precios, agregar o quitar productos, y editar
   DTF, otros insumos y fecha de entrega de una venta ya guardada.
===================== */

type CatalogProduct = {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  min_stock: number;
  price: number;
  cost: number;
  active: boolean;
  image_url?: string | null;
};

let keySeq = 0;
/** Clave única para filas nuevas del carrito (solo para React). */
function newItemKey(productId: string): string {
  keySeq += 1;
  return `new-${productId}-${keySeq}`;
}

type EditItem = {
  key: string;
  product_id: string | null;
  product_name: string;
  unit_price: number | "";
  unit_cost: number;
  qty: number | "";
  image_url: string | null;
  originalQty: number;
};

const NO_PRODUCTS: CatalogProduct[] = [];

// Trae también los inactivos: se necesitan para calcular el stock
// disponible de productos ya vendidos en esta venta, aunque el
// buscador solo ofrezca los activos.
async function fetchCatalog() {
  return rows<CatalogProduct>(
    await supabase.from("products").select("*").order("name")
  );
}

export default function EditSaleModal({
  sale,
  onClose,
  onSaved,
}: {
  sale: Sale;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { data: products } = useAsyncData(fetchCatalog, [], NO_PRODUCTS);
  const [items, setItems] = useState<EditItem[]>(() =>
    sale.sale_items.map((i, idx) => ({
      key: i.id || `orig-${idx}`,
      product_id: i.product_id,
      product_name: i.product_name,
      unit_price: i.unit_price,
      unit_cost: i.unit_cost,
      qty: i.qty,
      image_url: i.image_url,
      originalQty: i.qty,
    }))
  );
  const [dtfCost, setDtfCost] = useState<number | "">(sale.dtf_cost ?? "");
  const [otherSuppliesCost, setOtherSuppliesCost] = useState<number | "">(sale.other_supplies_cost || "");
  const [deliveryDate, setDeliveryDate] = useState(sale.delivery_date ?? "");
  const [saving, setSaving] = useState(false);

  /** Stock disponible = stock actual + lo que esta venta ya tenía reservado. */
  function availableStock(it: EditItem): number | null {
    if (!it.product_id) return null;
    const p = products.find((p) => p.id === it.product_id);
    return p ? p.stock + it.originalQty : null;
  }

  function addProduct(p: CatalogProduct) {
    setItems((prev) => {
      if (prev.some((i) => i.product_id === p.id)) {
        return prev.map((i) => (i.product_id === p.id ? { ...i, qty: Number(i.qty || 0) + 1 } : i));
      }
      return [
        ...prev,
        {
          key: newItemKey(p.id),
          product_id: p.id,
          product_name: p.name,
          unit_price: p.price,
          unit_cost: p.cost,
          qty: 1,
          image_url: null,
          originalQty: 0,
        },
      ];
    });
  }

  const patch = (key: string, data: Partial<EditItem>) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...data } : i)));

  const total = items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.unit_price || 0), 0);

  async function save() {
    if (saving) return;
    if (items.length === 0) {
      toast.error("La venta debe tener al menos un producto");
      return;
    }
    const invalida = items.find((i) => Number(i.qty || 0) < 1);
    if (invalida) {
      toast.error(`“${invalida.product_name}” necesita una cantidad de al menos 1`);
      return;
    }
    for (const it of items) {
      const available = availableStock(it);
      if (available !== null && Number(it.qty) > available) {
        toast.error(`“${it.product_name}” excede el stock disponible (${available})`);
        return;
      }
    }

    setSaving(true);

    const { error: itemsError } = await supabase.rpc("update_sale_items", {
      p_sale_id: sale.id,
      p_items: items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        qty: Number(i.qty),
        unit_price: Number(i.unit_price || 0),
        unit_cost: i.unit_cost,
        image_url: i.image_url,
      })),
    });

    if (failed(itemsError)) {
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("sales")
      .update({
        dtf_cost: dtfCost === "" ? null : dtfCost,
        other_supplies_cost: otherSuppliesCost || 0,
        delivery_date: deliveryDate || null,
      })
      .eq("id", sale.id);

    setSaving(false);
    if (failed(error)) return;
    toast.success(`Venta #${sale.order_number} actualizada`);
    onSaved();
  }

  return (
    <Modal
      title="Editar venta"
      subtitle={`${sale.customer_name} · #${sale.order_number}`}
      onClose={onClose}
      onSubmit={save}
      size="lg"
      footer={
        <div className="space-y-3">
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{money(total)}</span>
          </div>
          <ModalActions onCancel={onClose} busy={saving} confirmLabel="Guardar cambios" />
        </div>
      }
    >
      <Field label="Agregar producto">
        <ProductPicker products={products.filter((p) => p.active)} onSelect={addProduct} />
      </Field>

      <div className="space-y-2">
        {items.length === 0 && <p className="text-xs text-muted">Esta venta no tiene productos.</p>}
        {items.map((it) => {
          const available = availableStock(it);
          const excedido = available !== null && Number(it.qty) > available;
          return (
            <div key={it.key} className="card-soft p-3 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold leading-snug line-clamp-2">{it.product_name}</p>
                  {available !== null && <p className="text-xs text-muted mt-0.5">Disp. {available}</p>}
                </div>
                <IconButton
                  icon={Trash2}
                  label="Quitar producto"
                  className="-mr-1 -mt-1 shrink-0"
                  onClick={() => setItems((prev) => prev.filter((i) => i.key !== it.key))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Precio">
                  <MoneyInput value={it.unit_price} onChange={(v) => patch(it.key, { unit_price: v })} />
                </Field>
                <Field label="Cantidad" error={excedido ? `Máximo ${available}` : undefined}>
                  <QtyStepper
                    value={it.qty}
                    max={available}
                    invalid={excedido}
                    onChange={(v) => patch(it.key, { qty: v })}
                  />
                </Field>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="Costo DTF" icon={<Printer size={12} />}>
          <MoneyInput value={dtfCost} onChange={setDtfCost} placeholder="Sin registrar" />
        </Field>
        <Field label="Otros insumos" icon={<Wrench size={12} />}>
          <MoneyInput value={otherSuppliesCost} onChange={setOtherSuppliesCost} />
        </Field>
        <Field label="Fecha de entrega" icon={<Calendar size={12} />}>
          <input type="date" className="w-full" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
