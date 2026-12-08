"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus, Plus, ShoppingCart, SearchX } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useAsyncData, useToday, usePaged, rows } from "@/lib/hooks";
import { confirmDialog, failed, toast } from "@/lib/feedback";
import { isOverdue, isDtfMissing, type OrderStatus } from "@/lib/finance";
import { money, plural } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FilterBar from "@/components/ui/FilterBar";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Button from "@/components/ui/Button";
import LoadMore from "@/components/ui/LoadMore";
import EmptyState, { LoadingCards } from "@/components/ui/EmptyState";
import SaleCard from "@/components/ventas/SaleCard";
import EditSaleModal from "@/components/ventas/EditSaleModal";
import ManualOrderModal from "@/components/ventas/ManualOrderModal";
import { SALE_SELECT, type Sale } from "@/components/ventas/types";

type StatusFilter = "todas" | "pendiente" | "atrasado" | "enviado";

/** Cuántas ventas se dibujan por parte (rinde mejor en móvil). */
const PAGE = 30;

const NO_SALES: Sale[] = [];

async function fetchSales() {
  return rows<Sale>(
    await supabase.from("sales").select(SALE_SELECT).order("created_at", { ascending: false })
  );
}

const TITLE = "Ventas";
const SUBTITLE = "Libro diario de pedidos";

// useSearchParams necesita un Suspense para que la página se pueda pre-generar.
export default function VentasRoute() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <PageHeader title={TITLE} subtitle={SUBTITLE} />
          <LoadingCards count={4} className="h-40" />
        </div>
      }
    >
      <VentasPage />
    </Suspense>
  );
}

