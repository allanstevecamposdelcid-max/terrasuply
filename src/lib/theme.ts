"use client";

import { useStoredValue, writeStored } from "./hooks";
import { BAR_COLOR, THEME_COLOR_ID, THEME_KEY } from "./themeScript";

/* =====================
   TEMA CLARO / OSCURO
   El oscuro es el de siempre; el claro usa los mismos grises y el mismo
   azul (como la App Store en modo claro). Se guarda en este navegador.
   Lo pone en la página el script de <head> (lib/themeScript.ts); aquí
   solo se cambia.
===================== */

export type Theme = keyof typeof BAR_COLOR;

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;
  document.getElementById(THEME_COLOR_ID)?.setAttribute("content", BAR_COLOR[theme]);
}

/** Tema que se ve ahora en la página. */
function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

// Si se cambia el tema en otra pestaña, esta pestaña también cambia.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) applyTheme(e.newValue === "light" ? "light" : "dark");
  });
}

export function useTheme() {
  // En el servidor no se sabe el tema guardado: devuelve "dark" hasta
  // que React carga. Por eso lo que se ve del botón sale del CSS.
  const theme: Theme = useStoredValue(THEME_KEY) === "light" ? "light" : "dark";

  function setTheme(next: Theme) {
    applyTheme(next);
    writeStored(THEME_KEY, next);
  }

  return { theme, setTheme, toggle: () => setTheme(currentTheme() === "light" ? "dark" : "light") };
}
