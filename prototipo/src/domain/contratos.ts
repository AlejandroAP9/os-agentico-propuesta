/**
 * Contratos compartidos por las pantallas, el dominio y el transporte HTTP.
 * Todo dato es ficticio. Ningún nombre corresponde a un miembro real.
 */

export type Id = string;

/* ---------- Resultados y fallos ---------- */

export type CodigoFallo = 'temporal' | 'sin_permiso' | 'no_existe' | 'invalido';
export interface Fallo {
  codigo: CodigoFallo;
  /** Mensaje para la persona, en tuteo, sin jerga técnica. */
  mensaje: string;
  reintentable: boolean;
}
/** Vacío es un `ok: true` con lista vacía. Un fallo nunca se disfraza de vacío (P23). */
export type Resultado<T> = { ok: true; dato: T } | { ok: false; fallo: Fallo };

export interface Pagina<T> {
  elementos: T[];
  /** Cursor opaco para la página siguiente, o null si no hay más. */
  siguiente: string | null;
  /** Total conocido, si el servidor lo sabe. */
  total?: number;
}

/* ---------- Escenarios de la demo ---------- */

export const ESCENARIOS = [
  'normal',
  'ia-40s', // la respuesta de BenjaBot tarda ~40 s (sólo afecta al turno)
  'ia-corte', // la respuesta se corta a mitad (sólo afecta al turno)
  'ia-falla', // falla antes del primer fragmento (sólo afecta al turno)
  'error-guardado', // el PUT de guardado falla (sólo afecta al guardado)
  'error-region', // falla la tarjeta "Lo que BenjaBot encontró" en Hoy (sólo esa región)
  'vacio', // búsqueda y Mis cosas sin elementos
  'lento', // toda lectura tarda 2,5 s
  'en-vivo', // alias para los enlaces existentes al estado normal
  'antes-del-vivo', // la sesión de hoy todavía no empieza
  'primera-vez', // cuenta recién creada, sin plan ni historial
] as const;
export type Escenario = (typeof ESCENARIOS)[number];

/* ---------- Identidad y miembros ---------- */

export type Nivel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export interface Miembro {
  id: Id;
  nombre: string; // puede ser largo: la UI no puede romperse
  usuario: string; // @usuario
  iniciales: string;
  nivel: Nivel;
  nombreNivel: string; // p. ej. «Gran Maestro»
  puntos: number;
  ciudad?: string;
  rol?: string; // «Fundadora de agencia», etc.
  ofrece: string[]; // etiquetas cortas para el Radar
  busca: string[];
  insignias: Id[];
}

export interface Yo extends Miembro {
  correo: string;
  plan: 'mensual' | 'anual';
  puntosParaSiguienteNivel: number;
  racha: {
    actual: number;
    mejor: number;
    /** Los seis días anteriores a hoy, del más antiguo al más reciente. */
    ultimosDias: boolean[];
  };
  /** Puesto en el ranking de 30 días aunque no estés en el top (P31). */
  puesto30d: number;
}

/* ---------- Contenido y búsqueda ---------- */

export type TipoFuente = 'post' | 'comentario' | 'clase' | 'video';
export interface FuenteCitada {
  id: Id;
  tipo: TipoFuente;
  titulo: string;
  autorNombre: string;
  duracionMin?: number;
}
export interface Fuente extends FuenteCitada {
  /** Texto plano saneado: sin markdown, sin IDs, menciones como nombre (N1 de la auditoría). */
  extracto: string;
  autorId: Id;
  autorIniciales: string;
  fecha: string; // ISO
  curso?: string; // clases
  votos?: number;
  comentarios?: number;
  /** Cuerpo completo para la vista de detalle dentro del OS (P06). Párrafos en texto plano. */
  cuerpo: string[];
  urlOriginal: string; // «Abrir en Skool / YouTube» como acción secundaria
}

export interface FacetasBusqueda {
  post: number;
  comentario: number;
  clase: number;
  video: number;
}

export interface ResultadoBusqueda extends Pagina<Fuente> {
  q: string;
  tipo: TipoFuente | 'todos';
  facetas: FacetasBusqueda;
}

/* ---------- Conversaciones con BenjaBot ---------- */

export interface Turno {
  id: Id;
  rol: 'persona' | 'benjabot';
  texto: string;
  fuentes: FuenteCitada[]; // sólo en turnos de BenjaBot
  fecha: string;
  modelo?: string;
}
export interface Conversacion {
  id: Id;
  titulo: string;
  actualizada: string;
  fijada: boolean;
  turnos: Turno[];
}

/** Eventos del turno en curso, numerados (`seq`), en orden. Transporte: SSE (`text/event-stream`). */
export type EventoIA =
  | { seq: number; tipo: 'en_cola'; posicion: number }
  | { seq: number; tipo: 'en_curso'; duracionTipicaSeg: number }
  | { seq: number; tipo: 'texto'; fragmento: string }
  | { seq: number; tipo: 'fuente'; fuente: FuenteCitada }
  | { seq: number; tipo: 'fin'; turno: Turno }
  | { seq: number; tipo: 'detenido'; textoParcial: string }
  | { seq: number; tipo: 'fallo'; fallo: Fallo; textoParcial: string };

/* ---------- Guardados ---------- */

export interface EstadoGuardado {
  fuenteId: Id;
  activo: boolean;
}
export interface Nota {
  id: Id;
  tipo: 'nota' | 'idea';
  titulo: string;
  texto: string;
  actualizada: string;
}

