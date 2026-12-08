"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { todayLocalStr } from "./date";
import { errorMessage, toast } from "./feedback";

/* =====================
   HOOKS COMPARTIDOS
   Reemplazan patrones que se repetían en cada pantalla:
   "mounted" + useEffect, corregir la fecha al montar, leer
   localStorage al montar y cargar datos con loading manual.
===================== */

const noopSubscribe = () => () => {};

/** true solo en el navegador ya hidratado (sin useEffect + setState). */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

const utcToday = () => new Date().toISOString().slice(0, 10);

/**
 * Fecha de hoy en formato YYYY-MM-DD.
 * En el servidor y durante la hidratación devuelve la fecha UTC (igual en
 * ambos lados, sin desajuste); ya en el navegador devuelve la fecha LOCAL.
 * React vuelve a renderizar solo si las dos difieren (de 6pm a medianoche
 * en Guatemala).
 */
export function useToday(): string {
  return useSyncExternalStore(noopSubscribe, todayLocalStr, utcToday);
}

/* =====================
   localStorage / sessionStorage reactivo
===================== */

type StorageKind = "local" | "session";
const STORAGE_EVENT = "ts-storage";

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb); // cambios desde otras pestañas
  window.addEventListener(STORAGE_EVENT, cb); // cambios desde esta pestaña
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(STORAGE_EVENT, cb);
  };
}

function getStorage(kind: StorageKind): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // navegación privada estricta, etc.
  }
}

/** Valor guardado en el navegador; `null` en el servidor o si no existe. */
export function useStoredValue(key: string, kind: StorageKind = "local"): string | null {
  return useSyncExternalStore(
    subscribeStorage,
    () => getStorage(kind)?.getItem(key) ?? null,
    () => null
  );
}

