"use client";

import { FormEvent, useState } from "react";
import type { LeagueEvent, Registration } from "@/lib/domain/league/types";
import type { SeasonInfo } from "@/lib/domain/league/season";
import { getErrorMessage } from "@/lib/domain/league/registrationErrors";
import { flyerUrl, formatPrice, getTransport, signedUpMcs, type Transport } from "@/lib/domain/league/signup";
import { formatEventDate } from "@/lib/shared/format";
import { usePushSubscription } from "@/app/hooks/usePushSubscription";
import { BellIcon } from "@/app/components/ui/icons";
import { btnInk, btnPila } from "@/app/components/ui/buttons";

type RegistrationCardProps = {
  activeEvent: LeagueEvent | null;
  capacity: { total: number; restantes: number; max: number };
  registrations: Registration[];
  season?: SeasonInfo;
};
type FormState = { nombre: string; alias: string; telefono: string; instagram: string };
const blank: FormState = { nombre: "", alias: "", telefono: "", instagram: "" };

const FIELDS = [
  { key: "nombre", label: "Nombre completo", type: "text", autoComplete: "name", hint: "" },
  { key: "alias", label: "Tu AKA (nombre artístico)", type: "text", autoComplete: "nickname", hint: "" },
  { key: "telefono", label: "Teléfono", type: "tel", autoComplete: "tel-national", hint: "10 dígitos, sin guiones" },
  { key: "instagram", label: "Instagram (opcional)", type: "text", autoComplete: "off", hint: "" },
] as const;

type Tipo = "mc" | "publico";