function VentasPage() {
  const {
    data: sales,
    loading,
    reload: loadSales,
    setData: setSales,
  } = useAsyncData(fetchSales, [], NO_SALES, { cacheKey: "ventas" });
  const router = useRouter();
  // Filtro que llega desde los avisos: /ventas?filtro=atrasado | dtf.
  const filtroParam = useSearchParams().get("filtro") ?? "";
  const [search, setSearch] = useState("");
  const [seenParam, setSeenParam] = useState(filtroParam);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(filtroParam === "atrasado" ? "atrasado" : "todas");
  // "Sin costo DTF" no tiene botón propio: se activa desde el aviso y se
  // ve en el resumen del filtro, con "Limpiar filtros".
  const [dtfOnly, setDtfOnly] = useState(filtroParam === "dtf");

  if (filtroParam !== seenParam) {
    setSeenParam(filtroParam);
    if (filtroParam) {
      setSearch("");
      setStatusFilter(filtroParam === "atrasado" ? "atrasado" : "todas");
      setDtfOnly(filtroParam === "dtf");
    }
  }

  // Aplicado el filtro, se limpia la URL: así volver a tocar "Ver" en el
  // aviso funciona otra vez.
  useEffect(() => {
    if (filtroParam) router.replace("/ventas", { scroll: false });
  }, [filtroParam, router]);

  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [creatingManual, setCreatingManual] = useState(false);

  /* ===== FILTROS ===== */

  const today = useToday();

  const counts = useMemo(
    () => ({
      pendiente: sales.filter((s) => s.status === "pendiente").length,
      atrasado: sales.filter((s) => isOverdue(s, today)).length,
      enviado: sales.filter((s) => s.status === "enviado").length,
    }),
    [sales, today]
  );

  const filtradas = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, "");
    return sales.filter((s) => {
      if (
        q &&
        !s.customer_name.toLowerCase().includes(q) &&
        !String(s.order_number).includes(q) &&
        !(s.customer_phone ?? "").includes(q)
      )
        return false;
      if (dtfOnly && !isDtfMissing(s)) return false;
      if (statusFilter === "atrasado") return isOverdue(s, today);
      if (statusFilter !== "todas" && s.status !== statusFilter) return false;
      return true;
    });
  }, [sales, search, statusFilter, dtfOnly, today]);

  // Al cambiar la búsqueda o el filtro se vuelve a la primera parte.
  const page = usePaged(filtradas, PAGE, `${search}|${statusFilter}|${dtfOnly}`);
  const filtersActive = search.trim() !== "" || statusFilter !== "todas" || dtfOnly;

  function changeStatus(value: StatusFilter) {
    setStatusFilter(value);
    setDtfOnly(false);
  }

  function clearFilters() {
    setSearch("");
    changeStatus("todas");
  }

  /* ===== ACCIONES ===== */

  async function setStatus(sale: Sale, status: OrderStatus, undoable: boolean) {
    // Actualización optimista: el cambio se ve al instante.
    setSales((prev) => prev.map((s) => (s.id === sale.id ? { ...s, status } : s)));
    const { error } = await supabase.from("sales").update({ status }).eq("id", sale.id);
    if (failed(error)) {
      loadSales();
      return;
    }
    if (undoable) {
      toast.success(
        status === "enviado"
          ? `Pedido #${sale.order_number} finalizado`
          : `Pedido #${sale.order_number} volvió a pendiente`,
        { action: { label: "Deshacer", run: () => setStatus(sale, sale.status, false) } }
      );
    }
  }

  async function registerPayment(sale: Sale, amount: number): Promise<boolean> {
    const before = sale.advance_payment || 0;
    const nuevoAnticipo = Math.min(sale.total, before + amount);
    const { error } = await supabase.from("sales").update({ advance_payment: nuevoAnticipo }).eq("id", sale.id);
    if (failed(error)) return false;
    setSales((prev) => prev.map((s) => (s.id === sale.id ? { ...s, advance_payment: nuevoAnticipo } : s)));
    toast.success(`Cobro de ${money(nuevoAnticipo - before)} registrado · #${sale.order_number}`);
    return true;
  }

  async function deleteSale(sale: Sale) {
    const ok = await confirmDialog({
      title: `¿Eliminar la venta #${sale.order_number}?`,
      message: `${sale.customer_name} · ${money(sale.total)}. Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar",
      destructive: true,
    });
    if (!ok) return;
    await supabase.from("sale_items").delete().eq("sale_id", sale.id);
    const { error } = await supabase.from("sales").delete().eq("id", sale.id);
    if (failed(error)) {
      loadSales();
      return;
    }
    setSales((prev) => prev.filter((s) => s.id !== sale.id));
    toast.success(`Venta #${sale.order_number} eliminada`);
  }

  /* ===== UI ===== */

  return (
    <div className="space-y-5">
      <PageHeader
        title={TITLE}
        subtitle={SUBTITLE}
        actions={
          <>
            <Button
              size="sm"
              icon={UserPlus}
              compact
              onClick={() => setCreatingManual(true)}
              title="Crear un pedido solo para seguimiento, sin productos todavía"
            >
              Pedido manual
            </Button>
            <Button href="/ventas/nueva" size="sm" variant="primary" icon={Plus} className="max-md:hidden">
              Nueva venta
            </Button>
          </>
        }
      />

      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: "Buscar cliente, # de pedido o teléfono…" }}
        active={filtersActive && !loading}
        summary={`${filtradas.length} de ${plural(sales.length, "venta")}${dtfOnly ? " sin costo DTF" : ""}`}
        onClear={clearFilters}
      >
        <SegmentedControl
          gridOnMobile
          value={statusFilter}
          onChange={changeStatus}
          options={[
            { value: "todas", label: "Todas", count: sales.length },
            { value: "pendiente", label: "Pendientes", count: counts.pendiente },
            { value: "atrasado", label: "Atrasados", count: counts.atrasado, highlight: true },
            { value: "enviado", label: "Finalizados", count: counts.enviado },
          ]}
        />
      </FilterBar>

      {loading ? (
        <LoadingCards count={4} className="h-40" />
      ) : sales.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={22} />}
          title="No hay ventas registradas"
          description="Las ventas que registres aparecerán aquí."
          action={
            <Button href="/ventas/nueva" size="sm" variant="primary" icon={Plus}>
              Registrar la primera venta
            </Button>
          }
        />
      ) : filtradas.length === 0 ? (
        <EmptyState
          icon={<SearchX size={22} />}
          title="Ninguna venta coincide"
          description="Prueba con otro nombre, número de pedido o filtro."
          action={
            <Button size="sm" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {page.visible.map((s) => (
            <SaleCard
              key={s.id}
              sale={s}
              today={today}
              onToggleStatus={() => setStatus(s, s.status === "pendiente" ? "enviado" : "pendiente", true)}
              onEdit={() => setEditingSale(s)}
              onDelete={() => deleteSale(s)}
              onPay={(amount) => registerPayment(s, amount)}
            />
          ))}
          <LoadMore remaining={page.remaining} onMore={page.more} noun={["venta", "ventas"]} />
        </div>
      )}

      {editingSale && (
        <EditSaleModal
          sale={editingSale}
          onClose={() => setEditingSale(null)}
          onSaved={() => {
            setEditingSale(null);
            loadSales();
          }}
        />
      )}

      {creatingManual && (
        <ManualOrderModal
          onClose={() => setCreatingManual(false)}
          onCreated={() => {
            setCreatingManual(false);
            loadSales();
          }}
        />
      )}
    </div>
  );
}
