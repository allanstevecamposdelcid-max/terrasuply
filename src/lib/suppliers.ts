import { supabase } from "./supabaseClient";

/** Lista única y ordenada de proveedores ya usados en productos. */
export async function fetchSuppliers(): Promise<string[]> {
  const { data } = await supabase
    .from("products")
    .select("supplier")
    .not("supplier", "is", null);

  return Array.from(
    new Set(
      (data || [])
        .map((d) => String(d.supplier ?? "").trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));
}
