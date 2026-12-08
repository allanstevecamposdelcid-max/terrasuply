"use client";

import { createContext, useContext, useState } from "react";
import { Lock } from "lucide-react";
import { useStoredValue, writeStored } from "@/lib/hooks";
import Modal, { ModalActions } from "@/components/ui/Modal";
import Field from "@/components/ui/Field";

/* =====================
   BLOQUEO DE INFORMACIÓN CONFIDENCIAL (GANANCIAS)
   El sistema lo usan empleados y dueños: las cifras de
   ganancia se ocultan detrás de una contraseña compartida
   (definida en NEXT_PUBLIC_GANANCIAS_PIN) y permanecen
   visibles solo durante la sesión del navegador.
===================== */

const STORAGE_KEY = "ts_ganancias_unlocked";
const PIN = process.env.NEXT_PUBLIC_GANANCIAS_PIN ?? "";

type ProfitCtx = {
  unlocked: boolean;
  request: () => void;
};

const Ctx = createContext<ProfitCtx>({ unlocked: false, request: () => {} });

export function ProfitProvider({ children }: { children: React.ReactNode }) {
  // Se lee de sessionStorage: sigue desbloqueado al recargar la página,
  // pero se vuelve a bloquear al cerrar el navegador.
  const unlocked = useStoredValue(STORAGE_KEY, "session") === "1";
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  function request() {
    if (unlocked) return;
    setValue("");
    setError(false);
    setOpen(true);
  }

  function confirm() {
    if (PIN && value === PIN) {
      writeStored(STORAGE_KEY, "1", "session");
      setOpen(false);
    } else {
      setError(true);
    }
  }

  return (
    <Ctx.Provider value={{ unlocked, request }}>
      {children}

      {open && (
        <Modal
          title="Información confidencial"
          subtitle="Ingresa la contraseña para ver las ganancias."
          size="sm"
          onClose={() => setOpen(false)}
          onSubmit={confirm}
          footer={<ModalActions onCancel={() => setOpen(false)} confirmLabel="Ver" disabled={!value} />}
        >
          <Field label="Contraseña" icon={<Lock size={12} />} error={error ? "Contraseña incorrecta" : undefined}>
            <input
              type="password"
              autoFocus
              className={`w-full ${error ? "border-fg" : ""}`}
              value={value}
              enterKeyHint="done"
              onChange={(e) => {
                setValue(e.target.value);
                setError(false);
              }}
              placeholder="••••"
            />
          </Field>
        </Modal>
      )}
    </Ctx.Provider>
  );
}

export function useProfitGate() {
  return useContext(Ctx);
}

/**
 * Muestra `value` solo si el usuario ya desbloqueó las ganancias;
 * de lo contrario muestra un botón con candado que abre el prompt de contraseña.
 */
export function ProfitValue({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const { unlocked, request } = useProfitGate();

  if (unlocked) return <span className={className}>{value}</span>;

  // Bloqueado: siempre el mismo estilo neutro. Antes heredaba el color
  // del valor (rojo si había pérdida, verde si ganancia) y eso revelaba
  // el resultado sin la contraseña.
  return (
    <button
      type="button"
      onClick={request}
      className="inline-flex items-center gap-1.5 w-fit py-1 text-sm font-semibold text-accent hover:underline"
      title="Información confidencial — clic para desbloquear"
    >
      <Lock size={14} />
      Ver
    </button>
  );
}
