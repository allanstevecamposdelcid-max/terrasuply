"use client";

import { useState } from "react";
import {
  ChevronDown,
  Trash2,
  RefreshCw,
  Phone,
  MapPin,
  Calendar,
  Wallet,
  ImageOff,
  Banknote,
  Check,
  X,
  FileText,
  Package,
  Pencil,
  AlertTriangle,
  Link2,
  Mail,
  MessageCircle,
} from "lucide-react";
import { money, formatDate, formatShortDate, plural } from "@/lib/format";
import { saleProfit, saldoPendiente, isOverdue, STATUS_LABEL } from "@/lib/finance";
import { trackingUrl, trackingMessage, waLink } from "@/lib/whatsapp";
import { copyText } from "@/lib/clipboard";
import { toast } from "@/lib/feedback";
import { MiniStat } from "@/components/ui/StatCard";
import { MoneyInput } from "@/components/ui/Field";
import Button, { IconButton } from "@/components/ui/Button";
import type { Sale } from "./types";

export default function SaleCard({
  sale: s,
  today,
  onToggleStatus,
  onEdit,
  onDelete,
  onPay,
}: {
  sale: Sale;
  /** Fecha local de hoy (YYYY-MM-DD), para marcar atrasados. */
  today: string;
  onToggleStatus: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPay: (amount: number) => Promise<boolean>;
}) {
  const [itemsOpen, setItemsOpen] = useState(false);
  const [descOpen, setDescOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [payBusy, setPayBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const profit = saleProfit(s);
  const saldo = saldoPendiente(s);
  const tieneAnticipo = (s.advance_payment || 0) > 0;
  const finalizado = s.status === "enviado";
  const atrasado = isOverdue(s, today);
  const statCount = 2 + (tieneAnticipo ? 1 : 0) + (saldo > 0 ? 1 : 0);
  const wa = waLink(s.customer_phone, trackingMessage(s.customer_name, s.order_number));
  const payValid = Number(payAmount) > 0;

  async function copyLink() {
    const url = trackingUrl(s.order_number);
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success(`Enlace de seguimiento del #${s.order_number} copiado`);
    } else {
      toast.error(`No se pudo copiar. Enlace: ${url}`, { duration: 10000 });
    }
  }

  async function confirmPay() {
    if (!payValid || payBusy) return;
    setPayBusy(true);
    const ok = await onPay(Number(payAmount));
    setPayBusy(false);
    if (ok) {
      setPaying(false);
      setPayAmount("");
    }
  }

  return (
    <article className="card overflow-hidden">
      {/* ── Encabezado ── */}
      <div className="pl-5 pr-3 pt-4 pb-3 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-[17px] leading-tight truncate">{s.customer_name}</p>
            <span className="text-[13px] font-medium text-muted">#{s.order_number}</span>
            {atrasado && (
              <span className="pill pill-strong">
                <AlertTriangle size={10} /> Atrasado
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-muted">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {formatDate(s.created_at)}
            </span>
            {s.delivery_date && (
              <span className={`flex items-center gap-1 ${atrasado ? "text-fg font-semibold" : ""}`}>
                <Calendar size={11} />
                Entrega {formatShortDate(s.delivery_date)}
              </span>
            )}
            {s.customer_phone && (
              <a href={`tel:${s.customer_phone}`} className="flex items-center gap-1 hover:text-fg">
                <Phone size={11} />
                {s.customer_phone}
              </a>
            )}
            {s.customer_address && (
              <span className="flex items-center gap-1 min-w-0">
                <MapPin size={11} className="shrink-0" />
                <span className="truncate max-w-[180px]">{s.customer_address}</span>
              </span>
            )}
            {s.customer_email && (
              <span className="flex items-center gap-1 min-w-0">
                <Mail size={11} className="shrink-0" />
                <span className="truncate max-w-[180px]">{s.customer_email}</span>
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onToggleStatus}
          title="Cambiar estado"
          className={`pill py-1 px-2.5 shrink-0 transition hover:brightness-110 ${finalizado ? "" : "pill-accent"}`}
        >
          {finalizado ? <Check size={11} /> : <RefreshCw size={10} />}
          {STATUS_LABEL[s.status]}
        </button>
      </div>

      {/* ── Cuerpo ── */}
      <div className="pl-5 pr-4 pb-3 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <MiniStat label="Total" value={money(s.total)} />
          {tieneAnticipo && (
            <MiniStat label="Cobrado" value={money(s.advance_payment)} icon={<Wallet size={10} />} />
          )}
          {saldo > 0 && <MiniStat label="Saldo" value={money(saldo)} />}
          <MiniStat
            label="Ganancia"
            value={money(profit)}
            gated
            // En móvil (2 columnas), si queda sola en su fila ocupa todo el ancho.
            className={statCount % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}
          />
        </div>

        {/* Cobrar saldo */}
        {saldo > 0 &&
          (paying ? (
            <form
              noValidate
              className="card-soft p-3 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                confirmPay();
              }}
            >
              <p className="text-xs text-muted">Monto recibido (saldo {money(saldo)})</p>
              <div className="flex items-center gap-2">
                <MoneyInput
                  value={payAmount}
                  onChange={setPayAmount}
                  max={saldo}
                  autoFocus
                  enterKeyHint="done"
                  className="flex-1 min-w-0"
                />
                <Button type="submit" variant="primary" icon={Check} loading={payBusy} disabled={!payValid}>
                  Cobrar
                </Button>
                <IconButton icon={X} label="Cancelar cobro" onClick={() => setPaying(false)} />
              </div>
            </form>
          ) : (
            <Button
              full
              icon={Banknote}
              onClick={() => {
                setPayAmount(saldo);
                setPaying(true);
              }}
            >
              Cobrar saldo ({money(saldo)})
            </Button>
          ))}

        {/* Descripción */}
        {descOpen && s.description && (
          <p className="text-sm text-muted whitespace-pre-wrap leading-relaxed card-soft px-3 py-2.5">
            {s.description}
          </p>
        )}

        {/* Productos */}
        {itemsOpen && (
          <div className="space-y-3 pt-1">
            {s.sale_items.length === 0 && (
              <p className="text-xs text-muted">Pedido sin productos todavía. Agrégalos con “Editar”.</p>
            )}
            {s.sale_items.map((i) => (
              <div key={i.id} className="flex items-center gap-3">
                {i.image_url ? (
                  <a href={i.image_url} target="_blank" rel="noopener noreferrer" className="shrink-0" title="Ver diseño">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={i.image_url}
                      alt={i.product_name}
                      className="w-20 h-20 rounded-xl object-cover border hover:opacity-90 transition"
                    />
                  </a>
                ) : (
                  <div className="w-20 h-20 rounded-xl border border-dashed flex items-center justify-center text-muted shrink-0">
                    <ImageOff size={18} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{i.product_name}</p>
                  <p className="text-xs text-muted tabular-nums">
                    {i.qty} × {money(i.unit_price)} ={" "}
                    <span className="font-semibold text-fg">{money(i.qty * i.unit_price)}</span>
                  </p>
                </div>
              </div>
            ))}
            <div className="text-xs space-y-0.5">
              {s.dtf_cost === null ? (
                <p className="flex items-center gap-1 text-accent font-semibold">
                  <AlertTriangle size={11} /> DTF sin registrar
                </p>
              ) : (
                s.dtf_cost > 0 && <p className="text-muted">Costo DTF: − {money(s.dtf_cost)}</p>
              )}
              {s.other_supplies_cost > 0 && (
                <p className="text-muted">Otros insumos: − {money(s.other_supplies_cost)}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Pie: toggles + acciones ── */}
      <div className="pl-3 pr-2 py-1.5 border-t flex items-center gap-1">
        <button
          onClick={() => setItemsOpen((v) => !v)}
          className={`btn btn-ghost btn-sm ${itemsOpen ? "text-accent" : "text-muted"}`}
        >
          <Package size={14} />
          {plural(s.sale_items.length, "producto")}
          <ChevronDown size={13} className={`transition-transform ${itemsOpen ? "rotate-180" : ""}`} />
        </button>
        {s.description && (
          <button
            onClick={() => setDescOpen((v) => !v)}
            className={`btn btn-ghost btn-sm ${descOpen ? "text-accent" : "text-muted"}`}
          >
            <FileText size={14} />
            <span className="hidden sm:inline">Descripción</span>
          </button>
        )}

        <div className="ml-auto flex items-center">
          {wa && <IconButton icon={MessageCircle} label="Enviar seguimiento por WhatsApp" href={wa} size={16} />}
          <IconButton
            icon={copied ? Check : Link2}
            label="Copiar enlace de seguimiento"
            active={copied}
            onClick={copyLink}
            size={16}
          />
          <IconButton icon={Pencil} label="Editar venta" onClick={onEdit} />
          <IconButton icon={Trash2} label="Eliminar venta" onClick={onDelete} />
        </div>
      </div>
    </article>
  );
}
