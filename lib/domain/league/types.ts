export type EventStatus =
  | "futura"
  | "anunciada"
  | "inscripciones"
  | "en_vivo"
  | "finalizada"
  | "oculta";

export type LeagueEvent = {
  eventId: string;
  /** Número de temporada (columna `temporada` de Eventos); 0 o ausente si la hoja no lo trae. */
  temporada?: number;
  numero: number;
  titulo: string;
  label: string;
  estado: EventStatus;
  fechaEvento: string;
  horaEvento: string;
  ubicacion: string;
  maxCupos: number;
  campeon: string;
  subcampeon: string;
  mvp: string;
  resumen: string;
  youtubePlaylist: string;
  inscripcionesAbiertas: boolean;
  visible: boolean;
  orden: number;
  /** Portada de la playlist de la fecha (foto grupal). La agrega el servidor; no viene de la hoja. */
  coverUrl?: string;
  /** Afiche de la fecha (ruta en /public, p. ej. "/flyers/santiago-2027.webp"). */
  flyer?: string;
  /** Precio de inscripción tal como se muestra ("300" o "RD$300"). */
  precioInscripcion?: string;
  /** Detalle del transporte privado: salida, hora, regreso. */
  transporteInfo?: string;
  /** Precio del transporte, texto libre ("RD$750 a 900 (estimado)"). */
  transportePrecio?: string;
  /** Asientos del transporte. 0 = la fecha no tiene transporte. */
  transporteCupos?: number;
  /** TRUE: maxCupos es la base, pero se siguen recibiendo MCs (entran por filtros). */
  cupoFlexible?: boolean;
};

export type RankingItem = {
  alias: string;
  puntosLiga: number;
  victorias: number;
  derrotas: number;
  replicas: number;
  bonus: number;
  estado: string;
  ultimaFecha: string;
  movimiento: string;
};

/** Fila de la tabla ya ordenada: posición (con empates compartidos) y si quedó empatada sin cruce directo. */
export type RankedItem = RankingItem & {
  posicion: number;
  empatado: boolean;
};

export type Battle = {
  battleId: string;
  eventId: string;
  orden: number;
  ronda: string;
  grupo: string;
  mc1: string;
  mc2: string;
  mc3: string;
  mc4: string;
  ganador: string;
  perdedor: string;
  youtubeUrl: string;
  estado: string;
  tipoResultado: string;
  cuentaParaLiga: boolean;
  /** Es de una temporada distinta a la del ranking: no desempata ni entra en sus récords. */
  fueraDeTemporada?: boolean;
  puntosMc1: number;
  puntosMc2: number;
  notas: string;
  /** El video no es propio: se heredó del de la Final (el tercer puesto se juega dentro de ese video). */
  videoCompartido?: boolean;
};

/**
 * Lo único de una inscripción que sale al público: quién está anotado, no sus
 * datos de contacto. Nombre, teléfono e Instagram se quedan en la hoja.
 */
export type Registration = {
  eventId: string;
  alias: string;
  estado: string;
  /** "mc" (por defecto) o "publico" (solo reserva transporte). */
  tipo?: string;
  transporte?: boolean;
};

/** Participante de una fecha (solo lo público). */
export type Participant = {
  eventId: string;
  alias: string;
  estado: string;
};

export type MediaItem = {
  eventId: string;
  tipo: string;
  titulo: string;
  url: string;
  visible: boolean;
  orden: number;
};

export type LeaguePayload = {
  config: Record<string, string>;
  activeEvent: LeagueEvent | null;
  featuredEvent: LeagueEvent | null;
  latestCompletedEvent: LeagueEvent | null;
  events: LeagueEvent[];
  registrations: Registration[];
  participants: Participant[];
  ranking: RankingItem[];
  battles: Battle[];
  media: MediaItem[];
  capacity: {
    total: number;
    restantes: number;
    max: number;
  };
};
