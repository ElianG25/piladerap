import { formatPrice } from "@/lib/domain/league/signup";
import type { Nationals } from "@/lib/domain/league/season";
import type { LeagueEvent } from "@/lib/domain/league/types";
import { mapsUrl } from "@/lib/shared/calendar";
import { formatEventDate } from "@/lib/shared/format";

export type RegistrationContext = {
  event?: LeagueEvent | null;
  nationals?: Nationals | null;
};

type Recipient = {
  nombre: string;
  alias: string;
  tipo?: "mc" | "publico";
  transporte?: boolean;
};

/** Mensaje de WhatsApp ya redactado que el organizador le envía a quien se anotó. */
export function buildWhatsappMessage(person: Recipient, { event, nationals }: RegistrationContext = {}): string {
  const publico = person.tipo === "publico";
  const hasTransport = (event?.transporteCupos ?? 0) > 0;
  const price = formatPrice(event?.precioInscripcion);
  const ridePrice = formatPrice(event?.transportePrecio);

  const details: string[] = [];
  if (event?.fechaEvento) details.push(`📆 *Fecha:* ${formatEventDate(event.fechaEvento)}`);
  if (event?.horaEvento) details.push(`🕒 *Hora:* ${event.horaEvento}`);
  if (!publico && price) {
    const atTheDoor = hasTransport && !person.transporte ? " (se paga en el evento)" : "";
    details.push(`💰 *Inscripción:* ${price}${atTheDoor}`);
  }
  if (person.transporte) {
    details.push(
      `🚌 *Transporte:* ${ridePrice ? `${ridePrice}${publico ? "" : ", aparte de la inscripción"}. ` : ""}` +
        "Tu asiento queda pendiente: te confirmamos el precio y los datos para transferir antes del viaje."
    );
  }

  return [
    publico
      ? `🚌 Recibimos tu reserva del transporte de Pila de Ra', *${person.nombre}*`
      : `🔥 Gracias por inscribirte en Pila de Ra', *${person.alias}*`,
    "🎤 Nos vemos en la plaza",
    event?.ubicacion ? `📍 *Ubicación:*\n${event.ubicacion}\n${mapsUrl(event.ubicacion)}` : "",
    details.join("\n"),
    !publico && nationals
      ? `🏆 Rumbo a la ${nationals.name}: clasifican los ${nationals.spots} primeros del ranking de la ${nationals.season}.`
      : "",
    publico ? "⚠️ *Confírmame tu asistencia*." : "⚠️ Llega temprano y *confírmame tu asistencia*.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
