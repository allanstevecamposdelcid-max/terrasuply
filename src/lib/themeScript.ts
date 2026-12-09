/* Sin "use client": lo usa el layout del servidor para poner el script. */

export const THEME_KEY = "ts_theme";

/** id de la etiqueta <meta name="theme-color"> que crea el script. */
export const THEME_COLOR_ID = "ts-theme-color";

/** Color de la barra del navegador en el celular, según el tema. */
export const BAR_COLOR = { dark: "#151515", light: "#f2f2f7" } as const;

/**
 * Corre en <head> antes de pintar la página:
 * - pone el tema guardado, así no hay un destello oscuro al abrirla en claro;
 * - crea la etiqueta del color de la barra del navegador. La crea este
 *   script y no el layout: si la pusiera React, al cargar la volvería a
 *   dejar en oscuro.
 */
export const THEME_SCRIPT = `(function(){var l=false;try{l=localStorage.getItem("${THEME_KEY}")==="light"}catch(e){}if(l)document.documentElement.dataset.theme="light";var m=document.createElement("meta");m.name="theme-color";m.id="${THEME_COLOR_ID}";m.content=l?"${BAR_COLOR.light}":"${BAR_COLOR.dark}";document.head.appendChild(m)})()`;
