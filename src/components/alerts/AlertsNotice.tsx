"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Boxes, CalendarClock, Printer, ShieldCheck } from "lucide-react";
import Modal, { ModalActions } from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Tile from "@/components/ui/Tile";
import { plural } from "@/lib/format";
import type { AlertSummary } from "@/lib/alerts";

type Row = {
  key: string;
  icon: React.ReactNode;
  title: string;
  detail: string;
  /** Lista ya filtrada con lo que hay que revisar. */
  href: Route;
};

function rowsFor(s: AlertSummary): Row[] {
  const list: Row[] = [];
  if (s.atrasados > 0) {
    list.push({
      key: "atrasados",
      icon: <CalendarClock size={18} />,
      title: s.atrasados === 1 ? "1 pedido atrasado" : `${s.atrasados} pedidos atrasados`,
      detail: `El más atrasado lleva ${s.diasMax === 1 ? "1 día" : `${s.diasMax} días`}`,
      href: "/ventas?filtro=atrasado" as Route,
    });
  }
  if (s.stock > 0) {
    const porAgotarse = s.stock - s.agotados;
    list.push({
      key: "stock",
      icon: <Boxes size={18} />,
      title: `${plural(s.stock, "producto")} por reabastecer`,
      detail:
        s.agotados > 0
          ? `${plural(s.agotados, "agotado")}${porAgotarse > 0 ? ` · ${porAgotarse} por agotarse` : ""}`
          : "En o bajo su stock mínimo",
      href: "/inventario?filtro=alerta" as Route,
    });
  }
  if (s.sinDtf > 0) {
    list.push({
      key: "dtf",
      icon: <Printer size={18} />,
      title: s.sinDtf === 1 ? "1 venta sin costo DTF" : `${s.sinDtf} ventas sin costo DTF`,
      detail: "Llevan más de 2 días sin registrarlo",
      href: "/ventas?filtro=dtf" as Route,
    });
  }
  return list;
}

/** La notificación: un resumen con "Ver" para ir a cada lista, Aceptar o Cancelar. */
export default function AlertsNotice({ summary, onClose }: { summary: AlertSummary; onClose: () => void }) {
  const router = useRouter();
  const items = rowsFor(summary);

  function go(href: Route) {
    onClose();
    router.push(href);
  }

  return (
    <Modal
      title="Requiere atención"
      subtitle={items.length > 0 ? `${plural(summary.total, "pendiente")} por revisar` : undefined}
      onClose={onClose}
      onSubmit={onClose}
      footer={<ModalActions onCancel={onClose} confirmLabel="Aceptar" />}
    >
      {items.length === 0 ? (
        <div className="flex items-center gap-3">
          <Tile>
            <ShieldCheck size={20} />
          </Tile>
          <div>
            <p className="text-[15px] font-semibold">Todo en orden</p>
            <p className="text-[13px] text-muted">
              No hay pedidos atrasados, costos DTF pendientes ni productos con stock bajo.
            </p>
          </div>
        </div>
      ) : (
        <ul className="-my-1 divide-y divide-line-strong">
          {items.map((r) => (
            <li key={r.key} className="flex items-center gap-3 py-3">
              <Tile>{r.icon}</Tile>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-snug">{r.title}</p>
                <p className="text-[13px] text-muted">{r.detail}</p>
              </div>
              <Button size="sm" onClick={() => go(r.href)} className="shrink-0">
                Ver
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
