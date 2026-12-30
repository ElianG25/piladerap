import { describe, expect, it } from "vitest";
import { flyerUrl, formatPrice, getTransport, signedUpMcs } from "./signup";
import type { LeagueEvent, Registration } from "./types";

const event = { eventId: "2027-fecha-1", transporteCupos: 3, transportePrecio: "800" } as LeagueEvent;
const reg = (over: Partial<Registration>): Registration => ({ eventId: "2027-fecha-1", alias: "", estado: "pendiente", ...over });

describe("getTransport", () => {
  it("descuenta MCs y público con asiento; los cancelados lo liberan", () => {
    const t = getTransport(event, [
      reg({ alias: "A", transporte: true }),
      reg({ tipo: "publico", transporte: true, estado: "confirmado" }),
      reg({ alias: "B", transporte: true, estado: "cancelado" }),
      reg({ alias: "C" }),
      reg({ alias: "D", transporte: true, eventId: "otra" }),
    ]);
    expect(t).toMatchObject({ total: 3, free: 1, price: "RD$800" });
  });

  it("sin asientos configurados no hay transporte", () => {
    expect(getTransport({ ...event, transporteCupos: 0 }, [])).toBeNull();
  });
});

describe("signedUpMcs", () => {
  it("lista solo MCs vivos de la fecha", () => {
    expect(
      signedUpMcs([reg({ alias: "A" }), reg({ tipo: "publico" }), reg({ alias: "B", estado: "cancelado" })], "2027-fecha-1")
    ).toEqual(["A"]);
  });
});

describe("formatPrice y flyerUrl", () => {
  it("pone RD$ a un número y respeta el texto libre", () => {
    expect(formatPrice("300")).toBe("RD$300");
    expect(formatPrice("RD$750 a 900")).toBe("RD$750 a 900");
  });

  it("solo acepta afiches locales o https", () => {
    expect(flyerUrl({ ...event, flyer: "/flyers/x.webp" })).toBe("/flyers/x.webp");
    expect(flyerUrl({ ...event, flyer: "//otro.com/x.webp" })).toBeNull();
    expect(flyerUrl({ ...event, flyer: "javascript:alert(1)" })).toBeNull();
  });
});
