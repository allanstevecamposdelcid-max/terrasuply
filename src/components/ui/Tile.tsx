const SIZES = {
  sm: "w-9 h-9 rounded-[9px]",
  md: "w-10 h-10 rounded-[11px]",
  lg: "w-14 h-14 rounded-2xl",
} as const;

/**
 * Ícono dentro de un cuadro redondeado, como el ícono de una app en la
 * App Store. Se usa en listas (alertas, resultados de búsqueda).
 * El tamaño va por `size` (no por className) para que no choquen clases.
 */
export default function Tile({
  children,
  size = "md",
  className = "",
}: {
  children: React.ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      className={`${SIZES[size]} bg-fill text-accent flex items-center justify-center shrink-0
        text-[13px] font-semibold ${className}`}
      aria-hidden
    >
      {children}
    </span>
  );
}
