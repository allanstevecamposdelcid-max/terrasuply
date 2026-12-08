"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { Plus, Receipt, Package, SearchX, LayoutGrid } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { fetchSuppliers } from "@/lib/suppliers";
import { useAsyncData, usePaged, rows } from "@/lib/hooks";
import { confirmDialog, failed, toast } from "@/lib/feedback";
import { stockLevel, byStockUrgency } from "@/lib/stock";
import { NO_CATEGORY, categoryOf, groupByCategory, knownCategories } from "@/lib/catalog";
import { plural } from "@/lib/format";
import PageHeader from "@/components/ui/PageHeader";
import FilterBar from "@/components/ui/FilterBar";
import SegmentedControl from "@/components/ui/SegmentedControl";
import ChipBar from "@/components/ui/ChipBar";
import Button from "@/components/ui/Button";
import LoadMore from "@/components/ui/LoadMore";
import { Section } from "@/components/ui/Panel";
import EmptyState, { LoadingCards } from "@/components/ui/EmptyState";
import ProductCard from "@/components/inventario/ProductCard";
import CategoryGrid from "@/components/inventario/CategoryGrid";
import CatalogSetupNotice from "@/components/inventario/CatalogSetupNotice";
import ProductFormModal from "@/components/inventario/ProductFormModal";
import RestockModal from "@/components/inventario/RestockModal";
import SupplierSalesModal from "@/components/inventario/SupplierSalesModal";
import type { Product } from "@/components/inventario/types";

type Filter = "todos" | "alerta" | "agotado";

/** Valor de ?filtro= que trae un aviso (stock bajo o agotados). */
const asFilter = (v: string): Filter | null => (v === "alerta" || v === "agotado" ? v : null);

/** Productos por parte: divisible entre 1, 2 y 3 columnas. */
const PAGE = 24;
const GRID = "sm:grid-cols-2 xl:grid-cols-3";
/** Valor del chip "Todas" (ninguna categoría abierta). */
const ALL = "__todas";

const EMPTY = { items: [] as Product[], suppliers: [] as string[], catalogReady: true };

async function fetchInventario() {
  const [res, suppliers] = await Promise.all([
    // "*" en vez de columnas fijas: así la pantalla funciona antes y
    // después de agregar las columnas de foto y categoría.
    supabase.from("products").select("*").eq("active", true).order("created_at", { ascending: false }),
    fetchSuppliers(),
  ]);
  const items = rows<Product>(res);
  let catalogReady = items.length > 0 && "category" in items[0];
  if (items.length === 0) {
    const probe = await supabase.from("products").select("category").limit(1);
    catalogReady = !probe.error;
  }
  return { items, suppliers, catalogReady };
}

const TITLE = "Inventario";
const SUBTITLE = "Productos, stock y proveedores";

// useSearchParams necesita un Suspense para que la página se pueda pre-generar.
export default function InventarioRoute() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <PageHeader title={TITLE} subtitle={SUBTITLE} />
          <LoadingCards count={6} className="h-56" grid={GRID} />
        </div>
      }
    >
      <InventarioPage />
    </Suspense>
  );
}