/* ---------- Sesiones en vivo ---------- */

export interface Sesion {
  id: Id;
  titulo: string;
  anfitrion: string;
  descripcion: string;
  inicio: string; // ISO con zona
  fin: string;
  /** Acceso de muestra: nunca un enlace real de Zoom. */
  accesoDemo: string;
  grabacion?: string;
}

/* ---------- Roadmap (el juego) ---------- */

export type EstadoMision = 'pendiente' | 'en_curso' | 'hecha';
export interface PasoMision {
  id: Id;
  texto: string;
  hecho: boolean;
  minutos?: number;
}
export interface Mision {
  id: Id;
  semana: 1 | 2 | 3 | 4;
  titulo: string;
  porQue: string;
  minutos: number;
  xp: number;
  estado: EstadoMision;
  pasos: PasoMision[];
  /** Consulta que abre Buscar con la clase que sirve para esta misión. */
  consultaBenjaBot: string;
  fuenteSugerida?: Id;
}

export type EstadoGolpe = 'pendiente' | 'dado';
export interface Golpe {
  id: Id;
  titulo: string;
  /** Qué prueba se pide. Nunca nombres ni capturas con datos de terceros. */
  prueba: string;
  dano: number; // vida que le quita al jefe
  final: boolean; // el golpe que lo vence; sólo se puede dar al final
  estado: EstadoGolpe;
  evidencia?: string; // nota corta escrita por la persona
  consultaBenjaBot: string;
}
export type EstadoJefe = 'bloqueado' | 'disponible' | 'herido' | 'vencido';
export interface Jefe {
  id: Id;
  semana: 1 | 2 | 3 | 4;
  nombre: string; // «Primera reunión con un cliente»: la misión que hay que cumplir
  /** Nombre del personaje, para la escena del juego (p. ej. «El Muro del Silencio»). Si falta, se usa `nombre`. */
  apodo?: string;
  descripcion: string;
  vidaMax: number;
  vida: number;
  estado: EstadoJefe;
  golpes: Golpe[];
  recompensas: Recompensa[];
}
export interface Recompensa {
  id: Id;
  tipo: 'mision' | 'beneficio' | 'insignia' | 'xp';
  titulo: string;
  /** Ruta de la demo donde se ve la recompensa. Si no existe, la recompensa no se anuncia. */
  ruta: string;
  cantidad?: number;
}

export interface RecompensaXP extends Recompensa {
  tipo: 'xp';
  cantidad: number;
}

export interface Plan {
  id: Id;
  titulo: string; // la meta del plan
  /** Personaje del Roadmap, con los nombres del curso de Imperio: Aprendiz, Bardo, Mercenario y Arquitecto. */
  clase: 'aprendiz' | 'bardo' | 'mercenario' | 'arquitecto';
  semanaActual: 1 | 2 | 3 | 4;
  inicio: string;
  fin: string;
  /** Fin de plazo y logro son estados distintos (pregunta abierta de la auditoría). */
  plazoTerminado: boolean;
  minutosSemana: number; // presupuesto
  misiones: Mision[];
  jefes: Jefe[];
}

/* ---------- Comunidad ---------- */

export type Periodo = '7d' | '30d' | 'historico';
export interface FilaRanking {
  puesto: number;
  miembroId: Id;
  nombre: string;
  iniciales: string;
  puntos: number;
}
export interface Ranking {
  periodo: Periodo;
  top: FilaRanking[];
  /** Siempre presente, aunque estés fuera del top (P31). */
  tuFila: FilaRanking;
}

export interface Resumen {
  /** Semana ISO, p. ej. «2026-W50». Las cifras corresponden a este periodo y no a otro (P30). */
  semana: string;
  desde: string;
  hasta: string;
  posts: number;
  miembrosNuevos: number;
  destacados: Id[]; // fuentes
}

/* ---------- Estado de la demo por identidad ---------- */

export interface NotasReunion {
  problema: string;
  acuerdo: string;
}

/** Única fuente de verdad del progreso de la demo para una identidad ficticia. Vive en localStorage
 *  bajo la clave `osa:demo:<miembroId>` y se borra entera al cerrar sesión (P17). */
export interface EstadoDemo {
  miembroId: Id;
  guardados: Id[];
  misionesHechas: Id[];
  pasosHechos: Id[];
  golpesDados: { golpeId: Id; evidencia: string }[];
  xpGanada: number;
  wrappedCerrado: boolean;
  primerosPasos: Id[];
  notasReunion?: NotasReunion;
}

/* ---------- Beneficios ---------- */

export interface Beneficio {
  id: Id;
  tipo: 'convenio' | 'app' | 'plantilla';
  titulo: string;
  descripcion: string;
  /** Qué obtienes, en una línea con dato duro («30 % de descuento el primer año»). */
  oferta: string;
  /** Sólo para ciertos planes o desbloqueos: si está bloqueado, no se abre (P34). */
  requiere?: 'anual' | 'jefe-vencido';
  actualizado: string; // fecha de los datos, visible (P34)
}

/* ---------- Hallazgo de BenjaBot (para Hoy) ---------- */

export type DetalleHallazgo = Omit<Hallazgo, 'fuenteId'> & { fuente: FuenteCitada };

export interface Hallazgo {
  fuenteId: Id;
  conversacionId: Id;
  /** Por qué BenjaBot te lo trajo, en una frase. */
  motivo: string;
  fecha: string;
}
