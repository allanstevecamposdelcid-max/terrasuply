"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lógica compartida de los desplegables con buscador (Combobox de
 * clientes/proveedores y ProductPicker):
 * - abre al enfocar o tocar el campo; cierra al tocar fuera o al salir (Tab);
 * - navegación con flechas, Enter y Esc;
 * - en móvil sube el campo al enfocarlo para que el teclado no tape la lista;
 * - las opciones no roban el foco al tocarlas (en Safari/iPhone el blur
 *   llegaba antes que el click y la opción no se seleccionaba).
 *
 * El contenedor se reconoce por `rootProps.ref` (no por un id en el HTML):
 * así no depende de `useId`, que en desarrollo puede no coincidir entre
 * servidor y navegador y hacía que un toque dentro de la lista la cerrara.
 */
export function useDropdown<T>(items: T[], onPick: (item: T) => void) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeRaw, setActive] = useState(0);
  const active = Math.min(activeRaw, Math.max(items.length - 1, 0));

  // Solo escucha toques fuera mientras la lista está abierta.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent | TouchEvent) {
      const target = e.target instanceof Node ? e.target : null;
      if (!rootRef.current?.contains(target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  function pick(item: T | undefined) {
    if (item === undefined) return;
    onPick(item);
    setOpen(false);
  }

  return {
    open,
    active,
    rootProps: { ref: rootRef },
    /** Llamar cuando cambia el texto: abre la lista y vuelve a la primera opción. */
    onType() {
      setOpen(true);
      setActive(0);
    },
    inputProps: {
      onClick() {
        setOpen(true);
      },
      onFocus() {
        setOpen(true);
        const root = rootRef.current;
        if (root && window.matchMedia("(max-width: 767px)").matches) {
          // Esperar a que abra el teclado y dejar el campo arriba (scroll-mt en el contenedor).
          setTimeout(() => root.scrollIntoView({ block: "start", behavior: "smooth" }), 300);
        }
      },
      onBlur(e: React.FocusEvent<HTMLElement>) {
        const next = e.relatedTarget instanceof Node ? e.relatedTarget : null;
        if (!rootRef.current?.contains(next)) setOpen(false);
      },
      onKeyDown(e: React.KeyboardEvent) {
        if (e.key === "Escape") {
          setOpen(false);
          return;
        }
        if (!open || items.length === 0) return;
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActive((active + 1) % items.length);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActive((active - 1 + items.length) % items.length);
        } else if (e.key === "Enter") {
          e.preventDefault();
          pick(items[active]);
        }
      },
    },
    optionProps(idx: number) {
      return {
        "data-active": idx === active,
        onMouseEnter: () => setActive(idx),
        onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
        onClick: () => pick(items[idx]),
      };
    },
  };
}
