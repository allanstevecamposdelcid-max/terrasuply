"use client";

import { useEffect, useId } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { closeConfirm, toast, usePendingConfirm, useToasts } from "@/lib/feedback";
import Button from "./Button";

/**
 * Dibuja los avisos (toasts) y el diálogo de confirmación de toda la app.
 * Va una sola vez en AppShell; las pantallas usan `toast` y `confirmDialog`.
 */
export default function FeedbackHost() {
  return (
    <>
      <Toaster />
      <ConfirmDialog />
    </>
  );
}

function Toaster() {
  const toasts = useToasts();

  return (
    <div
      className="fixed inset-x-0 z-[80] flex flex-col items-center gap-2 px-3 pointer-events-none
        top-[calc(env(safe-area-inset-top)+0.5rem)] md:top-auto md:bottom-6"
      aria-live="polite"
      role="status"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : undefined}
          className="pointer-events-auto w-full sm:w-auto sm:min-w-[300px] max-w-md flex items-center gap-3
            rounded-[14px] bg-surface/95 backdrop-blur-xl border border-line-strong shadow-2xl shadow-shade/70
            pl-4 pr-2 py-2 text-[14px] animate-toast"
        >
          {t.tone === "success" && <CheckCircle2 size={18} className="text-accent shrink-0" aria-hidden />}
          {t.tone === "error" && <CircleAlert size={18} className="shrink-0" aria-hidden />}
          <p className={`flex-1 min-w-0 py-1 ${t.tone === "error" ? "font-medium" : ""}`}>{t.message}</p>
          {t.action ? (
            <button
              type="button"
              className="shrink-0 px-2.5 py-1 rounded-full text-[14px] font-semibold text-accent hover:bg-fill transition"
              onClick={() => {
                t.action!.run();
                toast.dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          ) : (
            <button
              type="button"
              className="btn-icon w-8 h-8 shrink-0"
              aria-label="Cerrar aviso"
              onClick={() => toast.dismiss(t.id)}
            >
              <X size={15} aria-hidden />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function ConfirmDialog() {
  const pending = usePendingConfirm();
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConfirm(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  if (!pending) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={() => closeConfirm(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={pending.message ? messageId : undefined}
        className="w-full max-w-[340px] bg-surface rounded-[20px] shadow-2xl shadow-shade/70 p-5 text-center animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <p id={titleId} className="text-[17px] font-semibold leading-snug">
          {pending.title}
        </p>
        {pending.message && (
          <p id={messageId} className="text-[13px] text-muted mt-1.5 leading-relaxed">
            {pending.message}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 mt-5">
          {/* En acciones que borran, el foco arranca en "Cancelar" (lo más seguro). */}
          <Button onClick={() => closeConfirm(false)} autoFocus={pending.destructive}>
            {pending.cancelLabel ?? "Cancelar"}
          </Button>
          <Button
            variant={pending.destructive ? "strong" : "primary"}
            onClick={() => closeConfirm(true)}
            autoFocus={!pending.destructive}
          >
            {pending.confirmLabel ?? "Aceptar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
