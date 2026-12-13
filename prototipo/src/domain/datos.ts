/** Operaciones que consumen las islas a través del adaptador de datos. */
import type {
  DetalleHallazgo, EstadoGuardado, EventoIA, Id, Miembro, Pagina, Periodo, Ranking, Resultado, ResultadoBusqueda, TipoFuente,
} from './contratos';

/** El adaptador puede conservar el intento al perder la confirmación remota. */
export type EventoConversacion = Exclude<EventoIA, { tipo: 'fallo' }> |
  (Extract<EventoIA, { tipo: 'fallo' }> & { repetirIntento?: Id });

export interface DatosOS {
  /** GET /api/contenidos/?q=&tipo=&cursor=&escenario= */
  buscar(q: string, tipo: TipoFuente | 'todos', cursor: string | null, signal?: AbortSignal): Promise<Resultado<ResultadoBusqueda>>;
  /** GET /api/miembros/?q=&cursor=&escenario= (25 por página, cursor `p<N>`) */
  miembros(q: string, cursor: string | null, signal?: AbortSignal): Promise<Resultado<Pagina<Miembro>>>;
  /** GET /api/yo/hallazgo/?escenario= */
  hallazgo(): Promise<Resultado<DetalleHallazgo>>;
  /** GET /api/ranking/?periodo=&escenario= (siempre trae tuFila) */
  ranking(periodo: Periodo, signal?: AbortSignal): Promise<Resultado<Ranking>>;
  /** POST /api/conversaciones/:id/turnos/ (SSE). Abortar la señal = «Detener»: emite `detenido` y termina. */
  responder(conversacionId: Id, pregunta: string, signal: AbortSignal, turno?: number, intentoId?: Id): AsyncIterable<EventoConversacion>;
  /** PUT /api/yo/guardados/:id/ { activo }. Devuelve el estado CONFIRMADO por el servidor. */
  guardar(fuenteId: Id, activo: boolean): Promise<Resultado<EstadoGuardado>>;
}