/** Guarda un valor y avisa a todos los `useStoredValue` que lo leen. */
export function writeStored(key: string, value: string, kind: StorageKind = "local") {
  try {
    getStorage(kind)?.setItem(key, value);
  } catch {
    /* sin espacio o bloqueado: se ignora */
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/* =====================
   CARGA DE DATOS
===================== */

type SupabaseResult = { data: unknown; error: { message: string } | null };

/** Devuelve las filas de una consulta de Supabase o lanza su error. */
export function rows<T>(res: SupabaseResult): T[] {
  if (res.error) throw new Error(res.error.message);
  return (res.data as T[] | null) ?? [];
}

/** Últimos datos de cada pantalla, para mostrarlos al instante al volver. */
const dataCache = new Map<string, unknown>();

/** Al volver a la app, se recargan los datos si tienen más de 30 s. */
const STALE_MS = 30_000;

/**
 * Carga datos asíncronos y los vuelve a cargar cuando cambian `deps`
 * o cuando se llama `reload()` (por ejemplo después de guardar).
 *
 * - Descarta respuestas viejas: si cambian los filtros mientras una
 *   consulta está en camino, su resultado ya no pisa al nuevo.
 * - `loading`: todavía no llegó la primera respuesta.
 * - `updating`: cambiaron los filtros y se espera la nueva respuesta
 *   (se siguen mostrando los datos anteriores, sin parpadeo).
 * - `setData`: actualización optimista local (ej. cambiar estado).
 * - Con `cacheKey`, al volver a la pantalla se muestran al instante los
 *   últimos datos mientras se actualizan por detrás (sin esqueletos).
 * - Al volver a la pestaña o a la app (celular), se actualiza sola si
 *   los datos tienen más de 30 segundos.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: readonly (string | number | boolean | null | undefined)[],
  initial: T,
  { cacheKey }: { cacheKey?: string } = {}
) {
  const depsKey = JSON.stringify(deps);
  const cacheId = cacheKey ? `${cacheKey}|${depsKey}` : null;
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ data: T; key: string | null }>(() =>
    cacheId && dataCache.has(cacheId)
      ? { data: dataCache.get(cacheId) as T, key: depsKey }
      : { data: initial, key: null }
  );

  // Cambiaron los filtros y ya hay datos guardados para ellos: se usan ya.
  if (cacheId && state.key !== null && state.key !== depsKey && dataCache.has(cacheId)) {
    setState({ data: dataCache.get(cacheId) as T, key: depsKey });
  }

  const fetchedAt = useRef(0);
  const silent = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // Las recargas automáticas (al volver a la app) no muestran errores:
    // sin internet, cada regreso mostraría un aviso.
    const quiet = silent.current;
    silent.current = false;
    fetchedAt.current = Date.now();
    fetcher().then(
      (data) => {
        if (!cancelled) setState({ data, key: depsKey });
      },
      (err: unknown) => {
        if (cancelled) return;
        if (!quiet) toast.error(errorMessage(err, "No se pudieron cargar los datos"));
        setState((s) => ({ ...s, key: depsKey }));
      }
    );
    return () => {
      cancelled = true;
    };
    // `fetcher` es una función nueva en cada render; lo que define
    // cuándo recargar son sus dependencias (depsKey) y `version`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey, version]);

  // Guardar lo último para mostrarlo al instante la próxima vez.
  useEffect(() => {
    if (cacheId && state.key === depsKey) dataCache.set(cacheId, state.data);
  }, [cacheId, depsKey, state]);

  useEffect(() => {
    function revalidate() {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - fetchedAt.current < STALE_MS) return;
      fetchedAt.current = Date.now(); // focus + visibilitychange llegan juntos
      silent.current = true;
      setVersion((v) => v + 1);
    }
    document.addEventListener("visibilitychange", revalidate);
    window.addEventListener("focus", revalidate);
    return () => {
      document.removeEventListener("visibilitychange", revalidate);
      window.removeEventListener("focus", revalidate);
    };
  }, []);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (update: (prev: T) => T) => setState((s) => ({ ...s, data: update(s.data) })),
    []
  );

  return {
    data: state.data,
    loading: state.key === null,
    updating: state.key !== null && state.key !== depsKey,
    reload,
    setData,
  };
}

/* =====================
   LISTAS LARGAS
===================== */

/**
 * Muestra una lista por partes (rinde mucho mejor en el celular).
 * Vuelve a la primera parte cuando cambia `resetKey` (búsqueda o filtro).
 */
export function usePaged<T>(items: T[], pageSize: number, resetKey: string) {
  const [limit, setLimit] = useState(pageSize);
  const [seenKey, setSeenKey] = useState(resetKey);
  if (seenKey !== resetKey) {
    setSeenKey(resetKey);
    setLimit(pageSize);
  }
  return {
    visible: items.slice(0, limit),
    remaining: Math.max(items.length - limit, 0),
    more: () => setLimit((l) => l + pageSize),
  };
}

/* =====================
   TECLADO EN PANTALLA
===================== */

/** ¿El elemento abre el teclado en el celular? */
function opensKeyboard(el: Element | null): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;
  return !["checkbox", "radio", "button", "submit", "reset", "file", "range", "color", "date"].includes(el.type);
}

function subscribeFocus(cb: () => void) {
  // focusout llega antes del focusin del siguiente campo: esperar un tick
  // para no mostrar y ocultar las barras de golpe al pasar de un campo a otro.
  const onFocusOut = () => setTimeout(cb, 0);
  document.addEventListener("focusin", cb);
  document.addEventListener("focusout", onFocusOut);
  return () => {
    document.removeEventListener("focusin", cb);
    document.removeEventListener("focusout", onFocusOut);
  };
}

/**
 * true mientras se escribe en un campo (teclado abierto en el celular).
 * Las barras fijas de abajo se ocultan para no quedar encima del teclado.
 */
export function useTyping(): boolean {
  return useSyncExternalStore(
    subscribeFocus,
    () => opensKeyboard(document.activeElement),
    () => false
  );
}
