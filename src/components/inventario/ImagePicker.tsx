"use client";

import { useId, useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { uploadProductImage } from "@/lib/image";
import { toast } from "@/lib/feedback";
import Button from "@/components/ui/Button";

/**
 * Foto del producto: vista previa, elegir/cambiar (en el celular abre la
 * cámara o la galería) y quitar. La foto se achica antes de subirla.
 */
export default function ImagePicker({
  value,
  onChange,
  onBusyChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  /** Avisa mientras sube (para no guardar a medias). */
  onBusyChange?: (busy: boolean) => void;
}) {
  const id = useId();
  const [uploading, setUploading] = useState(false);

  async function onFile(file: File) {
    setUploading(true);
    onBusyChange?.(true);
    const res = await uploadProductImage(file);
    setUploading(false);
    onBusyChange?.(false);
    if ("error" in res) {
      toast.error(`No se pudo subir la foto: ${res.error}`);
      return;
    }
    onChange(res.url);
  }

  return (
    <div className="flex items-center gap-4">
      <label
        htmlFor={id}
        className={`relative w-24 h-24 rounded-[20px] overflow-hidden shrink-0 cursor-pointer flex items-center justify-center
          transition ${value ? "bg-fill" : "bg-fill border border-dashed border-line-strong hover:border-accent"}`}
        title={value ? "Cambiar foto" : "Agregar foto"}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Foto del producto" className="w-full h-full object-cover" />
        ) : (
          !uploading && (
            <span className="flex flex-col items-center gap-1 text-[11px] font-medium text-muted">
              <ImagePlus size={22} className="text-accent" />
              Agregar foto
            </span>
          )
        )}
        {uploading && (
          <span className="absolute inset-0 bg-black/55 flex items-center justify-center">
            <Loader2 size={22} className="animate-spin text-white" />
          </span>
        )}
      </label>
      <input
        id={id}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />

      <div className="min-w-0 space-y-2">
        <p className="text-[13px] text-muted leading-snug">
          {uploading ? "Subiendo foto…" : "Se muestra en el inventario y al buscar el producto."}
        </p>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className={`btn btn-soft btn-sm ${uploading ? "pointer-events-none opacity-45" : ""}`}>
            <Camera size={15} aria-hidden /> {value ? "Cambiar" : "Elegir foto"}
          </label>
          {value && !uploading && (
            <Button size="sm" variant="ghost" icon={Trash2} className="text-muted" onClick={() => onChange(null)}>
              Quitar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
