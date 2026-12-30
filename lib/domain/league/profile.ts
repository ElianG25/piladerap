import type { Battle } from "./types";
import { battlePoints, isNonScoring, isReplica, isThirdPlace } from "./scoring";
import { roundRank } from "./rounds";

const norm = (s: string) => s.trim().toLowerCase();

export type McBattleResult = {
  battle: Battle;
  rival: string;
  won: boolean;
  replica: boolean;
  puntos: number;
  /** Batalla por el tercer puesto: da 1 punto extra al ganador y no cuenta como victoria ni derrota. */
  tercerPuesto: boolean;
  /** Filtro o desempate: no suma puntos ni cuenta en el récord. */
  sinPuntos: boolean;
};

/** Batallas de un MC (1 vs 1 con ganador definido), de la fecha más reciente a la más vieja. */
export function getMcBattles(battles: Battle[], alias: string): McBattleResult[] {
  const me = norm(alias);
  const out: McBattleResult[] = [];
  for (const battle of battles) {
    if (battle.estado === "oculta" || !battle.ganador || !battle.perdedor) continue;
    const won = norm(battle.ganador) === me;
    const lost = norm(battle.perdedor) === me;
    if (!won && !lost) continue;
    out.push({
      battle,
      rival: won ? battle.perdedor : battle.ganador,
      won,
      replica: isReplica(battle.tipoResultado),
      puntos: battlePoints(battle.tipoResultado, won, battle.ronda),
      tercerPuesto: isThirdPlace(battle.ronda),
      sinPuntos: isNonScoring(battle.ronda),
    });
  }
  return out.sort((a, b) => {
    if (a.battle.eventId !== b.battle.eventId) return b.battle.eventId.localeCompare(a.battle.eventId);
    return roundRank(b.battle.ronda) - roundRank(a.battle.ronda);
  });
}

const cuenta = (r: McBattleResult) => !r.tercerPuesto && !r.sinPuntos;

export function summarizeMcBattles(results: McBattleResult[]) {
  return results.reduce(
    // El tercer puesto suma su punto extra, pero no entra en victorias, derrotas ni réplicas
    (acc, r) => ({
      puntos: acc.puntos + r.puntos,
      victorias: acc.victorias + (cuenta(r) && r.won ? 1 : 0),
      derrotas: acc.derrotas + (cuenta(r) && !r.won ? 1 : 0),
      replicas: acc.replicas + (cuenta(r) && r.replica ? 1 : 0),
    }),
    { puntos: 0, victorias: 0, derrotas: 0, replicas: 0 }
  );
}
