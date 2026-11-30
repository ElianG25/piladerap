import { describe, it, expect } from "vitest";
import { getSeasonInfo } from "./season";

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
});
