"use client";

/**
 * Interruptor estilo iOS con su texto (ej. "Gasto fijo"). Toda la fila
 * se puede tocar, no solo el interruptor.
 */
export default function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center gap-3 text-left card-soft px-3.5 py-3 transition hover:bg-white/[0.08]"
    >
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-medium">{label}</span>
        {description && <span className="block text-xs text-muted mt-0.5">{description}</span>}
      </span>
      <span
        aria-hidden
        className={`relative w-[46px] h-7 rounded-full shrink-0 transition-colors duration-200 ${
          checked ? "bg-accent" : "bg-fill"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md shadow-black/40
            transition-transform duration-200 ${checked ? "translate-x-[18px]" : ""}`}
        />
      </span>
    </button>
  );
}