/** Par de opciones excluyentes con el mismo aspecto que los botones del sitio. */
function Choice({ legend, name, value, options, onChange, disabled }: {
  legend: string;
  name: string;
  value: string;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-bold">{legend}</legend>
      <div className="mt-1 grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o.value}
            className="flex min-h-12 cursor-pointer items-center justify-center border-2 border-ink px-2 text-center text-sm font-bold has-[:checked]:bg-ink has-[:checked]:text-pila has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
            <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled}
              onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TransportDetails({ transport }: { transport: Transport }) {
  return (
    <div className="border-2 border-ink bg-pila p-4 text-ink">
      <h3 className="display text-3xl">Transporte privado</h3>
      {transport.info && <p className="mt-1 text-base">{transport.info}</p>}
      {transport.price && <p className="mt-1 text-base font-bold">{transport.price} por persona, aparte de la inscripción</p>}
      <p className="num mt-1 text-base font-bold">
        {transport.free > 0 ? `${transport.free} de ${transport.total} asientos libres` : "Transporte lleno"}
      </p>
      <p className="mt-2 text-sm">
        No pagues todavía: tu asiento queda pendiente y te escribimos por WhatsApp con el precio final y los datos para transferir antes del viaje.
      </p>
    </div>
  );
}

/** Estado cerrado: en vez de un formulario apagado, un aviso claro y la forma de enterarse cuando abran. */
function ClosedNotice({ season }: { season?: SeasonInfo }) {
  const { status, isSubscribed, busy, subscribe } = usePushSubscription();
  return (
    <div className="on-ink board mt-6 p-5">
      <p className="text-lg font-bold">{season?.closed ? `La ${season.label} terminó. ${season.nextNote}` : "La próxima fecha todavía no abre inscripciones."}</p>
      <p className="mt-1 text-base text-muted-ink">{season?.closed ? "Activa los avisos y te escribimos apenas abra la próxima temporada." : "Activa los avisos y te escribimos apenas se abran los cupos."}</p>
      {status === "ready" && !isSubscribed && (
        <button type="button" onClick={subscribe} disabled={busy} className={`${btnPila} mt-4`}>
          <BellIcon className="h-4 w-4" />
          {busy ? "…" : "Activar avisos"}
        </button>
      )}
      {isSubscribed && <p className="mt-4 text-base font-bold text-pila">Ya tienes los avisos activados.</p>}
      {status === "ios_needs_install" && (
        <p className="mt-4 text-base text-paper">
          En iPhone: toca Compartir → Agregar a inicio, y abre la app desde ahí para activar los avisos.
        </p>
      )}
    </div>
  );
}

export function RegistrationCard({ activeEvent, capacity, registrations, season }: RegistrationCardProps) {
  const [form, setForm] = useState<FormState>(blank);
  const [hp, setHp] = useState(""); // honeypot anti-spam (debe quedar vacío)
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [tipo, setTipo] = useState<Tipo>("mc");
  const [ride, setRide] = useState<"" | "si" | "no">("");

  const isOpen = Boolean(activeEvent?.inscripcionesAbiertas);
  const anotados = signedUpMcs(registrations, activeEvent?.eventId);
  const transport = getTransport(activeEvent, registrations);
  const flyer = isOpen ? flyerUrl(activeEvent) : null;
  const price = formatPrice(activeEvent?.precioInscripcion);
  const flexible = Boolean(activeEvent?.cupoFlexible);
  // Sin transporte en la fecha, el formulario es el de siempre (solo MCs).
  const isPublic = Boolean(transport) && tipo === "publico";
  const wantsRide = Boolean(transport) && (isPublic || ride === "si");
  const full = Boolean(transport) && transport!.free <= 0;
  const fields = isPublic ? FIELDS.filter((f) => f.key !== "alias" && f.key !== "instagram") : FIELDS;
  const pct = capacity.max > 0 ? Math.min(100, Math.round((capacity.total / capacity.max) * 100)) : 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (transport && !isPublic && !ride) {
      setStatus("error");
      setMessage("Dinos si vas en el transporte.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/league", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website: hp, eventId: activeEvent?.eventId ?? "", tipo: isPublic ? "publico" : "mc", transporte: wantsRide }),
      });
      const data = await res.json();
      if (!data.ok) {
        setStatus("error");
        setMessage(getErrorMessage(data.error));
        return;
      }
      setStatus("success");
      setMessage(wantsRide
        ? "Recibido. Tu asiento queda pendiente de pago: te escribimos por WhatsApp."
        : "Inscripción recibida. Te esperamos en la plaza.");
      setForm(blank);
      setRide("");
    } catch {
      setStatus("error");
      setMessage("Error de conexión. Inténtalo nuevamente.");
    }
  }

  return (
    <section aria-labelledby="inscripcion-titulo" className={flyer ? "mx-auto grid max-w-5xl gap-8 md:grid-cols-[minmax(0,22rem)_1fr] md:items-start" : "mx-auto max-w-xl"}>
      {flyer && (
        <a href={flyer} target="_blank" rel="noreferrer" className="block md:sticky md:top-24" aria-label="Ver el flyer completo">
          {/* eslint-disable-next-line @next/next/no-img-element -- afiche propio de proporción libre */}
          <img src={flyer} alt={`Flyer de ${activeEvent?.titulo || "la próxima fecha"}`} className="mx-auto max-h-[26rem] w-auto border-2 border-ink md:max-h-none md:w-full" />
        </a>
      )}
      <div>
      <h2 id="inscripcion-titulo" className="display text-5xl sm:text-6xl">
        {isOpen ? "Asegura tu cupo" : season?.closed ? "Temporada cerrada" : "Inscripciones cerradas"}
      </h2>

      {!isOpen ? (
        <ClosedNotice season={season} />
      ) : (
        <>
          <p className="mt-3 text-base text-muted">
            {`${activeEvent?.titulo || "La próxima fecha"}${activeEvent?.fechaEvento ? ` · ${formatEventDate(activeEvent.fechaEvento)}` : ""}${activeEvent?.ubicacion ? ` · ${activeEvent.ubicacion}` : ""}.`}
          </p>

          {price && <p className="mt-1 text-base font-bold">Inscripción para rapear: {price}{transport ? ". Sin transporte, se paga en el evento." : ""}</p>}

          {season?.nationals && (
            <p className="mt-3 border-l-4 border-pila pl-3 text-base">
              <span className="font-bold">Rumbo a la {season.nationals.name}.</span>{" "}
              Esta fecha suma al ranking de la {season.nationals.season}: solo clasifican los {season.nationals.spots} primeros.
            </p>
          )}

          <div className="mt-5">
            <p className="num text-lg font-bold">
              {!flexible ? `${capacity.restantes} de ${capacity.max} cupos libres`
                : capacity.restantes > 0 ? `${capacity.total} ${capacity.total === 1 ? "MC anotado" : "MCs anotados"} · ${capacity.max} cupos base`
                : `${capacity.total} MCs anotados. Se llenaron los ${capacity.max} cupos base: puedes anotarte y entras por filtros.`}
            </p>
            <div className="mt-1.5 h-3 border-2 border-ink" role="presentation">
              <div className="h-full bg-ink" style={{ width: `${pct}%` }} />
            </div>
          </div>

          {transport && <div className="mt-6"><TransportDetails transport={transport} /></div>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Honeypot anti-spam: oculto a humanos, los bots lo rellenan */}
            <input
              type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={hp} onChange={(e) => setHp(e.target.value)}
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
            />
            {transport && (
              <Choice legend="¿Cómo vas?" name="tipo" value={tipo} disabled={status === "loading"}
                options={[{ value: "mc", label: "Voy a rapear" }, { value: "publico", label: "Voy de público" }]}
                onChange={(v) => setTipo(v as Tipo)} />
            )}
            {transport && !isPublic && (
              <Choice legend="¿Vas en el transporte?" name="transporte" value={ride} disabled={status === "loading"}
                options={[{ value: "si", label: "Sí, resérvame", disabled: full }, { value: "no", label: "Llego por mi cuenta" }]}
                onChange={(v) => setRide(v as "si" | "no")} />
            )}
            {isPublic && (
              <p className="text-sm text-muted">El formulario reserva tu asiento en el transporte. Si llegas por tu cuenta, no tienes que anotarte.</p>
            )}

            {fields.map(({ key, label, type, autoComplete, hint }) => (
              <div key={key}>
                <label htmlFor={`reg-${key}`} className="text-sm font-bold">{label}</label>
                {hint && <span className="ml-2 text-sm text-muted">{hint}</span>}
                <input
                  id={`reg-${key}`}
                  value={form[key]} type={type} autoComplete={autoComplete}
                  inputMode={key === "telefono" ? "numeric" : undefined}
                  onChange={(e) => {
                    const val = key === "telefono" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
                    setForm((c) => ({ ...c, [key]: val }));
                  }}
                  disabled={status === "loading"}
                  className="mt-1 min-h-12 w-full border-2 border-ink bg-paper px-3 text-ink focus:bg-white disabled:opacity-50"
                />
              </div>
            ))}

            <button type="submit" disabled={status === "loading" || (isPublic && full)} className={`${btnInk} w-full`}>
              {status === "loading" ? "Enviando…" : isPublic ? (full ? "Transporte lleno" : "Reservar asiento") : "Inscribirme"}
            </button>
          </form>
        </>
      )}

      {isOpen && anotados.length > 0 && (
        <section aria-labelledby="anotados-titulo" className="mt-10 border-t-2 border-ink pt-5">
          <h3 id="anotados-titulo" className="display text-3xl">Ya están anotados</h3>
          <p className="mt-1 text-sm text-muted">Solo se muestran los nombres artísticos, nunca los datos de contacto.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {anotados.map((a) => (
              <li key={a} className="border-2 border-ink px-3 py-1.5 text-sm font-bold uppercase">{a}</li>
            ))}
          </ul>
        </section>
      )}

      <div role="status" aria-live="polite">
        {message && (
          <p className={`mt-5 px-4 py-3 text-base font-bold ${status === "success" ? "bg-ink text-pila" : "bg-live text-paper"}`}>
            {message}
          </p>
        )}
      </div>
      </div>
    </section>
  );
}
