"use client";

import { useSyncExternalStore } from "react";

/* =====================
   AVISOS Y CONFIRMACIONES
   Reemplazan a alert() y confirm() del navegador, que rompen el
   diseño y en el celular se ven como ventanas del sistema.
   Se pueden llamar desde cualquier lugar (páginas, modales, hooks):
   el componente <FeedbackHost /> de AppShell los dibuja.
===================== */

type Listener = () => void;

function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/* ---------- Avisos (toasts) ---------- */

export type ToastTone = "default" | "success" | "error";

export type Toast = {
  id: number;
  message: string;
  tone: ToastTone;
  action?: { label: string; run: () => void };
};

type ToastOptions = { action?: Toast["action"]; duration?: number };

const NO_TOASTS: Toast[] = [];
const toastStore = createStore<Toast[]>(NO_TOASTS);
let toastSeq = 0;

function pushToast(message: string, tone: ToastTone, opts: ToastOptions = {}) {
  const id = ++toastSeq;
  // Como máximo 3 a la vez: el más viejo sale primero.
  toastStore.set([...toastStore.get().slice(-2), { id, message, tone, action: opts.action }]);
  const duration = opts.duration ?? (tone === "error" ? 6000 : opts.action ? 5000 : 3200);
  setTimeout(() => toast.dismiss(id), duration);
  return id;
}

export const toast = {
  show: (message: string, opts?: ToastOptions) => pushToast(message, "default", opts),
  success: (message: string, opts?: ToastOptions) => pushToast(message, "success", opts),
  error: (message: string, opts?: ToastOptions) => pushToast(message, "error", opts),
  dismiss(id: number) {
    toastStore.set(toastStore.get().filter((t) => t.id !== id));
  },
};

export function useToasts(): Toast[] {
  return useSyncExternalStore(toastStore.subscribe, toastStore.get, () => NO_TOASTS);
}

/** Mensaje legible de un error desconocido (Supabase, red, etc.). */
export function errorMessage(err: unknown, fallback = "Algo salió mal. Intenta de nuevo."): string {
  let msg = "";
  if (err instanceof Error) msg = err.message;
  else if (err && typeof err === "object" && "message" in err && typeof err.message === "string") msg = err.message;
  if (!msg) return fallback;
  // Sin internet el navegador responde en inglés ("Failed to fetch", "Load failed").
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return "Sin conexión. Revisa tu internet e intenta de nuevo.";
  }
  return msg;
}

/** Muestra el error de una operación de Supabase, si lo hubo. Devuelve true si falló. */
export function failed(error: { message: string } | null | undefined): boolean {
  if (!error) return false;
  toast.error(errorMessage(error));
  return true;
}

/* ---------- Confirmación ---------- */

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Acción que borra algo: el botón se destaca en blanco. */
  destructive?: boolean;
};

type PendingConfirm = ConfirmOptions & { resolve: (ok: boolean) => void };

const confirmStore = createStore<PendingConfirm | null>(null);

/** Pregunta antes de una acción. Resuelve `true` si el usuario confirma. */
export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    confirmStore.get()?.resolve(false); // si había otra abierta, se cancela
    confirmStore.set({ ...opts, resolve });
  });
}

export function closeConfirm(ok: boolean) {
  const pending = confirmStore.get();
  if (!pending) return;
  confirmStore.set(null);
  pending.resolve(ok);
}

export function usePendingConfirm(): PendingConfirm | null {
  return useSyncExternalStore(confirmStore.subscribe, confirmStore.get, () => null);
}
