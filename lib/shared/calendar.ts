import type { LeagueEvent } from "@/lib/domain/league/types";
import { parseEventDate } from "@/lib/domain/league/eventTime";

const pad = (n: number) => String(n).padStart(2, "0");

/** Fecha local "flotante" para iCalendar: 20261102T150000 (sin zona; el calendario la toma como hora local). */
function icsLocal(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

const escapeIcs = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

function veventLines(ev: LeagueEvent): string[] | null {
  const start = parseEventDate(ev.fechaEvento, ev.horaEvento);
  if (!start) return null;
  return [
    "BEGIN:VEVENT",
    `UID:${ev.eventId}@piladerap.vercel.app`,
    `DTSTAMP:${icsLocal(new Date())}`,
    `DTSTART:${icsLocal(start)}`,
    "DURATION:PT4H",
    `SUMMARY:${escapeIcs(`Pila de Ra' · ${ev.titulo || ev.label || "Fecha"}`)}`,
    ev.ubicacion ? `LOCATION:${escapeIcs(ev.ubicacion)}` : "",
    "END:VEVENT",
  ].filter(Boolean);
}

function wrapCalendar(body: string[], name?: string): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Pila de Ra'//Liga//ES",
    name ? `X-WR-CALNAME:${escapeIcs(name)}` : "",
    ...body,
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

/** Archivo .ics de una fecha de la liga, o null si la hoja no trae una fecha válida. */
export function buildEventIcs(ev: LeagueEvent): string | null {
  const lines = veventLines(ev);
  return lines ? wrapCalendar(lines) : null;
}

/** Calendario completo de la liga (todas las fechas con día válido), para suscribirse desde el teléfono. */
export function buildCalendarIcs(events: LeagueEvent[]): string {
  const body = events.filter((e) => e.estado !== "oculta" && e.visible).flatMap((e) => veventLines(e) ?? []);
  return wrapCalendar(body, "Pila de Ra' · Liga de freestyle");
}

/** Enlace a Google Maps buscando el lugar de la fecha. */
export function mapsUrl(place: string): string {
  // Las fechas de Santo Domingo no escriben la ciudad; las de fuera sí.
  const query = /santiago|santo domingo/i.test(place) ? place : `${place}, Santo Domingo`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
