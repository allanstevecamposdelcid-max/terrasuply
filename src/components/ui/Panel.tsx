/* =====================
   ESTRUCTURA DE PANTALLA
   Section: bloque de página con título grande ("Requiere atención").
   Panel: tarjeta con título (formularios y resúmenes).
   Todas las pantallas usan estos dos, así los títulos, márgenes y
   espacios quedan iguales en todas partes.
===================== */

export function Section({
  title,
  aside,
  children,
  className = "",
}: {
  title: string;
  /** Texto o acción a la derecha del título (ej. "49 alertas"). */
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="section-title">{title}</h2>
        {aside && <div className="text-[13px] text-muted shrink-0">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export default function Panel({
  title,
  icon,
  aside,
  children,
  className = "",
}: {
  title?: string;
  icon?: React.ReactNode;
  /** Dato o acción a la derecha del título (ej. "3 u."). */
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 space-y-4 min-w-0 ${className}`}>
      {(title || aside) && (
        <header className="flex items-center justify-between gap-3 min-h-6">
          {title && (
            <h2 className="text-[17px] font-semibold flex items-center gap-2 [&>svg]:text-accent">
              {icon}
              {title}
            </h2>
          )}
          {aside && <div className="text-[13px] text-muted shrink-0">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
