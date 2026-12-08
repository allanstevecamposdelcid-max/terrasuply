import { supabase } from "./supabaseClient";

/** Mismo almacenamiento que las fotos de diseño de las ventas. */
const BUCKET = "sale-images";

/**
 * Achica una foto antes de subirla: las del celular pesan 3–5 MB y en la
 * lista de inventario se ven en miniatura. Queda en JPEG de máx. 900 px
 * (~100 KB), así la pantalla carga rápido aun con datos móviles.
 * Si el navegador no puede procesarla, se sube la original.
 */
export async function compressImage(file: File, maxSize = 900, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    // Si por algún motivo quedó más pesada, se usa la original.
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** Sube la foto de un producto (ya comprimida) y devuelve su URL pública. */
export async function uploadProductImage(file: File): Promise<{ url: string } | { error: string }> {
  const blob = await compressImage(file);
  const ext = blob.type === "image/jpeg" ? "jpg" : file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `producto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: blob.type || file.type });
  if (error) return { error: error.message };
  return { url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}
