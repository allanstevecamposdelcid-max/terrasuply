"use client";

import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import Button from "./Button";

/**
 * "Ver más" de las listas largas. Carga la siguiente parte sola al
 * acercarse al final (como en las apps), y el botón queda por si acaso.
 */
export default function LoadMore({
  remaining,
  onMore,
  noun,
}: {
  remaining: number;
  onMore: () => void;
  /** Ej. "venta" → "Ver más (12 ventas)". */
  noun: [singular: string, plural: string];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const moreRef = useRef(onMore);
  useEffect(() => {
    moreRef.current = onMore;
  });

  // Se vuelve a observar en cada parte: si la lista todavía no llena la
  // pantalla, se sigue cargando hasta llenarla.
  useEffect(() => {
    const el = ref.current;
    if (!el || remaining <= 0 || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) moreRef.current();
      },
      { rootMargin: "0px 0px 600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [remaining]);

  if (remaining <= 0) return null;

  return (
    <div ref={ref} className="pt-1">
      <Button full icon={ChevronDown} onClick={onMore}>
        Ver más ({remaining} {remaining === 1 ? noun[0] : noun[1]})
      </Button>
    </div>
  );
}
