import type {
  DetalleHallazgo, EstadoGuardado, EventoIA, Fallo, FilaRanking, Fuente, FuenteCitada, Miembro, Pagina, Ranking, ResultadoBusqueda, TipoFuente, Turno,
} from './contratos';

export const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const cadena = (v: unknown): v is string => typeof v === 'string';
export const identificador = (v: unknown): v is string => cadena(v) && v.trim().length > 0;
export const numeroNoNegativo = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0;
const entero = (v: unknown): v is number => numeroNoNegativo(v) && Number.isSafeInteger(v);
const positivo = (v: unknown): v is number => entero(v) && v > 0;
export const listaDe = <T>(v: unknown, validar: (dato: unknown) => dato is T): v is T[] =>
  Array.isArray(v) && v.every(validar);
export const esIntentoId = (v: unknown): v is string =>
  cadena(v) && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const tipoFuente = (v: unknown): v is TipoFuente =>
  v === 'post' || v === 'comentario' || v === 'clase' || v === 'video';

export function esFallo(v: unknown): v is Fallo {
  return objeto(v) && (v['codigo'] === 'temporal' || v['codigo'] === 'sin_permiso' ||
    v['codigo'] === 'no_existe' || v['codigo'] === 'invalido') &&
    identificador(v['mensaje']) && typeof v['reintentable'] === 'boolean';
}

export const esFuenteCitada = (v: unknown): v is FuenteCitada => objeto(v) &&
  identificador(v['id']) && tipoFuente(v['tipo']) && identificador(v['titulo']) &&
  identificador(v['autorNombre']) && (v['duracionMin'] === undefined || numeroNoNegativo(v['duracionMin']));

export const esDetalleHallazgo = (v: unknown): v is DetalleHallazgo => objeto(v) &&
  esFuenteCitada(v['fuente']) && identificador(v['conversacionId']) &&
  identificador(v['motivo']) && cadena(v['fecha']);

function esTurno(v: unknown): v is Turno {
  return objeto(v) && identificador(v['id']) && (v['rol'] === 'persona' || v['rol'] === 'benjabot') &&
    cadena(v['texto']) && listaDe(v['fuentes'], esFuenteCitada) && cadena(v['fecha']) &&
    (v['modelo'] === undefined || cadena(v['modelo']));
}

export function esEventoIA(v: unknown): v is EventoIA {
  if (!objeto(v) || !entero(v['seq'])) return false;
  switch (v['tipo']) {
    case 'en_cola': return positivo(v['posicion']);
    case 'en_curso': return positivo(v['duracionTipicaSeg']);
    case 'texto': return cadena(v['fragmento']);
    case 'fuente': return esFuenteCitada(v['fuente']);
    case 'fin': return esTurno(v['turno']) && v['turno'].rol === 'benjabot';
    case 'detenido': return cadena(v['textoParcial']);
    case 'fallo': return cadena(v['textoParcial']) && esFallo(v['fallo']);
    default: return false;
  }
}

function esPagina<T>(v: unknown, validar: (dato: unknown) => dato is T): v is Pagina<T> {
  return objeto(v) && listaDe(v['elementos'], validar) &&
    (v['siguiente'] === null || identificador(v['siguiente'])) &&
    (v['total'] === undefined || entero(v['total']));
}

const esFuente = (v: unknown): v is Fuente => objeto(v) && esFuenteCitada(v) &&
  cadena(v['extracto']) && identificador(v['autorId']) && identificador(v['autorIniciales']) &&
  cadena(v['fecha']) && listaDe(v['cuerpo'], cadena) && cadena(v['urlOriginal']) &&
  (v['curso'] === undefined || cadena(v['curso'])) &&
  (v['votos'] === undefined || entero(v['votos'])) &&
  (v['comentarios'] === undefined || entero(v['comentarios']));

export function esBusqueda(v: unknown): v is ResultadoBusqueda {
  if (!objeto(v)) return false;
  const { facetas, q, tipo } = v;
  return esPagina(v, esFuente) && cadena(q) && (tipo === 'todos' || tipoFuente(tipo)) &&
    objeto(facetas) && entero(facetas['post']) && entero(facetas['comentario']) &&
    entero(facetas['clase']) && entero(facetas['video']);
}

const esMiembro = (v: unknown): v is Miembro => objeto(v) && identificador(v['id']) &&
  cadena(v['nombre']) && cadena(v['usuario']) && cadena(v['iniciales']) &&
  positivo(v['nivel']) && v['nivel'] <= 9 && cadena(v['nombreNivel']) && entero(v['puntos']) &&
  (v['ciudad'] === undefined || cadena(v['ciudad'])) && (v['rol'] === undefined || cadena(v['rol'])) &&
  listaDe(v['ofrece'], cadena) && listaDe(v['busca'], cadena) && listaDe(v['insignias'], identificador);

export const esPaginaMiembros = (v: unknown): v is Pagina<Miembro> => esPagina(v, esMiembro);

const esFila = (v: unknown): v is FilaRanking => objeto(v) &&
  positivo(v['puesto']) && identificador(v['miembroId']) && identificador(v['nombre']) &&
  identificador(v['iniciales']) && entero(v['puntos']);

export const esRanking = (v: unknown): v is Ranking => objeto(v) &&
  (v['periodo'] === '7d' || v['periodo'] === '30d' || v['periodo'] === 'historico') &&
  listaDe(v['top'], esFila) && esFila(v['tuFila']);

export const esGuardado = (v: unknown): v is EstadoGuardado =>
  objeto(v) && identificador(v['fuenteId']) && typeof v['activo'] === 'boolean';
