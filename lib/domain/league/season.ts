import type { Battle, LeagueEvent } from "./types";

/** Estado de la temporada, leído de la hoja Config. */
export type SeasonInfo = {
  /** La temporada terminó: la portada y el ranking muestran al campeón de la liga. */
  closed: boolean;
  /** Nombre visible, p. ej. "Temporada 1". Si Config no lo trae, "Temporada <año>". */
  label: string;
  /** Qué decir mientras no hay fechas (p. ej. cuándo vuelve la liga). */
  nextNote: string;
  /** Nacional a la que clasifica el ranking; null si Config no la define. */
  nationals: Nationals | null;
};

export type Nationals = {
  /** P. ej. "Nacional 2027". */
  name: string;
  /** Cuántos clasifican (los primeros del ranking). */
  spots: number;
  /** Temporada cuyo ranking clasifica, p. ej. "Temporada 2". */
  season: string;
  /** El ranking que se está mostrando es el clasificatorio (se marca el corte). */
  live: boolean;
};

const DEFAULT_NEXT_NOTE = "La próxima temporada se anuncia pronto.";

/**
 * Config → temporada. Claves opcionales en la hoja Config:
 *   seasonClosed   TRUE cuando terminó la temporada
 *   seasonLabel    "Temporada 1"
 *   seasonNextNote "La Temporada 2 arranca en 2027."
 *   nacionalNombre    "Nacional 2027"
 *   nacionalCupos     16
 *   nacionalTemporada "Temporada 2"
 */
export function getSeasonInfo(config: Record<string, string> | undefined, now: Date = new Date()): SeasonInfo {
  const closed = String(config?.seasonClosed ?? "").trim().toLowerCase() === "true";
  const label = config?.seasonLabel?.trim() || `Temporada ${now.getFullYear()}`;
  return {
    closed,
    label,
    nextNote: config?.seasonNextNote?.trim() || DEFAULT_NEXT_NOTE,
    nationals: getNationals(config, label, closed),
  };
}

/**
 * Marca las batallas que no son de la temporada del ranking (la de `seasonLabel`),
 * para que los cruces de un año no desempaten la tabla del siguiente. Sin número
 * de temporada en Config o en Eventos, no se excluye nada.
 */
export function markOtherSeasons(
  battles: Battle[],
  events: LeagueEvent[],
  config: Record<string, string> | undefined
): Battle[] {
  const current = Number(config?.seasonLabel?.match(/\d+/)?.[0]);
  if (!current) return battles;
  const seasonOf = new Map(events.map((e) => [e.eventId, e.temporada ?? 0]));
  return battles.map((b) => {
    const season = seasonOf.get(b.eventId);
    return season && season !== current ? { ...b, fueraDeTemporada: true } : b;
  });
}

function getNationals(config: Record<string, string> | undefined, label: string, closed: boolean): Nationals | null {
  const name = config?.nacionalNombre?.trim();
  const spots = Number(config?.nacionalCupos);
  if (!name || !Number.isInteger(spots) || spots <= 0) return null;
  const season = config?.nacionalTemporada?.trim() || label;
  return { name, spots, season, live: !closed && season.toLowerCase() === label.toLowerCase() };
}
