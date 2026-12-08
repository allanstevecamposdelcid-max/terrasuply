"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import Button, { IconButton } from "./Button";

/**
 * Modal compartido: hoja inferior en móvil, diálogo centrado en PC.
 * Cierra con Esc o tocando el fondo, bloquea el scroll del fondo y
 * mantiene el encabezado y las acciones fijos mientras el cuerpo scrollea.
 *
 * Con `onSubmit` el contenido es un formulario: Enter (o "Ir" en el
 * teclado del celular) guarda, igual que el botón principal.
 */
export default function Modal({
  title,
  subtitle,
  onClose,
  onSubmit,
  children,
  footer,
  size = "md",
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  // Ref para no re-registrar el listener cuando el padre pasa una
  // función nueva en cada render.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      // Si hay una confirmación abierta encima, Esc es para ella.
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"]')) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const width = size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-lg" : "sm:max-w-md";

  const body = (
    <>
      <div className="p-5 space-y-4 overflow-y-auto overscroll-contain min-h-0 flex-1">{children}</div>
      {footer && (
        <div className="px-5 py-4 border-t shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${width} max-h-[92dvh] flex flex-col overflow-hidden bg-surface
          rounded-t-[20px] sm:rounded-[20px] shadow-2xl shadow-black/60 animate-sheet-in`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Agarradera de hoja (iOS) */}
        <span className="sm:hidden mx-auto mt-2 w-9 h-1 rounded-full bg-white/20 shrink-0" aria-hidden />

        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b shrink-0">
          <div className="min-w-0">
            <p className="font-semibold text-[17px] truncate">{title}</p>
            {subtitle && <div className="text-[13px] text-muted mt-0.5">{subtitle}</div>}
          </div>
          <IconButton icon={X} label="Cerrar" onClick={onClose} size={16} className="w-8 h-8 -mr-1 bg-fill shrink-0" />
        </div>

        {onSubmit ? (
          <form
            noValidate
            className="flex flex-col min-h-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            {body}
          </form>
        ) : (
          body
        )}
      </div>
    </div>
  );
}

/**
 * Botones del pie de un modal: Cancelar + acción principal.
 * La principal es de tipo "submit" (el modal debe tener `onSubmit`);
 * sin `confirmLabel` solo se muestra el botón para cerrar.
 */
export function ModalActions({
  onCancel,
  confirmLabel,
  busyLabel = "Guardando…",
  busy = false,
  disabled = false,
  cancelLabel = "Cancelar",
}: {
  onCancel: () => void;
  confirmLabel?: string;
  busyLabel?: string;
  busy?: boolean;
  /** Deshabilita la acción principal (ej. faltan datos obligatorios). */
  disabled?: boolean;
  cancelLabel?: string;
}) {
  return (
    <div className="flex gap-2">
      <Button className="flex-1" onClick={onCancel}>
        {cancelLabel}
      </Button>
      {confirmLabel && (
        <Button type="submit" variant="primary" className="flex-1" loading={busy} loadingText={busyLabel} disabled={disabled}>
          {confirmLabel}
        </Button>
      )}
    </div>
  );
}
