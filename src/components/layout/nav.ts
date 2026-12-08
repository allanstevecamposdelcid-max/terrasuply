import type { Route } from "next";
import {
  House,
  ShoppingCart,
  CirclePlus,
  Boxes,
  Wallet,
  Truck,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: Route;
  label: string;
  /** Etiqueta corta para la barra inferior del móvil. */
  short?: string;
  icon: LucideIcon;
};

export type NavSection = { title: string; items: NavItem[] };

/**
 * Única fuente de la navegación: sidebar, drawer y barra inferior.
 * La primera sección se muestra sin título (como en la App Store).
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "General",
    items: [
      { href: "/", label: "Inicio", icon: House },
      { href: "/ventas", label: "Ventas", icon: ShoppingCart },
      { href: "/ventas/nueva", label: "Nueva venta", short: "Nueva", icon: CirclePlus },
    ],
  },
  {
    title: "Gestión",
    items: [
      { href: "/inventario", label: "Inventario", icon: Boxes },
      { href: "/caja", label: "Caja", icon: Wallet },
    ],
  },
  {
    title: "Clientes",
    items: [{ href: "/seguimiento", label: "Seguimiento", icon: Truck }],
  },
];

const ALL_HREFS = NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.href as string));

/**
 * El item activo es el de ruta más larga que coincide: así en
 * /ventas/nueva se marca "Nueva venta" y no también "Ventas".
 */
export function activeHref(pathname: string): string | null {
  const matches = ALL_HREFS.filter(
    (h) => pathname === h || (h !== "/" && pathname.startsWith(h + "/"))
  );
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
}
