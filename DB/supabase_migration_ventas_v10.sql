-- ============================================================
--  TerraSupply — Migración v10: categorías y fotos de productos
--  Ejecuta este script en: Supabase → SQL Editor → New Query
--  (Aplícalo después de supabase_migration_ventas_v9.sql)
--
--  Inventario agrupa los productos por categoría y muestra su
--  foto. Las fotos se suben al bucket existente "sale-images"
--  (archivos "producto-…"), así que no hace falta otro bucket.
--  Es el mismo SQL que ofrece la app (src/lib/catalog.ts).
-- ============================================================

alter table public.products
  add column if not exists category text;

alter table public.products
  add column if not exists image_url text;

create index if not exists products_category_idx
  on public.products (category);

-- Categoría inicial según el nombre (solo productos sin categoría)
update public.products set category = 'Playeras'  where category is null and name ~* '^\s*(playera|camiseta|camisa|blusa|polo)';
update public.products set category = 'Sudaderos' where category is null and name ~* '^\s*(sudadero|sudadera|sueter)';
update public.products set category = 'Hoodies'   where category is null and name ~* '^\s*(hoodie|buzo)';
update public.products set category = 'Pans'      where category is null and name ~* '^\s*(pans|pants|jogger|pantalon)';
update public.products set category = 'Empaque'   where category is null and name ~* '^\s*(bolsa|caja|empaque)';

-- Que la API de Supabase vea las columnas nuevas de inmediato
notify pgrst, 'reload schema';

-- ─────────────────────────────────────────
--  FIN DE LA MIGRACIÓN
-- ─────────────────────────────────────────
