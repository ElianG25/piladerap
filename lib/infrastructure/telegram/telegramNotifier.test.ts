import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyRegistration } from "./telegramNotifier";

const input = { nombre: "Ana", alias: "A", telefono: "8095551234", instagram: "", eventId: "e1" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function configure() {
  vi.stubEnv("TELEGRAM_TOKEN", "token-de-prueba");
  vi.stubEnv("TELEGRAM_CHAT_ID", "1");
}

describe("notifyRegistration", () => {
  it("no termina hasta que Telegram responde", async () => {
    configure();
    let respond: (r: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => (respond = resolve))));
    let done = false;
    const pending = notifyRegistration(input).then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    respond(new Response("{}"));
    await pending;
    expect(done).toBe(true);
  });

  it("registra el rechazo de Telegram y no rompe la inscripción", async () => {
    configure();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("chat not found", { status: 400 })));
    await expect(notifyRegistration(input)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith("Telegram rechazó el aviso:", 400, "chat not found");
  });

  it("avisa en el log si faltan las variables", async () => {
    vi.stubEnv("TELEGRAM_TOKEN", "");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await notifyRegistration(input);
    expect(log).toHaveBeenCalledOnce();
  });
});
