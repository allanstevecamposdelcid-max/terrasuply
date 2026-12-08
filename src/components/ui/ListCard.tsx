/**
 * Tarjeta de lista al estilo de la App Store: etiqueta en mayúsculas
 * arriba, filas separadas por una línea fina y un pie opcional.
 * La usan las alertas de Inicio y los gastos de Caja.
 */
export default function ListCard({
  title,
  aside,
  subtitle,
  footer,
  children,
  className = "",
}: {
  title: string;
  /** A la derecha del título: total, contador, etc. */
  aside?: React.ReactNode;
  subtitle?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card flex flex-col min-w-0 overflow-hidden ${className}`}>
      <header className="px-5 pt-4 pb-1">
        <div className="flex items-center justify-between gap-3 min-h-6">
          <h3 className="eyebrow">{title}</h3>
          {aside}
        </div>
        {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
      </header>

      <ul className="px-5 flex-1">{children}</ul>

      {footer && (
        <footer className="flex items-center justify-between gap-2 px-5 py-3 border-t">{footer}</footer>
      )}
    </section>
  );
}

export function ListRow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <li className={`py-3 border-t first:border-t-0 ${className}`}>{children}</li>;
}
