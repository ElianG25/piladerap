import type { Nationals } from "@/lib/domain/league/season";

/** Aviso de que el ranking clasifica a la Nacional. */
export function NationalsBanner({ nationals }: { nationals: Nationals }) {
  return (
    <section aria-labelledby="nacional-titulo" className="border-2 border-ink bg-ink p-5 text-paper on-ink">
      <h2 id="nacional-titulo" className="display text-3xl text-pila sm:text-4xl">Rumbo a la {nationals.name}</h2>
      <p className="mt-2 text-base font-bold">
        El ranking de la {nationals.season} es la clasificación: solo pasan los {nationals.spots} primeros.
      </p>
      <p className="mt-1 text-sm">Los empates se rompen por enfrentamiento directo o con una batalla extra.</p>
    </section>
  );
}
