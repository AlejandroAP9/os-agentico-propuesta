/**
 * Datos del mapa de secciones (entregable 1).
 * UNA sola lista de conexiones (`CONEXIONES`) genera el dibujo y la versión en lista: si una flecha no se puede
 * seguir en la demo, no está aquí. Cada conexión trae sus puntos para las dos distribuciones dibujadas a mano:
 * `ancho` (escritorio, una columna por destino) y `movil` (una columna). Donde dos líneas se cruzan, el dibujo
 * pone un puente (halo del color del fondo).
 */
import { IDS, rutas } from '../../domain/manifiesto';
import type { NombreIcono } from '../ui/iconos';

export type NodoId =
  | 'primeraVez' | 'vincular' | 'ingresar' | 'cabecera'
  | 'hoy' | 'buscar' | 'roadmap' | 'comunidad' | 'menu'
  | 'sesion' | 'conversacion' | 'fuente' | 'mision' | 'jefe'
  | 'resumen' | 'ranking' | 'radar' | 'miembro'
  | 'misCosas' | 'beneficios' | 'sesiones' | 'perfil' | 'ajustes' | 'wrapped';

export type TipoNodo = 'entrada' | 'destino' | 'detalle' | 'cabecera';

export interface Nodo {
  nombre: string;
  ruta: string;
  /** Ruta visible en el dibujo, relativa a /demo/ (el dibujo no tiene ancho para la ruta completa). */
  rutaCorta: string;
  /** Nombre en el dibujo cuando el completo no cabe. */
  nombreCorto?: string;
  tipo: TipoNodo;
  icono: NombreIcono;
  /** La pantalla existe pero sus acciones no hacen nada todavía (destino sólo diseñado). */
  disenado?: boolean;
}

export const NODOS: Record<NodoId, Nodo> = {
  primeraVez: { nombre: 'Primera vez aquí', ruta: rutas.primeraVez(), rutaCorta: '/primera-vez/', tipo: 'entrada', icono: 'corona' },
  vincular: { nombre: 'Vincular con Skool', ruta: rutas.vincular(), rutaCorta: '/vincular/', tipo: 'entrada', icono: 'candado', disenado: true },
  ingresar: { nombre: 'Iniciar sesión', ruta: rutas.ingresar(), rutaCorta: '/ingresar/', tipo: 'entrada', icono: 'perfil' },
  cabecera: { nombre: 'Cabecera', ruta: rutas.hoy(), rutaCorta: 'en todas las pantallas', tipo: 'cabecera', icono: 'corona' },

  hoy: { nombre: 'Hoy', ruta: rutas.hoy(), rutaCorta: '/hoy/', tipo: 'destino', icono: 'hoy' },
  buscar: { nombre: 'Buscar', ruta: rutas.buscar(), rutaCorta: '/buscar/', tipo: 'destino', icono: 'buscar' },
  roadmap: { nombre: 'Roadmap', ruta: rutas.roadmap(), rutaCorta: '…/plan/r1/semana/2/', tipo: 'destino', icono: 'roadmap' },
  comunidad: { nombre: 'Comunidad', ruta: rutas.comunidad(), rutaCorta: '/comunidad/', tipo: 'destino', icono: 'comunidad' },
  menu: { nombre: 'Menú', ruta: rutas.menu(), rutaCorta: '/menu/', tipo: 'destino', icono: 'menu' },

  sesion: { nombre: 'Sesión en vivo', ruta: rutas.sesion(IDS.sesionEnVivo), rutaCorta: '/sesiones/s1/', tipo: 'detalle', icono: 'en-vivo' },
  conversacion: { nombre: 'Conversación', ruta: rutas.conversacion(IDS.conversacion), rutaCorta: '…/conversacion/c1/', tipo: 'detalle', icono: 'comentario' },
  fuente: { nombre: 'Fuente', ruta: rutas.fuente(IDS.fuenteHallazgo), rutaCorta: '/contenido/v-101/', tipo: 'detalle', icono: 'video' },
  mision: { nombre: 'Misión', ruta: rutas.roadmap({ vista: 'mision' }), rutaCorta: '…/2/?vista=mision', tipo: 'detalle', icono: 'espada' },
  jefe: { nombre: 'Jefe de la semana', ruta: rutas.jefe(), rutaCorta: '…/2/?vista=jefe', tipo: 'detalle', icono: 'escudo' },
  resumen: { nombre: 'Resumen', ruta: rutas.resumen(), rutaCorta: '/comunidad/resumen/', tipo: 'detalle', icono: 'resumen' },
  ranking: { nombre: 'Ranking', ruta: rutas.ranking(), rutaCorta: '/comunidad/ranking/', tipo: 'detalle', icono: 'ranking' },
  radar: { nombre: 'Radar', ruta: rutas.radar(), rutaCorta: '/comunidad/radar/', tipo: 'detalle', icono: 'radar' },
  miembro: { nombre: 'Perfil de otro miembro', nombreCorto: 'Otro miembro', ruta: rutas.miembro(IDS.miembroDestacado), rutaCorta: '/miembros/m-001/', tipo: 'detalle', icono: 'perfil' },
  misCosas: { nombre: 'Mis cosas', ruta: rutas.misCosas(), rutaCorta: '/mis-cosas/', tipo: 'detalle', icono: 'mis-cosas' },
  beneficios: { nombre: 'Beneficios', ruta: rutas.beneficios(), rutaCorta: '/beneficios/', tipo: 'detalle', icono: 'beneficios' },
  sesiones: { nombre: 'Sesiones', ruta: rutas.sesiones(), rutaCorta: '/sesiones/', tipo: 'detalle', icono: 'sesiones' },
  perfil: { nombre: 'Mi perfil', ruta: rutas.perfil(), rutaCorta: '/perfil/', tipo: 'detalle', icono: 'perfil' },
  ajustes: { nombre: 'Ajustes', ruta: rutas.ajustes(), rutaCorta: '/perfil/ajustes/', tipo: 'detalle', icono: 'ajustes', disenado: true },
  wrapped: { nombre: 'Wrapped 2026', ruta: rutas.wrapped(), rutaCorta: '/wrapped/2026/', tipo: 'detalle', icono: 'xp' },
};


