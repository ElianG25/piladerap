/** Estado de la temporada, leído de la hoja Config (sin cambiar el modelo de datos). */
export type SeasonInfo = {
  /** La temporada terminó: la portada y el ranking muestran al campeón de la liga. */
  closed: boolean;
  /** Nombre visible, p. ej. "Temporada 1". Si Config no lo trae, "Temporada <año>". */
  label: string;
  /** Qué decir mientras no hay fechas (p. ej. cuándo vuelve la liga). */
  nextNote: string;
};

const DEFAULT_NEXT_NOTE = "La próxima temporada se anuncia pronto.";

/**
 * Config → temporada. Claves opcionales en la hoja Config:
 *   seasonClosed   TRUE cuando terminó la temporada
 *   seasonLabel    "Temporada 1"
 *   seasonNextNote "La Temporada 2 arranca en 2027."
 */
export function getSeasonInfo(config: Record<string, string> | undefined, now: Date = new Date()): SeasonInfo {
  const closed = String(config?.seasonClosed ?? "").trim().toLowerCase() === "true";
  return {
    closed,
    label: config?.seasonLabel?.trim() || `Temporada ${now.getFullYear()}`,
    nextNote: config?.seasonNextNote?.trim() || DEFAULT_NEXT_NOTE,
  };
}
