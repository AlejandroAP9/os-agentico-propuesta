/**
 * Rutas e identificadores compartidos de la demo. Las funciones de este módulo centralizan
 * la construcción de enlaces entre pantallas.
 */

import type { Id, Periodo, TipoFuente } from './contratos';

/** IDs ficticios estables que cruzan pantallas. */
export const IDS = {
  yo: 'm-yo', // la cuenta de la demo: «Camila Fuentes Arancibia»
  otraIdentidad: 'm-otra', // segunda cuenta para probar que cerrar sesión no deja rastros
  miembroDestacado: 'm-001', // perfil ajeno que se abre desde Ranking y Resumen
  plan: 'r1',
  misionEnCurso: 'mi-2-2', // la misión que Hoy retoma y Roadmap muestra
  jefe: 'j-2', // «Primera reunión con un cliente», semana 2
  fuenteHallazgo: 'v-101', // la clase que BenjaBot encontró ayer (video)
  conversacion: 'c1', // conversación de ejemplo que cita la fuente del hallazgo
  sesionEnVivo: 's1',
  sesionProxima: 's2',
  insigniaJefe: 'ins-primera-reunion',
  plantillaPropuesta: 'b-plantilla-propuesta',
} as const;

export type Vista = 'guardados' | 'notas' | 'ideas';
export type VistaRoadmap = 'mision' | 'jefe' | 'ficha' | 'historial';
export type VistaBeneficios = 'convenios' | 'apps' | 'plantillas';

const q = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
};

export const rutas = {
  // Propuesta (para el jurado)
  portada: () => '/',
  mapa: () => '/mapa/',
  navegacion: () => '/navegacion/',
  entrada: () => '/entrada/',
  pantallas: () => '/pantallas/',
  queResolvi: () => '/que-resolvi/',
  porQueAsi: () => '/por-que-asi/',
  pruebaDiseno: (archivo: string) => '/por-que-asi/pruebas/' + archivo + '.txt',
  fichaTecnica: () => '/ficha-tecnica/',
  sistema: () => '/sistema/', // mini sistema de diseño (opcional)
  evaluar: () => '/evaluar/', // enlaces a cada escenario

  // Entrada de la demo
  primeraVez: () => '/demo/primera-vez/',
  ingresar: () => '/demo/ingresar/',
  vincular: () => '/demo/vincular/',

  // Demo
  hoy: () => '/demo/hoy/',
  buscar: (p: { q?: string; tipo?: TipoFuente | 'todos' } = {}) => `/demo/buscar/${q(p)}`,
  conversacion: (id: Id) => `/demo/buscar/conversacion/${id}/`,
  fuente: (id: Id, desde?: { conversacion?: Id; q?: string }) =>
    `/demo/contenido/${id}/${q({ desde: desde?.conversacion, q: desde?.q })}`,
  roadmap: (p: { semana?: number; vista?: VistaRoadmap } = {}) =>
    `/demo/roadmap/plan/${IDS.plan}/semana/${p.semana ?? 2}/${q({ vista: p.vista })}`,
  jefe: (semana = 2) => `/demo/roadmap/plan/${IDS.plan}/semana/${semana}/${q({ vista: 'jefe' })}`,
  comunidad: () => '/demo/comunidad/',
  resumen: (semana?: string) => `/demo/comunidad/resumen/${q({ semana })}`,
  ranking: (periodo: Periodo = '30d') => `/demo/comunidad/ranking/${q({ periodo })}`,
  radar: (p: { q?: string; pagina?: number } = {}) => `/demo/comunidad/radar/${q(p)}`,
  miembro: (id: Id) => `/demo/miembros/${id}/`,
  misCosas: (vista: Vista = 'guardados') => `/demo/mis-cosas/${q({ vista })}`,
  beneficios: (vista: VistaBeneficios = 'convenios') => `/demo/beneficios/${q({ vista })}`,
  beneficio: (id: Id) => `/demo/beneficios/${id}/`,
  sesiones: () => '/demo/sesiones/',
  sesion: (id: Id) => `/demo/sesiones/${id}/`,
  perfil: () => '/demo/perfil/',
  ajustes: () => '/demo/perfil/ajustes/',
  wrapped: () => '/demo/wrapped/2026/',
  menu: () => '/demo/menu/',
} as const;

/** Destinos de la barra inferior (celular) y del menú lateral (escritorio). */
/** Barra inferior del celular. El Wrapped va al centro y en dorado: es lo que el equipo quiere que todos vean.
 *  Comunidad (Resumen, Ranking, Radar) sigue a un toque desde Menú y en el menú lateral de escritorio. */
export const DESTINOS_PRINCIPALES = [
  { id: 'hoy', nombre: 'Hoy', ruta: rutas.hoy(), icono: 'hoy', especial: false },
  { id: 'roadmap', nombre: 'Roadmap', ruta: rutas.roadmap(), icono: 'roadmap', especial: false },
  { id: 'wrapped', nombre: 'Wrapped 2026', corto: 'Wrapped', ruta: rutas.wrapped(), icono: 'corona', especial: true },
  { id: 'buscar', nombre: 'Buscar', ruta: rutas.buscar(), icono: 'buscar', especial: false },
  { id: 'menu', nombre: 'Menú', ruta: rutas.menu(), icono: 'menu', especial: false },
] as const;

/** El Glosario Imperial publicado por Imperio. Se abre en otra pestaña: no es parte de la demo. */
export const GLOSARIO_IMPERIAL = 'https://imperio-onboarding.vercel.app/glosario';

/** Grupos del menú lateral de escritorio y de la página Menú del celular. */
export const GRUPOS_MENU = [
  {
    nombre: null,
    items: [
      { nombre: 'Hoy', ruta: rutas.hoy(), icono: 'hoy' },
      { nombre: 'Buscar', ruta: rutas.buscar(), icono: 'buscar' },
      { nombre: 'Roadmap', ruta: rutas.roadmap(), icono: 'roadmap' },
    ],
  },
  {
    nombre: 'Comunidad',
    items: [
      { nombre: 'Resumen', ruta: rutas.resumen(), icono: 'resumen' },
      { nombre: 'Ranking', ruta: rutas.ranking(), icono: 'ranking' },
      { nombre: 'Radar', ruta: rutas.radar(), icono: 'radar' },
      { nombre: 'Sesiones', ruta: rutas.sesiones(), icono: 'sesiones' },
      { nombre: 'Glosario', ruta: GLOSARIO_IMPERIAL, icono: 'clase', externo: true },
    ],
  },
  {
    nombre: 'Tuyo',
    items: [
      { nombre: 'Mis cosas', ruta: rutas.misCosas(), icono: 'mis-cosas' },
      { nombre: 'Beneficios', ruta: rutas.beneficios(), icono: 'beneficios' },
      { nombre: 'Wrapped 2026', ruta: rutas.wrapped(), icono: 'corona' },
    ],
  },
] as const;

/** En la demo, `?pagina=N` se traduce al cursor `p<N>` de /api/miembros (25 por página).
 *  La API de destino admite cursores opacos que el cliente reenvía sin interpretarlos. */
export const POR_PAGINA = 25;
export const cursorDePagina = (pagina: number) => (pagina <= 1 ? null : `p${pagina}`);
export const paginaDeCursor = (cursor: string | null) => (cursor ? Number(cursor.slice(1)) || 1 : 1);

/** Fecha y hora congeladas de la demo, en Santiago. La demo se ve igual siempre. */
export const AHORA_DEMO = '2026-12-14T19:10:00-03:00';
export const ZONA = 'America/Santiago';
