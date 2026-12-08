"use client";

import Link from "next/link";
import type { Route } from "next";
import { Loader2, type LucideIcon } from "lucide-react";

/* =====================
   BOTONES COMPARTIDOS
   Un solo componente para todas las pantallas: mismas variantes,
   tamaños, íconos y estado de carga. Con `loading` el botón muestra
   un spinner y se deshabilita, así un doble toque no guarda dos veces.
===================== */

type Variant = "primary" | "soft" | "ghost" | "glass" | "strong";
type Size = "sm" | "md" | "lg";

const VARIANT: Record<Variant, string> = {
  primary: "btn-primary",
  soft: "btn-soft",
  ghost: "btn-ghost",
  glass: "btn-glass",
  strong: "btn-strong",
};
const SIZE: Record<Size, string> = { sm: "btn-sm", md: "", lg: "btn-lg" };
const ICON_SIZE: Record<Size, number> = { sm: 15, md: 16, lg: 18 };

type BaseProps = {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  /** Muestra un spinner y deshabilita el botón mientras se guarda. */
  loading?: boolean;
  /** Texto mientras carga (por defecto, el mismo). */
  loadingText?: string;
  /** En celular muestra solo el ícono; el texto queda como etiqueta accesible. */
  compact?: boolean;
  /** Texto corto para celular (ej. "Producto" en vez de "Crear producto"). */
  shortLabel?: string;
  full?: boolean;
  className?: string;
  children?: React.ReactNode;
};

type NativeButton = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">;
type ButtonProps = BaseProps & NativeButton & { href?: undefined };
type LinkProps = BaseProps & { href: Route; onClick?: () => void; title?: string };

export default function Button(props: ButtonProps | LinkProps) {
  const {
    variant = "soft",
    size = "md",
    icon: Icon,
    loading = false,
    loadingText,
    compact = false,
    shortLabel,
    full = false,
    className = "",
    children,
    ...native
  } = props;

  const iconSize = ICON_SIZE[size];
  const tooltip = compact && typeof children === "string" ? children : undefined;
  const cls = [
    "btn",
    VARIANT[variant],
    SIZE[size],
    full ? "w-full" : "",
    // Solo ícono en celular: botón redondo.
    compact ? "max-sm:w-9 max-sm:h-9 max-sm:p-0" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const label = loading && loadingText ? loadingText : children;
  const content = (
    <>
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin shrink-0" aria-hidden />
      ) : (
        Icon && <Icon size={iconSize} className="shrink-0" aria-hidden />
      )}
      {label !== undefined &&
        (compact ? (
          <span className="max-sm:sr-only">{label}</span>
        ) : shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="max-sm:hidden">{label}</span>
          </>
        ) : (
          label
        ))}
    </>
  );

  if (native.href !== undefined) {
    const { href, onClick, title } = native as Omit<LinkProps, keyof BaseProps>;
    return (
      <Link href={href} onClick={onClick} title={title ?? tooltip} className={cls}>
        {content}
      </Link>
    );
  }

  const { type = "button", disabled, title, ...rest } = native as NativeButton;
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      title={title ?? tooltip}
      className={cls}
      {...rest}
    >
      {content}
    </button>
  );
}

/**
 * Botón redondo solo con ícono (editar, eliminar, copiar…). La etiqueta es
 * obligatoria: se usa como texto accesible y como tooltip.
 */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  href,
  active = false,
  size = 15,
  className = "",
  disabled,
  type = "button",
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  /** Enlace externo (WhatsApp, imagen…): se abre en otra pestaña. */
  href?: string;
  /** Resalta el ícono en azul (ej. gasto fijo, enlace copiado). */
  active?: boolean;
  size?: number;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const cls = `btn-icon ${active ? "text-accent hover:text-accent" : ""} ${className}`;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} title={label} aria-label={label}>
        <Icon size={size} aria-hidden />
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls} title={label} aria-label={label}>
      <Icon size={size} aria-hidden />
    </button>
  );
}
