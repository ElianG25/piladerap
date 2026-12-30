import type { LeagueEvent, Registration } from "./types";

/** Estados que ocupan sitio; "cancelado" en la hoja libera el asiento. */
const LIVE = ["pendiente", "confirmado", "inscrito"];

export type Transport = {
  info: string;
  price: string;
  total: number;
  free: number;
};

/** Transporte privado de una fecha, o null si la fecha no lo tiene. */
export function getTransport(event: LeagueEvent | null | undefined, registrations: Registration[]): Transport | null {
  const total = event?.transporteCupos ?? 0;
  if (!event || total <= 0) return null;
  const taken = registrations.filter(
    (r) => r.eventId === event.eventId && r.transporte && LIVE.includes(r.estado)
  ).length;
  return {
    info: event.transporteInfo?.trim() ?? "",
    price: formatPrice(event.transportePrecio),
    total,
    free: Math.max(0, total - taken),
  };
}

/** AKAs de los MCs anotados en una fecha (el público no aparece). */
export function signedUpMcs(registrations: Registration[], eventId: string | undefined): string[] {
  return registrations
    .filter((r) => r.eventId === eventId && r.tipo !== "publico" && LIVE.includes(r.estado))
    .map((r) => r.alias)
    .filter(Boolean);
}

/** "300" → "RD$300"; cualquier otro texto se respeta. */
export function formatPrice(value: string | undefined): string {
  const text = value?.trim() ?? "";
  return /^\d+$/.test(text) ? `RD$${text}` : text;
}

/** Solo afiches propios (/flyers/...) o enlaces https: nada de otros esquemas desde la hoja. */
export function flyerUrl(event: LeagueEvent | null | undefined): string | null {
  const url = event?.flyer?.trim() ?? "";
  return /^\/(?!\/)/.test(url) || url.startsWith("https://") ? url : null;
}