export type Punto = readonly [number, number];
export interface Rect { x: number; y: number; w: number; h: number }

/** enlace: tocas y vas. estado: lo que haces en el origen aparece en el destino. volver: Atrás regresa. */
export type TipoConexion = 'enlace' | 'estado' | 'volver';

export interface Conexion {
  de: NodoId;
  a: NodoId;
  tipo: TipoConexion;
  /** Frase para la versión en lista; termina justo antes del nombre del destino. */
  accion: string;
  ancho: Punto[];
  movil: Punto[];
}

export interface Distribucion {
  ancho: number;
  alto: number;
  nodos: Record<NodoId, Rect>;
  rotulos: { x: number; y: number; texto: string; ancla?: 'start' | 'end' }[];
  banda?: Rect;
}

/* ---------- Escritorio: una columna por destino; lo del Menú en una fila al pie ---------- */

const W = 200;
const H = 56;
const C = [36, 276, 516, 756, 996] as const;
const FILA_E = 36;
const FILA_BARRA = 150;
const fila = (i: number) => 268 + 84 * i;
const cy = (i: number) => fila(i) + H / 2;
const r = (col: number, y: number): Rect => ({ x: C[col]!, y, w: W, h: H });
const BUS_MENU = 590; // reparto del Menú, sobre la fila del pie
const BUS_CABECERA = 674; // reparto de la cabecera, bajo la fila del pie
const MENU_X = C[4] + W / 2;

export const ANCHO: Distribucion = {
  ancho: 1226,
  alto: 700,
  banda: { x: 26, y: 140, w: 1176, h: 76 },
  rotulos: [
    { x: 36, y: 24, texto: 'Entrada, sin sesión' },
    { x: 996, y: 24, texto: 'Siempre visible arriba' },
    { x: 1196, y: 133, texto: 'Secciones y grupos principales', ancla: 'end' },
  ],
  nodos: {
    ingresar: r(0, FILA_E), primeraVez: r(1, FILA_E), vincular: r(2, FILA_E), cabecera: r(4, FILA_E),
    hoy: r(0, FILA_BARRA), buscar: r(1, FILA_BARRA), roadmap: r(2, FILA_BARRA), comunidad: r(3, FILA_BARRA), menu: r(4, FILA_BARRA),
    sesion: r(0, fila(0)), wrapped: r(0, fila(1)), sesiones: r(0, fila(4)),
    conversacion: r(1, fila(0)), fuente: r(1, fila(1)), misCosas: r(1, fila(4)),
    mision: r(2, fila(0)), jefe: r(2, fila(1)), beneficios: r(2, fila(4)),
    resumen: r(3, fila(0)), ranking: r(3, fila(1)), radar: r(3, fila(2)), miembro: r(3, fila(3)), perfil: r(3, fila(4)),
    ajustes: r(4, fila(4)),
  },
};