function InventarioPage() {
  const { data, loading, reload, setData } = useAsyncData(fetchInventario, [], EMPTY, { cacheKey: "inventario" });
  const { items, suppliers: knownSuppliers, catalogReady } = data;
  const router = useRouter();
  const params = useSearchParams();
  // Filtro que llega desde los avisos: /inventario?filtro=alerta.
  const filtroParam = params.get("filtro") ?? "";
  // Categoría abierta: va en la URL para que "atrás" vuelva a las categorías.
  const catParam = params.get("cat");
  const [q, setQ] = useState("");
  const [seenParam, setSeenParam] = useState(filtroParam);
  const [filter, setFilter] = useState<Filter>(asFilter(filtroParam) ?? "todos");

  if (filtroParam !== seenParam) {
    setSeenParam(filtroParam);
    const f = asFilter(filtroParam);
    if (f) {
      setQ("");
      setFilter(f);
    }
  }

  // Aplicado el filtro, se limpia la URL: así volver a tocar "Ver" en el
  // aviso funciona otra vez.
  useEffect(() => {
    if (filtroParam) router.replace("/inventario", { scroll: false });
  }, [filtroParam, router]);

  const [formFor, setFormFor] = useState<Product | "new" | null>(null);
  const [restocking, setRestocking] = useState<Product | null>(null);
  const [supplierReportFor, setSupplierReportFor] = useState<string | null>(null);

  /* ===== CATEGORÍAS ===== */

  const groups = useMemo(() => groupByCategory(items), [items]);
  const categoryNames = useMemo(() => knownCategories(items), [items]);
  // Con una sola categoría (o ninguna) no tiene sentido dividir.
  const byCategory = groups.length > 1;
  const category = byCategory ? catParam : null;
  const scope = useMemo(
    () => (category ? items.filter((p) => categoryOf(p) === category) : items),
    [items, category]
  );

  function openCategory(name: string | null) {
    router.push((name ? `/inventario?cat=${encodeURIComponent(name)}` : "/inventario") as Route);
  }

  /* ===== FILTROS (en el navegador: respuesta instantánea) ===== */

  const counts = useMemo(() => {
    let alerta = 0;
    let agotado = 0;
    for (const p of scope) {
      const l = stockLevel(p);
      if (l !== "ok") alerta++;
      if (l === "agotado") agotado++;
    }
    return { alerta, agotado };
  }, [scope]);

  const visibles = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = scope.filter((p) => {
      if (
        term &&
        !p.name.toLowerCase().includes(term) &&
        !(p.sku ?? "").toLowerCase().includes(term) &&
        !(p.supplier ?? "").toLowerCase().includes(term) &&
        !(p.category ?? "").toLowerCase().includes(term)
      )
        return false;
      const l = stockLevel(p);
      if (filter === "alerta" && l === "ok") return false;
      if (filter === "agotado" && l !== "agotado") return false;
      return true;
    });
    // En los filtros de alerta, los más urgentes primero.
    return filter === "todos" ? list : [...list].sort(byStockUrgency);
  }, [scope, q, filter]);

  const filtersActive = q.trim() !== "" || filter !== "todos";
  // Sin categoría abierta ni filtros: portada con las categorías.
  const showCategories = byCategory && !category && !filtersActive;
  const page = usePaged(visibles, PAGE, `${q}|${filter}|${category}`);

  function clearFilters() {
    setQ("");
    setFilter("todos");
  }

  /* ===== ACCIONES ===== */

  async function setActive(product: Product, active: boolean) {
    const { error } = await supabase.from("products").update({ active }).eq("id", product.id);
    if (failed(error)) return false;
    reload();
    return true;
  }

  async function deleteProduct(product: Product) {
    const ok = await confirmDialog({
      title: `¿Eliminar “${product.name}”?`,
      message: "Ya no se podrá vender, pero su historial de ventas se conserva.",
      confirmLabel: "Eliminar",
      destructive: true,
    });
    if (!ok) return;
    // Se quita de la lista al instante; si falla, vuelve con la recarga.
    setData((d) => ({ ...d, items: d.items.filter((p) => p.id !== product.id) }));
    if (await setActive(product, false)) {
      toast.success("Producto eliminado", {
        action: { label: "Deshacer", run: () => setActive(product, true) },
      });
    } else {
      reload();
    }
  }

  /* ===== UI ===== */

  return (
    <div className="space-y-5">
      <PageHeader
        title={TITLE}
        subtitle={category ? `${category} · ${plural(scope.length, "producto")}` : SUBTITLE}
        actions={
          <>
            <Button
              size="sm"
              icon={Receipt}
              compact
              onClick={() => setSupplierReportFor("")}
              title="Ver el costo de lo vendido por proveedor"
            >
              Venta de proveedor
            </Button>
            <Button size="sm" variant="primary" icon={Plus} shortLabel="Producto" onClick={() => setFormFor("new")}>
              Crear producto
            </Button>
          </>
        }
      />

      {!loading && !catalogReady && <CatalogSetupNotice />}

      <FilterBar
        search={{
          value: q,
          onChange: setQ,
          placeholder: category ? `Buscar en ${category}…` : "Buscar por nombre, código o proveedor…",
        }}
        active={filtersActive && !loading}
        summary={`${visibles.length} de ${plural(scope.length, "producto")}${category ? ` en ${category}` : ""}`}
        onClear={clearFilters}
      >
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: "Todos", count: scope.length },
            { value: "alerta", label: "Stock bajo", count: counts.alerta, highlight: true },
            { value: "agotado", label: "Agotados", count: counts.agotado, highlight: true },
          ]}
        />
      </FilterBar>

      {byCategory && !loading && (
        <ChipBar
          label="Categorías"
          value={category ?? ALL}
          onChange={(v) => openCategory(v === ALL ? null : v)}
          options={[
            { value: ALL, label: "Todas" },
            ...groups.map((g) => ({ value: g.name, label: g.name, count: g.items.length })),
          ]}
        />
      )}

      {loading ? (
        <LoadingCards count={6} className="h-56" grid={GRID} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Package size={22} />}
          title="No hay productos registrados"
          description="Crea tu primer producto para empezar a vender."
          action={
            <Button size="sm" variant="primary" icon={Plus} onClick={() => setFormFor("new")}>
              Crear producto
            </Button>
          }
        />
      ) : showCategories ? (
        <Section title="Categorías" aside={plural(items.length, "producto")}>
          <CategoryGrid groups={groups} onSelect={openCategory} />
        </Section>
      ) : category && scope.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid size={22} />}
          title={`“${category}” ya no tiene productos`}
          action={
            <Button size="sm" onClick={() => openCategory(null)}>
              Ver categorías
            </Button>
          }
        />
      ) : visibles.length === 0 ? (
        <EmptyState
          icon={<SearchX size={22} />}
          title="Ningún producto coincide"
          description={
            filter !== "todos" ? "No hay productos en esta categoría de stock." : "Prueba con otro nombre o código."
          }
          action={
            <Button size="sm" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <div className={`grid grid-cols-1 gap-3 ${GRID}`}>
            {page.visible.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                showCategory={byCategory && !category}
                onEdit={() => setFormFor(p)}
                onDelete={() => deleteProduct(p)}
                onRestock={() => setRestocking(p)}
                onSupplierClick={setSupplierReportFor}
              />
            ))}
          </div>
          <LoadMore remaining={page.remaining} onMore={page.more} noun={["producto", "productos"]} />
        </div>
      )}

      {formFor && (
        <ProductFormModal
          product={formFor === "new" ? undefined : formFor}
          knownSuppliers={knownSuppliers}
          knownCategories={categoryNames}
          initialCategory={category && category !== NO_CATEGORY ? category : undefined}
          catalogReady={catalogReady}
          onClose={() => setFormFor(null)}
          onSaved={() => {
            setFormFor(null);
            reload();
          }}
        />
      )}

      {restocking && (
        <RestockModal
          product={restocking}
          onClose={() => setRestocking(null)}
          onSaved={() => {
            setRestocking(null);
            reload();
          }}
        />
      )}

      {supplierReportFor !== null && (
        <SupplierSalesModal initialSupplier={supplierReportFor} onClose={() => setSupplierReportFor(null)} />
      )}
    </div>
  );
}
