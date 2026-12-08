export type Product = {
  id: string;
  name: string;
  sku: string | null;
  supplier: string | null;
  stock: number;
  min_stock: number;
  cost: number;
  price: number;
  active?: boolean;
  /** Columnas nuevas: pueden no existir todavía en la base de datos. */
  category?: string | null;
  image_url?: string | null;
};
