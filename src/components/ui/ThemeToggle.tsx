"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

const SEGMENT = "w-9 h-7 rounded-full flex items-center justify-center transition-colors";

/**
 * Sol y luna para cambiar el tema.
 * - "segmented": los dos botones juntos (menú lateral de PC).
 * - "icon": un solo botón con el tema al que se cambia (barra del celular
 *   y menú reducido).
 *
 * El ícono y la opción marcada salen del CSS (variante `light:`), no del
 * estado: el servidor no sabe qué tema guardó cada navegador, y así el
 * botón se ve bien desde el primer momento, antes de que cargue React.
 */
export default function ThemeToggle({
  variant = "segmented",
  className = "",
}: {
  variant?: "segmented" | "icon";
  className?: string;
}) {
  const { theme, setTheme, toggle } = useTheme();

  if (variant === "icon") {
    const label = theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
    return (
      <button type="button" onClick={toggle} className={`btn-icon ${className}`} aria-label={label} title={label}>
        <Sun size={19} className="light:hidden" />
        <Moon size={19} className="hidden light:block" />
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label="Tema" className={`inline-flex p-0.5 rounded-full bg-fill ${className}`}>
      <button
        type="button"
        role="radio"
        aria-checked={theme === "light"}
        aria-label="Tema claro"
        title="Tema claro"
        onClick={() => setTheme("light")}
        className={`${SEGMENT} text-muted hover:text-fg
          light:bg-tint-strong light:text-accent! light:shadow-sm light:shadow-shade/30`}
      >
        <Sun size={15} strokeWidth={2.2} />
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={theme === "dark"}
        aria-label="Tema oscuro"
        title="Tema oscuro"
        onClick={() => setTheme("dark")}
        className={`${SEGMENT} bg-tint-strong text-accent shadow-sm shadow-shade/30
          light:bg-transparent light:shadow-none light:text-muted light:hover:text-fg`}
      >
        <Moon size={15} strokeWidth={2.2} />
      </button>
    </div>
  );
}
