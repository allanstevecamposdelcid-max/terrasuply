"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { useTyping } from "@/lib/hooks";
import { NAV_SECTIONS, activeHref, type NavItem } from "./layout/nav";

const byHref = (href: string) =>
  NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.href === href) as NavItem;

// Accesos rápidos del móvil; el resto está en el drawer (botón ☰ arriba).
const LEFT = [byHref("/"), byHref("/ventas")];
const RIGHT = [byHref("/inventario"), byHref("/caja")];

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex-1 flex flex-col items-center justify-center gap-0.5 h-full transition-colors
        ${active ? "text-accent" : "text-faint"}`}
    >
      <Icon size={23} strokeWidth={active ? 2.3 : 1.9} />
      <span className="text-[10px] font-medium">{item.short ?? item.label}</span>
    </Link>
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname();
  const current = activeHref(pathname);

  // Con el teclado abierto la barra quedaría flotando encima de él y
  // taparía listas y campos: se oculta mientras se escribe.
  const typing = useTyping();

  return (
    <nav
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe
        bg-sidebar/85 backdrop-blur-xl border-t border-line transition-transform duration-200
        ${typing ? "translate-y-[calc(100%+2rem)]" : ""}`}
      aria-label="Accesos rápidos"
      aria-hidden={typing}
    >
      <div className="h-16 flex items-stretch px-1">
        {LEFT.map((i) => (
          <Tab key={i.href} item={i} active={current === i.href} />
        ))}

        <div className="flex-1 flex flex-col items-center justify-center">
          <Link
            href="/ventas/nueva"
            aria-label="Nueva venta"
            aria-current={current === "/ventas/nueva" ? "page" : undefined}
            className="w-12 h-12 -mt-6 rounded-full flex items-center justify-center bg-accent text-white
              shadow-lg shadow-shade/50 ring-4 ring-page transition-transform active:scale-95"
          >
            <Plus size={24} strokeWidth={2.5} />
          </Link>
          <span
            className={`text-[10px] font-medium mt-0.5 ${current === "/ventas/nueva" ? "text-accent" : "text-faint"}`}
          >
            Nueva
          </span>
        </div>

        {RIGHT.map((i) => (
          <Tab key={i.href} item={i} active={current === i.href} />
        ))}
      </div>
    </nav>
  );
}
