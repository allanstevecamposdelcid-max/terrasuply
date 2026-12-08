/* =====================
   WHATSAPP — automatiza el mensaje que se enviaba a mano
   con el link de seguimiento del pedido.
===================== */

/** URL pública de seguimiento de un pedido. */
export function trackingUrl(orderNumber: number): string {
  const site =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${site}/seguimiento/${orderNumber}`;
}

/**
 * Normaliza un teléfono a formato internacional para wa.me.
 * Un número de 8 dígitos se asume de Guatemala (+502).
 */
export function waPhone(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 8) return "502" + digits;
  return digits;
}

export function waLink(phone: string | null | undefined, message: string): string | null {
  const p = waPhone(phone);
  if (!p) return null;
  return `https://wa.me/${p}?text=${encodeURIComponent(message)}`;
}

export function trackingMessage(customerName: string, orderNumber: number): string {
  const firstName = customerName.trim().split(/\s+/)[0] || "";
  return (
    `¡Hola ${firstName}! 👋 Gracias por tu pedido en Terra Suply.\n` +
    `Tu número de pedido es #${orderNumber}.\n` +
    `Puedes ver el estado aquí: ${trackingUrl(orderNumber)}`
  );
}
