"use client";

import { useEffect, useState } from "react";
import { User, Phone, MapPin, Mail } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import Field from "@/components/ui/Field";
import Combobox from "@/components/ui/Combobox";

export type CustomerData = { name: string; phone: string; address: string; email: string };

type PastCustomer = {
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  customer_email: string | null;
};

/** Clientes de ventas anteriores (el registro más reciente de cada nombre). */
async function fetchPastCustomers(): Promise<PastCustomer[]> {
  const { data } = await supabase
    .from("sales")
    .select("customer_name,customer_phone,customer_address,customer_email")
    .order("created_at", { ascending: false })
    .limit(1000);

  const seen = new Map<string, PastCustomer>();
  for (const c of (data as PastCustomer[]) || []) {
    const key = c.customer_name?.trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, c);
  }
  return Array.from(seen.values());
}

/**
 * Datos del cliente con autocompletado: al elegir un cliente que ya
 * compró antes se llenan teléfono, dirección y email automáticamente.
 */
export default function CustomerFields({
  value,
  onChange,
  fields = ["phone", "address", "email"],
  label = "Nombre del cliente",
}: {
  value: CustomerData;
  onChange: (v: CustomerData) => void;
  fields?: ("phone" | "address" | "email")[];
  label?: string;
}) {
  const [past, setPast] = useState<PastCustomer[]>([]);

  useEffect(() => {
    fetchPastCustomers().then(setPast);
  }, []);

  const set = (k: keyof CustomerData) => (v: string) => onChange({ ...value, [k]: v });

  return (
    <div className="space-y-3">
      <Field label={label} hint={past.length > 0 ? "Escribe 2 letras para buscar clientes anteriores" : undefined}>
        <Combobox
          value={value.name}
          onChange={set("name")}
          options={past}
          getKey={(c) => c.customer_name}
          getLabel={(c) => c.customer_name}
          minChars={2}
          icon={<User size={16} />}
          placeholder="Ej: María López"
          renderOption={(c) => (
            <div className="min-w-0">
              <p className="font-medium truncate">{c.customer_name}</p>
              {(c.customer_phone || c.customer_address) && (
                <p className="text-xs text-muted truncate">
                  {[c.customer_phone, c.customer_address].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          )}
          onSelect={(c) =>
            onChange({
              name: c.customer_name,
              phone: c.customer_phone ?? value.phone,
              address: c.customer_address ?? value.address,
              email: c.customer_email ?? value.email,
            })
          }
        />
      </Field>

      <div className={`grid gap-3 ${fields.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {fields.includes("phone") && (
          <div className="input-group">
            <Phone size={16} className="text-muted shrink-0" />
            <input
              className="input-bare w-full"
              type="tel"
              inputMode="tel"
              value={value.phone}
              onChange={(e) => set("phone")(e.target.value)}
              placeholder="Teléfono (opcional)"
            />
          </div>
        )}
        {fields.includes("email") && (
          <div className="input-group">
            <Mail size={16} className="text-muted shrink-0" />
            <input
              className="input-bare w-full"
              type="email"
              inputMode="email"
              value={value.email}
              onChange={(e) => set("email")(e.target.value)}
              placeholder="Email (opcional)"
            />
          </div>
        )}
        {fields.includes("address") && (
          <div className="input-group sm:col-span-2">
            <MapPin size={16} className="text-muted shrink-0" />
            <input
              className="input-bare w-full"
              value={value.address}
              onChange={(e) => set("address")(e.target.value)}
              placeholder="Dirección (opcional)"
            />
          </div>
        )}
      </div>
    </div>
  );
}
