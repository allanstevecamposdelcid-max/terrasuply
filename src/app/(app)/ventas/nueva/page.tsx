"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Wallet, Trash2, ImagePlus, X, Loader2, Truck, Wrench, Calendar, ShoppingBag, Printer } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { addDaysToDateStr } from "@/lib/date";
import { rows, useAsyncData, useStoredValue, useToday, useTyping, writeStored } from "@/lib/hooks";
import { failed, toast } from "@/lib/feedback";
import { money, plural } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import Field, { AffixNumberInput, MoneyInput } from "@/components/ui/Field";
import Panel from "@/components/ui/Panel";
import Button, { IconButton } from "@/components/ui/Button";
import QtyStepper from "@/components/ui/QtyStepper";
import ProductPicker from "@/components/ProductPicker";
import CustomerFields, { type CustomerData } from "@/components/ventas/CustomerFields";

/* =====================
   TYPES
===================== */

type Product = {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  min_stock: number;
  price: number;
  cost: number;
  image_url?: string | null;
};

type CartItem = {
  product: Product;
  qty: number | "";
  unit_price: number | ""; // precio editable solo en esta venta
  image_url: string | null; // diseño del producto (URL pública)
  uploading: boolean;
};

const SALE_IMAGES_BUCKET = "sale-images";
const SHIPPING_PCT_KEY = "ts_last_shipping_pct";
const NO_PRODUCTS: Product[] = [];

/** Nombre único del archivo en Storage: marca de tiempo + producto. */
function uploadPathFor(productId: string, file: File): string {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  return `${Date.now()}-${productId}.${ext}`;
}

async function fetchProducts() {
  return rows<Product>(
    // "*": incluye la foto del producto si la base de datos ya tiene esa columna.
    await supabase.from("products").select("*").eq("active", true).order("name")
  );
}

