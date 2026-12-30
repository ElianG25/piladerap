import { buildWhatsappMessage, type RegistrationContext } from "@/lib/domain/league/registrationMessage";
import { formatEventDate } from "@/lib/shared/format";

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type RegistrationNotification = {
  nombre: string;
  alias: string;
  telefono: string;
  instagram: string;
  eventId: string;
  tipo?: "mc" | "publico";
  transporte?: boolean;
};

/**
 * Notificación best-effort a Telegram: nunca rechaza, pero hay que esperarla.
 * En serverless, un fetch sin await puede cortarse al enviar la respuesta.
 */
export async function notifyRegistration(input: RegistrationNotification, context: RegistrationContext = {}): Promise<void> {
  const token = process.env.TELEGRAM_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("Telegram sin configurar: faltan TELEGRAM_TOKEN o TELEGRAM_CHAT_ID");
    return;
  }

  const publico = input.tipo === "publico";
  const { event } = context;
  const hasTransport = (event?.transporteCupos ?? 0) > 0 || Boolean(input.transporte);
  const eventName = event
    ? [event.titulo, event.fechaEvento ? formatEventDate(event.fechaEvento) : ""].filter(Boolean).join(" · ")
    : input.eventId;

  const whatsappLink =
    "https://api.whatsapp.com/send?phone=1" +
    input.telefono +
    "&text=" +
    encodeURIComponent(buildWhatsappMessage(input, context));

  const text = [
    publico ? "🚌 <b>RESERVA DE TRANSPORTE (público)</b>" : "🔥 <b>NUEVA INSCRIPCIÓN</b>",
    "",
    "👤 <b>Nombre:</b> " + escapeHtml(input.nombre),
    publico ? null : "🎤 <b>Alias:</b> " + escapeHtml(input.alias),
    "📱 <b>Teléfono:</b> " + escapeHtml(input.telefono),
    "📸 <b>Instagram:</b> " + escapeHtml(input.instagram || "No IG ❌"),
    hasTransport ? "🚌 <b>Transporte:</b> " + (input.transporte ? "SÍ, pendiente de pago" : "No, llega por su cuenta") : null,
    eventName ? "📆 <b>Evento:</b> " + escapeHtml(eventName) : null,
    "",
    '👉 <a href="' + escapeHtml(whatsappLink) + '">Escribir por WhatsApp</a>',
  ]
    .filter((line) => line !== null)
    .join("\n");

  const request = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Sin vista previa: el enlace de WhatsApp metía una tarjeta enorme en cada aviso.
    body: JSON.stringify({ chat_id: chatId, parse_mode: "HTML", text, link_preview_options: { is_disabled: true } }),
    cache: "no-store" as const,
    signal: AbortSignal.timeout(5000),
  };

  try {
    const res = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", request);
    if (!res.ok) console.error("Telegram rechazó el aviso:", res.status, await res.text());
  } catch (err: unknown) {
    console.error("Telegram error:", err);
  }
}
