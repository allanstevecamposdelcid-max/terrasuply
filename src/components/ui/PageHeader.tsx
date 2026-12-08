/**
 * Título grande de pantalla (como "Today" en la App Store), con una
 * etiqueta opcional encima, subtítulo y acciones a la derecha.
 */
export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow !== undefined && <p className="eyebrow mb-1 min-h-4">{eyebrow}</p>}
        <h1 className="text-[28px] md:text-[34px] font-bold tracking-tight leading-[1.15]">{title}</h1>
        {subtitle && <p className="text-[15px] text-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 pb-1">{actions}</div>}
    </div>
  );
}