/* ---------- Celular: una columna; las flechas largas van por carriles a los lados ---------- */

const MX = 56;
const MW = 248;
const MH = 52;
const Y = {
  primeraVez: 30, vincular: 98, ingresar: 166,
  hoy: 254, sesion: 322, wrapped: 390,
  buscar: 474, conversacion: 542, fuente: 610,
  roadmap: 694, mision: 762, jefe: 830,
  comunidad: 914, resumen: 982, ranking: 1050, radar: 1118, miembro: 1186,
  menu: 1270, misCosas: 1338, beneficios: 1406, sesiones: 1474, perfil: 1542, ajustes: 1610,
  cabecera: 1712,
} as const satisfies Record<NodoId, number>;
const mc = (k: NodoId) => Y[k] + MH / 2;
const mb = (k: NodoId) => Y[k] + MH;
const MCX = MX + MW / 2;
const DER = MX + MW;
const abajo = (de: NodoId, a: NodoId): Punto[] => [[MCX, mb(de)], [MCX, Y[a]]];

export const MOVIL: Distribucion = {
  ancho: 360,
  alto: 1780,
  rotulos: [
    { x: MX, y: 20, texto: 'Entrada, sin sesión' },
    { x: MX, y: 1702, texto: 'Siempre visible arriba' },
  ],
  nodos: Object.fromEntries(Object.entries(Y).map(([k, y]) => [k, { x: MX, y, w: MW, h: MH }])) as Record<NodoId, Rect>,
};

/* ---------- La lista única de conexiones ---------- */

const menuA = (a: NodoId, col: number): Conexion => ({
  de: 'menu', a, tipo: 'enlace', accion: 'abre',
  ancho: col === 4
    ? [[MENU_X, 206], [MENU_X, fila(4)]]
    : [[MENU_X, 206], [MENU_X, BUS_MENU], [C[col]! + 150, BUS_MENU], [C[col]! + 150, fila(4)]],
  movil: [[DER, mc('menu')], [326, mc('menu')], [326, mc(a)], [DER, mc(a)]],
});
const cabeceraA = (a: NodoId, col: number): Conexion => ({
  de: 'cabecera', a, tipo: 'enlace', accion: a === 'sesiones' ? '«Sesiones» abre la agenda,' : 'tu avatar abre',
  ancho: [[1196, 64], [1212, 64], [1212, BUS_CABECERA], [C[col]! + 50, BUS_CABECERA], [C[col]! + 50, fila(4) + H]],
  movil: [[MX, mc('cabecera')], [38, mc('cabecera')], [38, mc(a)], [MX, mc(a)]],
});

