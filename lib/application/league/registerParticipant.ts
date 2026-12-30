import { getLeague } from "@/lib/application/league/getLeague";
import type { RegistrationContext } from "@/lib/domain/league/registrationMessage";
import { getSeasonInfo } from "@/lib/domain/league/season";
import { submitRegistrationRaw } from "@/lib/infrastructure/sheets/sheetsClient";
import { notifyRegistration } from "@/lib/infrastructure/telegram/telegramNotifier";

/** Aviso al organizador de una inscripción ya aceptada. Nunca rechaza. */
export async function sendRegistrationNotice(input: RegisterParticipantInput): Promise<void> {
  await notifyRegistration(input, await getNotificationContext(input.eventId));
}

/** Datos de la fecha para redactar los avisos; si la hoja falla, el aviso sale sin ellos. */
async function getNotificationContext(eventId: string): Promise<RegistrationContext> {
  try {
    const league = await getLeague(45);
    return {
      event: league.events.find((e) => e.eventId === eventId) ?? league.activeEvent,
      nationals: getSeasonInfo(league.config).nationals,
    };
  } catch (err) {
    console.error("No se pudieron leer los datos de la fecha para el aviso:", err);
    return {};
  }
}

export type RegisterParticipantInput = {
  nombre: string;
  alias: string;
  telefono: string;
  instagram: string;
  eventId: string;
  tipo: "mc" | "publico";
  transporte: boolean;
};

export type RegisterParticipantResult =
  | { ok: true; restantes: number | null | undefined }
  | { ok: false; error: string; restantes: number | null | undefined };

/**
 * Caso de uso: registrar un participante en Sheets. El aviso
 * (`sendRegistrationNotice`) lo programa el adaptador HTTP para después de
 * responder; la validación de forma del input (campos completos, formato de
 * teléfono) también es suya.
 */
export async function registerParticipant(
  input: RegisterParticipantInput
): Promise<RegisterParticipantResult> {
  const response = await submitRegistrationRaw(input);

  if (!response.ok) {
    return { ok: false, error: response.error || "ERROR_SHEETS", restantes: response.restantes ?? null };
  }

  return { ok: true, restantes: response.restantes };
}
