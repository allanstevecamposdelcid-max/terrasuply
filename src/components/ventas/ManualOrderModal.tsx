"use client";

import { useState } from "react";
import { Calendar } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { addDaysLocalStr } from "@/lib/date";
import { failed, toast } from "@/lib/feedback";
import Modal, { ModalActions } from "@/components/ui/Modal";
import Field from "@/components/ui/Field";
import CustomerFields, { type CustomerData } from "./CustomerFields";

/* =====================
   PEDIDO MANUAL
   Crea una venta solo con datos de contacto y fecha de entrega,
   sin productos (queda rastreable en /seguimiento; los productos
   se agregan después desde "Editar venta").
===================== */

export default function ManualOrderModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [customer, setCustomer] = useState<CustomerData>({ name: "", phone: "", address: "", email: "" });
  const [description, setDescription] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(() => addDaysLocalStr(5));
  const [saving, setSaving] = useState(false);
  const canSave = customer.name.trim() !== "";

  async function save() {
    if (!canSave || saving) return;
    setSaving(true);
    const { error } = await supabase.from("sales").insert({
      customer_name: customer.name.trim(),
      customer_phone: customer.phone.trim() || null,
      customer_email: customer.email.trim() || null,
      customer_address: customer.address.trim() || null,
      description: description.trim() || null,
      delivery_date: deliveryDate || null,
    });
    setSaving(false);
    if (failed(error)) return;
    toast.success(`Pedido de ${customer.name.trim()} creado`);
    onCreated();
  }

  return (
    <Modal
      title="Pedido manual"
      subtitle="Se crea como “Pendiente”, sin productos."
      onClose={onClose}
      onSubmit={save}
      footer={
        <ModalActions
          onCancel={onClose}
          busy={saving}
          disabled={!canSave}
          confirmLabel="Crear pedido"
          busyLabel="Creando…"
        />
      }
    >
      <CustomerFields value={customer} onChange={setCustomer} fields={["phone", "email"]} />

      <Field label="Descripción (opcional)">
        <textarea
          className="w-full resize-none"
          rows={2}
          placeholder="Detalles del pedido…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <Field label="Fecha de entrega estimada" icon={<Calendar size={12} />}>
        <input type="date" className="w-full" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
      </Field>
    </Modal>
  );
}
