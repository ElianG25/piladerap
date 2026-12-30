import { describe, it, expect } from "vitest";
import { getSeasonInfo, markOtherSeasons } from "./season";
import type { Battle, LeagueEvent } from "./types";

describe("getSeasonInfo", () => {
  const now = new Date("2026-12-01T12:00:00Z");

  it("sin claves en Config: temporada en curso con el año como nombre", () => {
    expect(getSeasonInfo(undefined, now)).toMatchObject({ closed: false, label: "Temporada 2026" });
    expect(getSeasonInfo({}, now).closed).toBe(false);
  });

  it("seasonClosed solo cierra con TRUE (sin importar mayúsculas)", () => {
    expect(getSeasonInfo({ seasonClosed: "TRUE" }, now).closed).toBe(true);
    expect(getSeasonInfo({ seasonClosed: " true " }, now).closed).toBe(true);
    expect(getSeasonInfo({ seasonClosed: "FALSE" }, now).closed).toBe(false);
    expect(getSeasonInfo({ seasonClosed: "" }, now).closed).toBe(false);
  });

  it("usa el nombre y la nota de Config cuando existen", () => {
    const s = getSeasonInfo({ seasonLabel: "Temporada 1", seasonNextNote: "La Temporada 2 arranca en 2027." }, now);
    expect(s.label).toBe("Temporada 1");
    expect(s.nextNote).toBe("La Temporada 2 arranca en 2027.");
  });

  it("la Nacional solo aparece con nombre y cupos válidos", () => {
    expect(getSeasonInfo({}, now).nationals).toBeNull();
    expect(getSeasonInfo({ nacionalNombre: "Nacional 2027", nacionalCupos: "0" }, now).nationals).toBeNull();
  });

  it("el corte solo se marca sobre el ranking de la temporada clasificatoria", () => {
    const config = { nacionalNombre: "Nacional 2027", nacionalCupos: "16", nacionalTemporada: "Temporada 2" };
    expect(getSeasonInfo({ ...config, seasonLabel: "Temporada 1", seasonClosed: "TRUE" }, now).nationals?.live).toBe(false);
    expect(getSeasonInfo({ ...config, seasonLabel: "Temporada 1" }, now).nationals?.live).toBe(false);
    expect(getSeasonInfo({ ...config, seasonLabel: "Temporada 2" }, now).nationals).toEqual({
      name: "Nacional 2027", spots: 16, season: "Temporada 2", live: true,
    });
  });
});

describe("markOtherSeasons", () => {
  const events = [{ eventId: "a", temporada: 1 }, { eventId: "b", temporada: 2 }, { eventId: "c" }] as LeagueEvent[];
  const battles = events.map((e) => ({ eventId: e.eventId }) as Battle);
  const marked = (seasonLabel?: string) =>
    markOtherSeasons(battles, events, seasonLabel ? { seasonLabel } : {}).map((b) => Boolean(b.fueraDeTemporada));

  it("aparta las batallas de otra temporada y deja las que no dicen cuál son", () => {
    expect(marked("Temporada 2")).toEqual([true, false, false]);
  });

  it("sin temporada en Config no aparta nada", () => {
    expect(marked()).toEqual([false, false, false]);
  });
});
