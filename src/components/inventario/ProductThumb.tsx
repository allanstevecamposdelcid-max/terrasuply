"use client";

import { useState } from "react";
import { Package } from "lucide-react";

const SIZES = {
  sm: { box: "w-9 h-9 rounded-[9px]", icon: 16 },
  md: { box: "w-11 h-11 rounded-[11px]", icon: 18 },
  lg: { box: "w-14 h-14 rounded-[14px]", icon: 22 },
} as const;

/**
 * Foto del producto como ícono de app (cuadro redondeado). Si no tiene
 * foto o no carga, muestra el ícono de paquete en azul.
 */
export default function ProductThumb({
  src,
  alt = "",
  size = "md",
  className = "",
}: {
  src?: string | null;
  alt?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const s = SIZES[size];

  if (src && broken !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(src)}
        className={`${s.box} object-cover bg-fill shrink-0 ${className}`}
      />
    );
  }

  return (
    <span className={`${s.box} bg-fill text-accent flex items-center justify-center shrink-0 ${className}`} aria-hidden>
      <Package size={s.icon} />
    </span>
  );
}