export const CONEXIONES: Conexion[] = [
  // Entrada
  { de: 'primeraVez', a: 'vincular', tipo: 'enlace', accion: 'creas tu cuenta y sigues a',
    ancho: [[476, 64], [516, 64]], movil: abajo('primeraVez', 'vincular') },
  { de: 'vincular', a: 'hoy', tipo: 'enlace', accion: 'con el código de tu correo de Skool entras a',
    ancho: [[616, 92], [616, 118], [196, 118], [196, 150]],
    movil: [[MX, mc('vincular')], [28, mc('vincular')], [28, Y.hoy + 16], [MX, Y.hoy + 16]] },
  { de: 'ingresar', a: 'hoy', tipo: 'enlace', accion: 'entras directo a',
    ancho: [[136, 92], [136, 150]], movil: abajo('ingresar', 'hoy') },

  // Hoy
  { de: 'hoy', a: 'sesion', tipo: 'enlace', accion: '«Entrar» en la sesión en vivo abre la ficha de la',
    ancho: [[136, 206], [136, 268]], movil: abajo('hoy', 'sesion') },
  { de: 'hoy', a: 'mision', tipo: 'enlace', accion: '«Continuar» abre el paso exacto de la',
    ancho: [[236, 166], [262, 166], [262, 237], [566, 237], [566, 268]],
    movil: [[DER, Y.hoy + 14], [340, Y.hoy + 14], [340, mc('mision')], [DER, mc('mision')]] },
  { de: 'hoy', a: 'fuente', tipo: 'enlace', accion: '«Abrir fuente» en lo que BenjaBot encontró abre la',
    ancho: [[236, 190], [248, 190], [248, 390], [276, 390]],
    movil: [[DER, Y.hoy + 36], [320, Y.hoy + 36], [320, mc('fuente')], [DER, mc('fuente')]] },
  { de: 'hoy', a: 'wrapped', tipo: 'enlace', accion: 'la fila cerrable del aviso abre',
    ancho: [[36, 190], [22, 190], [22, cy(1)], [36, cy(1)]],
    movil: [[MX, Y.hoy + 36], [38, Y.hoy + 36], [38, mc('wrapped')], [MX, mc('wrapped')]] },

  // Buscar
  { de: 'buscar', a: 'conversacion', tipo: 'enlace', accion: '«Preguntarle a BenjaBot: tu texto» abre una',
    ancho: [[376, 206], [376, 268]], movil: abajo('buscar', 'conversacion') },
  { de: 'conversacion', a: 'fuente', tipo: 'enlace', accion: 'cada fuente citada abre la',
    ancho: [[376, 324], [376, 352]], movil: abajo('conversacion', 'fuente') },
  { de: 'fuente', a: 'conversacion', tipo: 'volver', accion: 'Atrás vuelve, en la misma posición, a la',
    ancho: [[276, 370], [266, 370], [266, 296], [276, 296]],
    movil: [[MX, Y.fuente + 12], [38, Y.fuente + 12], [38, mc('conversacion')], [MX, mc('conversacion')]] },
  { de: 'fuente', a: 'misCosas', tipo: 'estado', accion: '«Guardar» la deja en',
    ancho: [[326, 408], [326, fila(4)]],
    movil: [[MX, Y.fuente + 26], [8, Y.fuente + 26], [8, mc('misCosas')], [MX, mc('misCosas')]] },

  // Roadmap
  { de: 'roadmap', a: 'mision', tipo: 'enlace', accion: 'abre con la',
    ancho: [[616, 206], [616, 268]], movil: abajo('roadmap', 'mision') },
  { de: 'mision', a: 'jefe', tipo: 'enlace', accion: 'la semana cierra con el',
    ancho: [[616, 324], [616, 352]], movil: abajo('mision', 'jefe') },
  { de: 'jefe', a: 'beneficios', tipo: 'estado', accion: 'vencerlo desbloquea la plantilla de propuesta en',
    ancho: [[566, 408], [566, fila(4)]],
    movil: [[DER, mc('jefe')], [346, mc('jefe')], [346, Y.beneficios + 40], [DER, Y.beneficios + 40]] },

  // Comunidad
  { de: 'comunidad', a: 'resumen', tipo: 'enlace', accion: 'abre',
    ancho: [[856, 206], [856, 268]], movil: abajo('comunidad', 'resumen') },
  { de: 'comunidad', a: 'ranking', tipo: 'enlace', accion: 'abre',
    ancho: [[956, 178], [970, 178], [970, cy(1)], [956, cy(1)]],
    movil: [[DER, mc('comunidad')], [326, mc('comunidad')], [326, mc('ranking')], [DER, mc('ranking')]] },
  { de: 'comunidad', a: 'radar', tipo: 'enlace', accion: 'abre',
    ancho: [[956, 178], [970, 178], [970, cy(2)], [956, cy(2)]],
    movil: [[DER, mc('comunidad')], [326, mc('comunidad')], [326, mc('radar')], [DER, mc('radar')]] },
  { de: 'resumen', a: 'fuente', tipo: 'enlace', accion: 'cada post destacado abre su',
    ancho: [[756, 296], [730, 296], [730, 422], [426, 422], [426, 408]],
    movil: [[MX, mc('resumen')], [18, mc('resumen')], [18, Y.fuente + 40], [MX, Y.fuente + 40]] },
  { de: 'ranking', a: 'miembro', tipo: 'enlace', accion: 'cada nombre abre el',
    ancho: [[756, cy(1)], [742, cy(1)], [742, cy(3)], [756, cy(3)]],
    movil: [[MX, mc('ranking')], [38, mc('ranking')], [38, mc('miembro')], [MX, mc('miembro')]] },
  { de: 'radar', a: 'miembro', tipo: 'enlace', accion: 'cada ficha abre el',
    ancho: [[856, 492], [856, 520]], movil: abajo('radar', 'miembro') },

  // Menú
  menuA('misCosas', 1),
  menuA('beneficios', 2),
  menuA('sesiones', 0),
  menuA('perfil', 3),
  menuA('ajustes', 4),
  { de: 'perfil', a: 'ajustes', tipo: 'enlace', accion: 'desde tu perfil llegas a',
    ancho: [[956, cy(4)], [996, cy(4)]], movil: abajo('perfil', 'ajustes') },

  // Cabecera, en todas las pantallas
  cabeceraA('sesiones', 0),
  cabeceraA('perfil', 3),
];

