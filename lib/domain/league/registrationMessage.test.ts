import { describe, expect, it } from "vitest";
import { buildWhatsappMessage } from "./registrationMessage";
import type { LeagueEvent } from "./types";

const event = {
  fechaEvento: "2027-01-31", horaEvento: "3:00 PM", ubicacion: "Monumento, Santiago",
  precioInscripcion: "250", transportePrecio: "RD$750 a 900 (estimado)", transporteCupos: 30,
} as LeagueEvent;
const nationals = { name: "Nacional 2027", spots: 16, season: "Temporada 2", live: false };
const mc = { nombre: "Ana", alias: "Ani", tipo: "mc" as const };

describe("buildWhatsappMessage", () => {
  it("MC sin transporte paga la inscripción en el evento", () => {
    const text = buildWhatsappMessage({ ...mc, transporte: false }, { event, nationals });
    expect(text).toContain("*Ani*");
    expect(text).toContain("RD$250 (se paga en el evento)");
    expect(text).toContain("Nacional 2027");
    expect(text).not.toContain("Transporte:");
    expect(text).toContain("query=Monumento%2C%20Santiago");
    expect(text).not.toContain("Santo%20Domingo");
  });

  it("MC con transporte no se le dice que pague en el evento", () => {
    const text = buildWhatsappMessage({ ...mc, transporte: true }, { event, nationals });
    expect(text).not.toContain("se paga en el evento");
    expect(text).toContain("aparte de la inscripción");
  });

  it("al público no se le cobra inscripción ni se le habla de la Nacional", () => {
    const text = buildWhatsappMessage({ nombre: "Beto", alias: "", tipo: "publico", transporte: true }, { event, nationals });
    expect(text).toContain("*Beto*");
    expect(text).not.toContain("Inscripción:");
    expect(text).not.toContain("Nacional");
  });

  it("sin datos de la fecha igual arma un mensaje", () => {
    expect(buildWhatsappMessage(mc)).toContain("Gracias por inscribirte");
  });
});
