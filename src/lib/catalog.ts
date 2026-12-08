import { stockLevel, type StockInfo } from "./stock";

/* =====================
   CATÁLOGO: CATEGORÍAS E IMÁGENES DE PRODUCTOS
   Los productos se agrupan por categoría para no mostrar todo el
   inventario de una vez. La categoría es texto libre (columna
   `products.category`); si está vacía, el producto queda en
   "Sin categoría".
===================== */

export const NO_CATEGORY = "Sin categoría";

type Categorized = { category?: string | null };

export function categoryOf(p: Categorized): string {
  return p.category?.trim() || NO_CATEGORY;
}

export type CategoryGroup<T> = {
  name: string;
  items: T[];
  /** Productos en o bajo el mínimo (incluye agotados). */
  alerts: number;
  agotados: number;
  /** Hasta 4 fotos para la portada de la categoría. */
  images: string[];
};

/** Agrupa por categoría: las más grandes primero y "Sin categoría" al final. */
export function groupByCategory<T extends Categorized & StockInfo & { image_url?: string | null }>(
  items: T[]
): CategoryGroup<T>[] {
  const map = new Map<string, CategoryGroup<T>>();
  for (const p of items) {
    const name = categoryOf(p);
    let g = map.get(name);
    if (!g) {
      g = { name, items: [], alerts: 0, agotados: 0, images: [] };
      map.set(name, g);
    }
    g.items.push(p);
    const level = stockLevel(p);
    if (level !== "ok") g.alerts++;
    if (level === "agotado") g.agotados++;
    if (p.image_url && g.images.length < 4) g.images.push(p.image_url);
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.name === NO_CATEGORY) return 1;
    if (b.name === NO_CATEGORY) return -1;
    return b.items.length - a.items.length || a.name.localeCompare(b.name);
  });
}

/** Lista única y ordenada de categorías ya usadas. */
export function knownCategories(items: Categorized[]): string[] {
  return Array.from(new Set(items.map((p) => p.category?.trim() ?? "").filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
}

/* ---------- Sugerencia automática por nombre ---------- */

const strip = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** "Playeras" → "playera", "Hoodies" → "hoodi", "Pans" → "pan". */
const stem = (s: string) => strip(s).replace(/(es|s)$/, "");

/** ¿Es la misma palabra en singular/plural? (hoodie ~ Hoodies, playera ~ Playeras) */
const sameWord = (a: string, b: string) => {
  const x = stem(a);
  const y = stem(b);
  return x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x));
};

/** Palabra inicial del nombre → categoría (para productos nuevos). */
const KEYWORDS: [RegExp, string][] = [
  [/^(playera|camiseta|camisa|blusa|polo)/, "Playeras"],
  [/^(sudadero|sudadera|sueter)/, "Sudaderos"],
  [/^(hoodie|buzo)/, "Hoodies"],
  [/^(pans|pants|jogger|pantalon)/, "Pans"],
  [/^(bolsa|caja|empaque)/, "Empaque"],
  [/^(gorra|gorro)/, "Gorras"],
  [/^(taza|tarro|termo)/, "Tazas"],
];

/**
 * Propone una categoría a partir del nombre ("playera negra M" →
 * "Playeras"). Primero busca entre las categorías que ya existen, para
 * respetar cómo las escribe el usuario.
 */
export function suggestCategory(name: string, known: string[]): string | null {
  const first = strip(name).split(/\s+/)[0] ?? "";
  if (first.length < 3) return null;
  const existing = known.find((c) => sameWord(c.split(/\s+/)[0] ?? "", first));
  if (existing) return existing;
  for (const [re, category] of KEYWORDS) {
    if (re.test(first)) return category;
  }
  return null;
}

/* ---------- Activar las columnas en Supabase ---------- */

/** SQL que agrega las columnas (se ejecuta una sola vez en Supabase). */
export const CATALOG_SQL = `-- Terra Suply: categorías y fotos de productos (ejecutar una sola vez)
alter table public.products add column if not exists category text;
alter table public.products add column if not exists image_url text;
create index if not exists products_category_idx on public.products (category);

-- Categoría inicial según el nombre (solo productos sin categoría)
update public.products set category = 'Playeras'  where category is null and name ~* '^\\s*(playera|camiseta|camisa|blusa|polo)';
update public.products set category = 'Sudaderos' where category is null and name ~* '^\\s*(sudadero|sudadera|sueter)';
update public.products set category = 'Hoodies'   where category is null and name ~* '^\\s*(hoodie|buzo)';
update public.products set category = 'Pans'      where category is null and name ~* '^\\s*(pans|pants|jogger|pantalon)';
update public.products set category = 'Empaque'   where category is null and name ~* '^\\s*(bolsa|caja|empaque)';

notify pgrst, 'reload schema';
`;

/** Enlace al editor SQL del proyecto de Supabase configurado en la app. */
export function sqlEditorUrl(): string | null {
  const ref = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").match(/^https:\/\/([a-z0-9]+)\.supabase\.co/i)?.[1];
  return ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : null;
}

/** ¿El error dice que faltan las columnas nuevas? */
export function isMissingCatalogColumn(message: string | undefined): boolean {
  return /(category|image_url)/.test(message ?? "") && /(does not exist|schema cache|Could not find)/i.test(message ?? "");
}