export const salidasDe = (id: NodoId) => CONEXIONES.filter((c) => c.de === id);

/** Grupos de la versión en lista, en el orden del dibujo del celular. */
export const GRUPOS_LISTA: { titulo: string; nota?: string; nodos: NodoId[] }[] = [
  { titulo: 'Entrada, sin sesión', nodos: ['primeraVez', 'vincular', 'ingresar'] },
  { titulo: 'Hoy', nota: 'Destino de la barra inferior. El aviso cerrable de Hoy también lleva a Wrapped 2026, que tiene acceso directo desde la barra del celular y la cabecera de escritorio.', nodos: ['hoy', 'sesion', 'wrapped'] },
  { titulo: 'Buscar', nota: 'Destino de la barra inferior.', nodos: ['buscar', 'conversacion', 'fuente'] },
  { titulo: 'Roadmap', nota: 'Destino de la barra inferior. Plan de 4 semanas: cada tarea es una misión y cada semana cierra con un jefe.', nodos: ['roadmap', 'mision', 'jefe'] },
  { titulo: 'Comunidad', nota: 'Está en Menú en el celular y en el menú lateral en escritorio. El grupo reúne Resumen, Ranking, Radar, Sesiones y el Glosario Imperial (en el sitio de Imperio).', nodos: ['comunidad', 'resumen', 'ranking', 'radar', 'miembro'] },
  { titulo: 'Menú', nota: 'Quinto destino de la barra inferior del celular. En escritorio, los grupos están en el menú lateral. Desde el grupo Tuyo también llegas a Wrapped 2026.', nodos: ['menu', 'misCosas', 'beneficios', 'sesiones', 'perfil', 'ajustes'] },
  { titulo: 'Cabecera, en todas las pantallas', nota: 'La corona, Sesiones y tu avatar están arriba. En escritorio, Wrapped 2026 está junto a la fecha.', nodos: ['cabecera'] },
];

/** Polilínea ortogonal con esquinas redondeadas (radio `rad`). */
export function trazo(puntos: readonly Punto[], rad = 8): string {
  if (puntos.length < 2) return '';
  const [x0, y0] = puntos[0]!;
  let d = `M${x0} ${y0}`;
  for (let i = 1; i < puntos.length; i++) {
    const [x, y] = puntos[i]!;
    const sig = puntos[i + 1];
    if (!sig) {
      d += ` L${x} ${y}`;
      break;
    }
    const [px, py] = puntos[i - 1]!;
    const [nx, ny] = sig;
    const lenIn = Math.hypot(x - px, y - py);
    const lenOut = Math.hypot(nx - x, ny - y);
    const k = Math.min(rad, lenIn / 2, lenOut / 2);
    const ax = x - ((x - px) / (lenIn || 1)) * k;
    const ay = y - ((y - py) / (lenIn || 1)) * k;
    const bx = x + ((nx - x) / (lenOut || 1)) * k;
    const by = y + ((ny - y) / (lenOut || 1)) * k;
    d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`;
  }
  return d;
}
