"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { fetchAlerts, type AlertSummary } from "@/lib/alerts";
import AlertsNotice from "./AlertsNotice";

/**
 * Ya se mostró el aviso en esta carga de la página: al cerrarlo no vuelve
 * a salir al cambiar de pantalla, solo la próxima vez que se entre a la app.
 */
let announced = false;

type AlertsCtx = {
  /** null mientras carga. */
  summary: AlertSummary | null;
  open: boolean;
  /** Abre el aviso (campana) con los datos al día. */
  show: () => void;
};

const Ctx = createContext<AlertsCtx | null>(null);

/**
 * Avisos de "Requiere atención": al entrar a la app, en la pantalla que sea,
 * se muestran como notificación (Ver / Aceptar / Cancelar). Después quedan
 * en la campana del menú.
 */
export function AlertsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [version, setVersion] = useState(0);
  const [phase, setPhase] = useState<"waiting" | "open" | "closed">(() => (announced ? "closed" : "waiting"));

  // Se cuentan de nuevo al cambiar de pantalla y al volver a la app (por si
  // se resolvió algo). Sin mensajes de error: si falla, queda lo último.
  useEffect(() => {
    let cancelled = false;
    fetchAlerts().then(
      (s) => {
        if (!cancelled) setSummary(s);
      },
      () => {}
    );
    return () => {
      cancelled = true;
    };
  }, [pathname, version]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setVersion((v) => v + 1);
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  // Al entrar: en cuanto llegan los datos, si hay pendientes se avisa.
  if (phase === "waiting" && summary) {
    setPhase(summary.total > 0 ? "open" : "closed");
  }

  const show = useCallback(() => {
    setPhase("open");
    setVersion((v) => v + 1);
  }, []);

  const close = useCallback(() => {
    announced = true;
    setPhase("closed");
  }, []);

  return (
    <Ctx.Provider value={{ summary, open: phase === "open", show }}>
      {children}
      {phase === "open" && summary && <AlertsNotice summary={summary} onClose={close} />}
    </Ctx.Provider>
  );
}

export function useAlerts() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAlerts debe usarse dentro de <AlertsProvider>");
  return ctx;
}
