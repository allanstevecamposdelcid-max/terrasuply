import { STOCK_META, stockLevel, stockRatio, type StockInfo } from "@/lib/stock";

/**
 * Etiqueta de estado de stock. Con `hideOk` no muestra nada cuando el
 * stock está bien: así solo resaltan los productos que necesitan atención.
 */
export function StockBadge({
  product,
  compact,
  hideOk,
}: {
  product: StockInfo;
  compact?: boolean;
  hideOk?: boolean;
}) {
  const level = stockLevel(product);
  if (hideOk && level === "ok") return null;
  const meta = STOCK_META[level];
  return (
    <span className={`pill shrink-0 ${meta.pill}`}>
      {compact && level === "ok" ? product.stock : meta.label}
    </span>
  );
}

/** Barra fina de stock respecto al mínimo (vacía si está agotado). */
export function StockBar({ product }: { product: StockInfo }) {
  const level = stockLevel(product);
  const meta = STOCK_META[level];
  const pct = stockRatio(product);
  return (
    <div
      className="h-1.5 w-full rounded-full overflow-hidden bg-fill"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={product.min_stock}
      aria-valuenow={product.stock}
      aria-label="Stock respecto al mínimo"
    >
      <div
        className={`h-full rounded-full ${meta.bar} transition-[width] duration-500`}
        style={{ width: `${Math.max(pct, product.stock > 0 ? 6 : 0)}%` }}
      />
    </div>
  );
}
