import { CircleAlert } from "lucide-react";

/**
 * Campo de formulario: etiqueta + (icono) + control + ayuda/error.
 * El control se pasa como children para no limitar el tipo de input.
 */
export default function Field({
  label,
  icon,
  hint,
  error,
  children,
  className = "",
}: {
  label?: React.ReactNode;
  icon?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      {label && (
        <label className="flex items-center gap-1.5 text-[13px] font-medium text-muted [&>svg]:text-accent">
          {icon}
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-xs text-error">
          <CircleAlert size={13} className="shrink-0" />
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

type NumberInputProps = {
  value: number | "";
  onChange: (v: number | "") => void;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "prefix">;

/** Input numérico que permite quedar vacío ("") mientras se escribe. */
export function NumberInput({ value, onChange, className = "w-full", ...rest }: NumberInputProps) {
  return (
    <input
      type="number"
      inputMode="decimal"
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      // La rueda del mouse cambiaba el número sin querer al hacer scroll.
      onWheel={(e) => e.currentTarget.blur()}
      {...rest}
    />
  );
}

/** Número con texto fijo antes o después (Q, %, u.). */
export function AffixNumberInput({
  prefix,
  suffix,
  className = "",
  invalid = false,
  ...rest
}: NumberInputProps & { prefix?: string; suffix?: string; invalid?: boolean }) {
  return (
    <div className={`input-group ${invalid ? "border-fg" : ""} ${className}`}>
      {prefix && <span className="text-[14px] font-medium text-muted shrink-0">{prefix}</span>}
      <NumberInput className="input-bare w-full min-w-0" {...rest} />
      {suffix && <span className="text-[14px] text-muted shrink-0">{suffix}</span>}
    </div>
  );
}

/** Campo de dinero: siempre con "Q" adelante, decimales y mínimo 0. */
export function MoneyInput(props: Omit<React.ComponentProps<typeof AffixNumberInput>, "prefix">) {
  return <AffixNumberInput prefix="Q" min={0} step="0.01" placeholder="0.00" {...props} />;
}
