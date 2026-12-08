"use client";

import { useState } from "react";
import { Copy, ExternalLink, ImagePlus, X } from "lucide-react";
import { CATALOG_SQL, sqlEditorUrl } from "@/lib/catalog";
import { copyText } from "@/lib/clipboard";
import { toast } from "@/lib/feedback";
import { useStoredValue, writeStored } from "@/lib/hooks";
import Button, { IconButton } from "@/components/ui/Button";

const HIDDEN_KEY = "ts_catalog_notice_hidden";

/**
 * Aviso para activar fotos y categorías: la base de datos necesita dos
 * columnas nuevas y eso solo se puede hacer desde Supabase (una vez).
 */
export default function CatalogSetupNotice() {
  const [showSql, setShowSql] = useState(false);
  const hidden = useStoredValue(HIDDEN_KEY, "session") === "1";
  const editorUrl = sqlEditorUrl();

  if (hidden) return null;

  async function copySql() {
    if (await copyText(CATALOG_SQL)) toast.success("SQL copiado. Pégalo en Supabase y presiona Run");
    else {
      setShowSql(true);
      toast.error("No se pudo copiar: selecciona el texto y cópialo a mano");
    }
  }

  return (
    <section className="card p-4 md:p-5 space-y-3" aria-label="Activar fotos y categorías">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-[11px] bg-accent text-white flex items-center justify-center shrink-0" aria-hidden>
          <ImagePlus size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">Activa fotos y categorías</p>
          <p className="text-[13px] text-muted mt-0.5 leading-relaxed">
            Falta un paso único en la base de datos: copia el SQL, pégalo en el editor SQL de Supabase y
            presiona <span className="font-semibold text-fg">Run</span>. Después recarga esta página. Los
            productos se ordenan solos en categorías según su nombre.
          </p>
        </div>
        <IconButton
          icon={X}
          label="Ocultar por ahora"
          className="-mr-2 -mt-2 shrink-0"
          onClick={() => writeStored(HIDDEN_KEY, "1", "session")}
        />
      </div>

      <div className="flex flex-wrap gap-2 pl-[52px]">
        <Button size="sm" variant="primary" icon={Copy} onClick={copySql}>
          Copiar SQL
        </Button>
        {editorUrl && (
          <a href={editorUrl} target="_blank" rel="noopener noreferrer" className="btn btn-soft btn-sm">
            <ExternalLink size={15} aria-hidden /> Abrir Supabase
          </a>
        )}
        <Button size="sm" variant="ghost" className="text-muted" onClick={() => setShowSql((v) => !v)}>
          {showSql ? "Ocultar SQL" : "Ver SQL"}
        </Button>
      </div>

      {showSql && (
        <pre className="card-soft p-3 text-[12px] leading-relaxed overflow-x-auto text-muted select-all">
          <code>{CATALOG_SQL}</code>
        </pre>
      )}
    </section>
  );
}
