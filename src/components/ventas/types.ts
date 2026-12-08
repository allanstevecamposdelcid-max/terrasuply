import type { OrderStatus } from "@/lib/finance";

export type SaleItem = {
  id: string;
  product_id: string | null;
  qty: number;
  unit_price: number;
  unit_cost: number;
  product_name: string;
  image_url: string | null;
};

export type Sale = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  customer_email: string | null;
  description: string | null;
  total: number;
  dtf_cost: number | null;
  shipping_cost: number;
  other_supplies_cost: number;
  advance_payment: number;
  delivery_date: string | null;
  status: OrderStatus;
  created_at: string;
  sale_items: SaleItem[];
};

export const SALE_SELECT = `
  id, order_number, customer_name, customer_phone, customer_address, customer_email,
  description, total, dtf_cost, shipping_cost, other_supplies_cost, advance_payment,
  delivery_date, status, created_at,
  sale_items ( id, product_id, qty, unit_price, unit_cost, product_name, image_url )
`;
