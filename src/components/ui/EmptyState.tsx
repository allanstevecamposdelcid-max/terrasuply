import Tile from "./Tile";

export default function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card px-6 py-12 text-center flex flex-col items-center gap-2">
      {icon && (
        <Tile size="lg" className="mb-1">
          {icon}
        </Tile>
      )}
      <p className="text-[15px] font-semibold">{title}</p>
      {description && <p className="text-[13px] text-muted max-w-xs">{description}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * Bloques grises mientras carga. Con `grid` se acomodan como la lista
 * real (ej. productos en 1, 2 o 3 columnas), así nada salta al cargar.
 */
export function LoadingCards({
  count = 3,
  className = "h-28",
  grid,
}: {
  count?: number;
  className?: string;
  /** Clases de la grilla (ej. "sm:grid-cols-2 xl:grid-cols-3"). */
  grid?: string;
}) {
  return (
    <div
      className={grid ? `grid grid-cols-1 gap-3 ${grid}` : "space-y-3"}
      aria-busy="true"
      aria-label="Cargando"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`card animate-pulse ${className}`} />
      ))}
    </div>
  );
}