export default function NuevaVentaPage() {
  const router = useRouter();
  const typing = useTyping();

  const { data: products } = useAsyncData(fetchProducts, [], NO_PRODUCTS, { cacheKey: "nueva-productos" });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<CustomerData>({ name: "", phone: "", address: "", email: "" });
  const [description, setDescription] = useState("");

  const [dtfCost, setDtfCost] = useState<number | "">("");
  const [otherSuppliesCost, setOtherSuppliesCost] = useState<number | "">("");
  const [advancePayment, setAdvancePayment] = useState<number | "">("");

  // Comisión de paquetería: se propone la última usada (casi siempre es la misma).
  // null = el usuario todavía no la tocó.
  const savedPct = useStoredValue(SHIPPING_PCT_KEY);
  const [shippingPctInput, setShippingPct] = useState<number | "" | null>(null);
  const shippingPct = shippingPctInput ?? (savedPct ? Number(savedPct) : "");

  // Entrega: 5 días desde hoy (fecha local) hasta que se elija otra.
  const today = useToday();
  const [deliveryInput, setDeliveryDate] = useState<string | null>(null);
  const deliveryDate = deliveryInput ?? addDaysToDateStr(today, 5);

  const [saving, setSaving] = useState(false);

  /* ===== CARRITO ===== */

  function addToCart(product: Product) {
    const found = cart.find((i) => i.product.id === product.id);
    if (found && Number(found.qty || 0) + 1 > product.stock) {
      toast.error(`Solo hay ${plural(product.stock, "unidad", "unidades")} de “${product.name}”`);
      return;
    }
    setCart((prev) =>
      found
        ? prev.map((i) => (i.product.id === product.id ? { ...i, qty: Number(i.qty || 0) + 1 } : i))
        : [...prev, { product, qty: 1, unit_price: product.price, image_url: null, uploading: false }]
    );
  }

  const patch = (productId: string, data: Partial<CartItem>) =>
    setCart((prev) => prev.map((i) => (i.product.id === productId ? { ...i, ...data } : i)));

  /* ===== IMAGEN (Supabase Storage → URL pública) ===== */

  async function uploadItemImage(productId: string, file: File) {
    const path = uploadPathFor(productId, file);
    patch(productId, { uploading: true });

    const { error } = await supabase.storage
      .from(SALE_IMAGES_BUCKET)
      .upload(path, file, { cacheControl: "3600", upsert: false });

    if (failed(error)) {
      patch(productId, { uploading: false });
      return;
    }
    const { data } = supabase.storage.from(SALE_IMAGES_BUCKET).getPublicUrl(path);
    patch(productId, { image_url: data.publicUrl, uploading: false });
  }

  /* ===== TOTALES ===== */

  const total = cart.reduce((s, i) => s + Number(i.qty || 0) * Number(i.unit_price || 0), 0);
  const anticipo = Number(advancePayment || 0);
  const pct = Number(shippingPct || 0);
  const saldoBruto = Math.max(total - anticipo, 0);
  const shippingCost = saldoBruto > 0 ? (saldoBruto * pct) / 100 : 0;
  const saldoPendiente = Math.max(saldoBruto - shippingCost, 0);
  const unidades = cart.reduce((s, i) => s + Number(i.qty || 0), 0);

  /* ===== GUARDAR ===== */

  async function saveSale() {
    if (saving) return;
    if (!customer.name.trim()) {
      toast.error("Escribe el nombre del cliente");
      return;
    }
    if (cart.length === 0) {
      toast.error("Agrega al menos un producto");
      return;
    }
    if (cart.some((i) => i.uploading)) {
      toast.error("Espera a que terminen de subirse las imágenes");
      return;
    }
    const sinCantidad = cart.find((i) => Number(i.qty || 0) < 1);
    if (sinCantidad) {
      toast.error(`“${sinCantidad.product.name}” necesita una cantidad de al menos 1`);
      return;
    }
    const excedido = cart.find((i) => Number(i.qty) > i.product.stock);
    if (excedido) {
      toast.error(`“${excedido.product.name}” excede el stock disponible (${excedido.product.stock})`);
      return;
    }

    setSaving(true);
    const { error } = await supabase.rpc("create_sale_multi", {
      p_customer_name: customer.name.trim(),
      p_customer_phone: customer.phone.trim() || null,
      p_customer_address: customer.address.trim() || null,
      p_customer_email: customer.email.trim() || null,
      p_items: cart.map((i) => ({
        product_id: i.product.id,
        product_name: i.product.name,
        qty: Number(i.qty),
        unit_price: Number(i.unit_price || 0),
        unit_cost: i.product.cost,
        image_url: i.image_url,
      })),
      p_dtf_cost: dtfCost === "" ? null : dtfCost,
      p_advance_payment: anticipo,
      p_description: description.trim() || null,
      p_shipping_cost: shippingCost || 0,
      p_other_supplies_cost: Number(otherSuppliesCost || 0),
      p_delivery_date: deliveryDate || null,
    });

    if (failed(error)) {
      setSaving(false);
      return;
    }
    writeStored(SHIPPING_PCT_KEY, String(pct));
    toast.success(`Venta de ${customer.name.trim()} guardada · ${money(total)}`);
    router.push("/ventas");
  }

  /* ===== UI ===== */

  return (
    <div className="space-y-5">
      <PageHeader title="Nueva venta" subtitle="Registra un pedido con sus productos" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        {/* ── Columna principal ── */}
        <div className="space-y-5 min-w-0">
          <Panel title="Cliente">
            <CustomerFields value={customer} onChange={setCustomer} label="Nombre" />
            <Field label="Descripción de la venta">
              <textarea
                className="w-full resize-none"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tallas, colores, instrucciones especiales… (opcional)"
              />
            </Field>
          </Panel>

          <Panel title="Productos" aside={cart.length > 0 ? plural(unidades, "unidad", "unidades") : undefined}>
            <ProductPicker products={products} onSelect={addToCart} />

            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong py-8 flex flex-col items-center gap-2 text-muted">
                <ShoppingBag size={22} className="text-accent" />
                <p className="text-[13px]">Busca y agrega productos al pedido</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((i) => {
                  const inputId = `sale-image-${i.product.id}`;
                  const excede = Number(i.qty) > i.product.stock;
                  return (
                    <div key={i.product.id} className="card-soft p-3 space-y-3">
                      <div className="flex items-start gap-3">
                        {/* Imagen del diseño */}
                        {i.image_url ? (
                          <div className="relative w-16 h-16 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={i.image_url}
                              alt={i.product.name}
                              className="w-16 h-16 rounded-xl object-cover border"
                            />
                            <button
                              type="button"
                              onClick={() => patch(i.product.id, { image_url: null })}
                              title="Quitar imagen"
                              aria-label="Quitar imagen"
                              className="absolute -top-2 -right-2 bg-fg text-page rounded-full p-1 shadow-md shadow-black/50"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor={inputId}
                            className="w-16 h-16 shrink-0 rounded-xl border border-dashed flex flex-col items-center justify-center gap-0.5 text-muted text-[10px] font-medium cursor-pointer hover:border-accent hover:text-accent transition"
                            title="Agregar foto del diseño"
                          >
                            {i.uploading ? (
                              <Loader2 size={18} className="animate-spin" />
                            ) : (
                              <>
                                <ImagePlus size={18} />
                                Foto
                              </>
                            )}
                          </label>
                        )}
                        <input
                          id={inputId}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={i.uploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) uploadItemImage(i.product.id, file);
                            e.target.value = "";
                          }}
                        />

                        <div className="min-w-0 flex-1 pt-0.5">
                          <p className="font-semibold text-[15px] leading-snug line-clamp-2">{i.product.name}</p>
                          <p className="text-xs text-muted mt-0.5">
                            Lista {money(i.product.price)} · Disp. {i.product.stock}
                          </p>
                        </div>
                        <IconButton
                          icon={Trash2}
                          label="Quitar producto"
                          className="-mr-1 -mt-1 shrink-0"
                          onClick={() => setCart((prev) => prev.filter((x) => x.product.id !== i.product.id))}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Precio">
                          <MoneyInput
                            value={i.unit_price}
                            onChange={(v) => patch(i.product.id, { unit_price: v })}
                          />
                        </Field>
                        <Field label="Cantidad" error={excede ? `Máximo ${i.product.stock}` : undefined}>
                          <QtyStepper
                            value={i.qty}
                            max={i.product.stock}
                            invalid={excede}
                            onChange={(v) => patch(i.product.id, { qty: v })}
                          />
                        </Field>
                      </div>

                      <div className="flex items-center justify-between text-[13px] border-t pt-2.5">
                        <span className="text-muted">Subtotal</span>
                        <span className="font-semibold tabular-nums">
                          {money(Number(i.qty || 0) * Number(i.unit_price || 0))}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel title="Costos, pago y entrega">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Costo DTF" icon={<Printer size={12} />} hint="Déjalo vacío si aún no tienes el costo real.">
                <MoneyInput value={dtfCost} onChange={setDtfCost} placeholder="Sin registrar" />
              </Field>
              <Field label="Otros insumos" icon={<Wrench size={12} />}>
                <MoneyInput value={otherSuppliesCost} onChange={setOtherSuppliesCost} />
              </Field>
              <Field
                label="Comisión paquetería"
                icon={<Truck size={12} />}
                hint={shippingCost > 0 ? `= ${money(shippingCost)} (se recuerda para la próxima venta)` : undefined}
              >
                <AffixNumberInput
                  suffix="%"
                  value={shippingPct}
                  onChange={setShippingPct}
                  min={0}
                  max={100}
                  step="1"
                  placeholder="0"
                />
              </Field>
              <Field label="Anticipo recibido" icon={<Wallet size={12} />}>
                <MoneyInput value={advancePayment} onChange={setAdvancePayment} />
              </Field>
              <Field
                label="Fecha de entrega estimada"
                icon={<Calendar size={12} />}
                hint="Por defecto 5 días. Si pasa sin finalizar, el pedido se marca como atrasado."
                className="sm:col-span-2"
              >
                <input type="date" className="w-full" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
              </Field>
            </div>
          </Panel>
        </div>

        {/* ── Resumen (fijo a la derecha en PC) ── */}
        <Panel title="Resumen" className="lg:sticky lg:top-6">
          <div className="space-y-1.5 text-sm">
            <Row label={`Productos (${unidades})`} value={money(total)} />
            {anticipo > 0 && <Row label="Anticipo" value={`− ${money(anticipo)}`} muted />}
            {saldoBruto > 0 && anticipo > 0 && <Row label="Saldo pendiente" value={money(saldoBruto)} />}
            {shippingCost > 0 && <Row label={`Comisión paquetería (${pct}%)`} value={`− ${money(shippingCost)}`} muted />}
          </div>

          <div className="border-t pt-3 flex items-end justify-between">
            <span className="text-sm text-muted">Total</span>
            <span className="text-[28px] font-bold tracking-tight tabular-nums">{money(total)}</span>
          </div>
          {saldoBruto > 0 && (
            <div className="flex justify-between text-sm font-semibold text-accent">
              <span>Por cobrar (neto)</span>
              <span className="tabular-nums">{money(saldoPendiente)}</span>
            </div>
          )}

          {/* En el celular se guarda desde la barra fija de abajo */}
          <Button
            variant="primary"
            full
            icon={Save}
            loading={saving}
            loadingText="Guardando…"
            onClick={saveSale}
            className="mt-2 max-lg:hidden"
          >
            Guardar venta
          </Button>
        </Panel>
      </div>

      {/* Barra fija para guardar en el celular: siempre a mano, sin bajar hasta el final */}
      <div
        className={`lg:hidden sticky z-30 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] transition-opacity duration-200 ${
          typing ? "opacity-0 pointer-events-none" : ""
        }`}
      >
        <div className="rounded-[18px] bg-surface/90 backdrop-blur-xl border border-line-strong shadow-2xl shadow-black/70 pl-4 pr-2 py-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.02em] text-muted">
              Total · {plural(unidades, "unidad", "unidades")}
            </p>
            <p className="text-[19px] font-bold tabular-nums leading-tight">{money(total)}</p>
          </div>
          <Button variant="primary" icon={Save} loading={saving} loadingText="Guardando…" onClick={saveSale}>
            Guardar venta
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${muted ? "text-muted" : ""}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
