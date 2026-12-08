"use client";

import { useState } from "react";
import { Package, Tag, Store, Boxes, AlertTriangle, DollarSign, LayoutGrid } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { failed, toast } from "@/lib/feedback";
import { money } from "@/lib/format";
import { isMissingCatalogColumn, suggestCategory } from "@/lib/catalog";
import Modal, { ModalActions } from "@/components/ui/Modal";
import Field, { MoneyInput, NumberInput } from "@/components/ui/Field";
import Combobox from "@/components/ui/Combobox";
import ImagePicker from "./ImagePicker";
import type { Product } from "./types";

type Num = number | "";

/** Crear (sin `product`) o editar (con `product`) un producto. */
export default function ProductFormModal({
  product,
  knownSuppliers,
  knownCategories,
  initialCategory,
  catalogReady,
  onClose,
  onSaved,
}: {
  product?: Product;
  knownSuppliers: string[];
  knownCategories: string[];
  /** Al crear desde una categoría abierta, se propone esa. */
  initialCategory?: string;
  /** ¿La base de datos ya tiene las columnas de foto y categoría? */
  catalogReady: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!product;
  const [name, setName] = useState(product?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [supplier, setSupplier] = useState(product?.supplier ?? "");
  const [stock, setStock] = useState<Num>(product?.stock ?? "");
  const [minStock, setMinStock] = useState<Num>(product?.min_stock ?? 5);
  const [cost, setCost] = useState<Num>(product?.cost ?? "");
  const [price, setPrice] = useState<Num>(product?.price ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(product?.image_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Categoría: mientras no se toque, se propone una según el nombre
  // ("playera negra M" → Playeras). Al editar se respeta la guardada.
  const [categoryInput, setCategory] = useState<string | null>(
    editing ? product?.category ?? "" : initialCategory ?? null
  );
  const suggested = suggestCategory(name, knownCategories);
  const category = categoryInput ?? suggested ?? "";
  const usingSuggestion = categoryInput === null && !!suggested;

  const canSave = name.trim() !== "" && !uploading;

  const margin = Number(price || 0) - Number(cost || 0);
  const marginPct = Number(price || 0) > 0 ? (margin / Number(price)) * 100 : 0;

  async function save() {
    if (!canSave || saving) return;
    setSaving(true);

    const payload = {
      name: name.trim(),
      sku: sku.trim() || null,
      supplier: supplier.trim() || null,
      stock: Number(stock || 0),
      min_stock: Number(minStock === "" ? 5 : minStock),
      cost: Number(cost || 0),
      price: Number(price || 0),
      // Solo si la base de datos ya tiene las columnas nuevas.
      ...(catalogReady ? { category: category.trim() || null, image_url: imageUrl } : {}),
    };

    const { error } = editing
      ? await supabase.from("products").update(payload).eq("id", product!.id)
      : await supabase.from("products").insert({ ...payload, active: true });

    setSaving(false);
    if (error && isMissingCatalogColumn(error.message)) {
      toast.error("Falta activar fotos y categorías en la base de datos (ver el aviso en Inventario)");
      return;
    }
    if (failed(error)) return;
    toast.success(editing ? `“${payload.name}” actualizado` : `“${payload.name}” creado`);
    onSaved();
  }

  return (
    <Modal
      title={editing ? "Editar producto" : "Nuevo producto"}
      onClose={onClose}
      onSubmit={save}
      footer={
        <ModalActions
          onCancel={onClose}
          busy={saving}
          disabled={!canSave}
          confirmLabel={editing ? "Guardar cambios" : "Crear producto"}
        />
      }
    >
      {catalogReady && <ImagePicker value={imageUrl} onChange={setImageUrl} onBusyChange={setUploading} />}

      <Field label="Nombre" icon={<Package size={12} />}>
        <input
          className="w-full"
          placeholder="Ej: Playera oversize negra M"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!editing}
        />
      </Field>

      {catalogReady && (
        <Field
          label="Categoría"
          icon={<LayoutGrid size={12} />}
          hint={usingSuggestion ? "Sugerida por el nombre. Puedes cambiarla." : "Agrupa los productos en Inventario."}
        >
          <Combobox
            value={category}
            onChange={setCategory}
            options={knownCategories}
            getKey={(c) => c}
            getLabel={(c) => c}
            placeholder="Ej: Playeras, Sudaderos…"
          />
        </Field>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Código SKU" icon={<Tag size={12} />}>
          <input
            className="w-full"
            placeholder="Opcional"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
        </Field>
        <Field label="Proveedor / tienda" icon={<Store size={12} />}>
          <Combobox
            value={supplier}
            onChange={setSupplier}
            options={knownSuppliers}
            getKey={(s) => s}
            getLabel={(s) => s}
            placeholder="Opcional"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Stock" icon={<Boxes size={12} />}>
          <NumberInput value={stock} onChange={setStock} min={0} inputMode="numeric" placeholder="0" />
        </Field>
        <Field
          label="Stock mínimo"
          icon={<AlertTriangle size={12} />}
          hint="Alerta cuando llegue a este número"
        >
          <NumberInput value={minStock} onChange={setMinStock} min={0} inputMode="numeric" />
        </Field>
        <Field label="Costo" icon={<DollarSign size={12} />}>
          <MoneyInput value={cost} onChange={setCost} />
        </Field>
        <Field label="Precio de venta" icon={<DollarSign size={12} />}>
          <MoneyInput value={price} onChange={setPrice} />
        </Field>
      </div>

      {Number(price || 0) > 0 && (
        <div className="card-soft px-3 py-2.5 flex items-center justify-between text-sm">
          <span className="text-muted">Margen por unidad</span>
          <span className={`font-semibold tabular-nums ${margin >= 0 ? "text-accent" : "text-fg"}`}>
            {money(margin)} · {marginPct.toFixed(0)}%
          </span>
        </div>
      )}
    </Modal>
  );
}
