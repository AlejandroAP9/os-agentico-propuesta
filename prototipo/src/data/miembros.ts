import type { Id, Miembro, Nivel, Periodo, Ranking, Yo } from '../domain/contratos';
import { IDS } from '../domain/manifiesto';

/** Niveles de Imperio, como los nombra la comunidad en Skool (del 2 al 9). El nivel 1 no figura en el material. */
export const nombresNivel: Record<Nivel, string> = {
  1: 'Explorador', 2: 'Aprendiz', 3: 'Recluta', 4: 'Soldado', 5: 'Capitán',
  6: 'Comandante', 7: 'General', 8: 'Gran Maestro', 9: 'Æternum',
};

/** Lo que se desbloquea al llegar a cada nivel, con las palabras de Imperio. */
export const DESBLOQUEO_NIVEL: Partial<Record<Nivel, string>> = {
  2: 'el OS Agéntico y el Glosario Imperial.',
  3: 'el curso Cómo Vender, con Franco Ricci.',
  4: 'cuenta gratis de GoHighLevel y mención en YouTube.',
  5: 'afila el criterio, el único activo escaso de esta era.',
  6: 'la Sesión de Comandantes mensual, donde se decide hacia dónde va Imperio.',
  7: 'la Sesión de Generales semestral, donde nacen alianzas y negocios reales.',
  8: 'la polera «Ya se encargó mi agente», prioridad para tus propuestas y opción a una beca Legacy.',
  9: 'conversación directa y la revelación de la Octava Verdad.',
};

export const yo: Yo = {
  id: IDS.yo, nombre: 'Camila Fuentes Arancibia', usuario: '@camila.fuentes', iniciales: 'CF',
  nivel: 6, nombreNivel: nombresNivel[6], puntos: 4870, ciudad: 'Valparaíso', rol: 'Consultora de automatización',
  ofrece: ['n8n', 'Automatización de ventas'], busca: ['Primeros clientes', 'Copy para LinkedIn'], insignias: [],
  correo: 'camila@ejemplo.cl', plan: 'mensual', puntosParaSiguienteNivel: 630, puesto30d: 214,
  racha: { actual: 6, mejor: 14, ultimosDias: [true, true, true, true, true, true] },
};

export const otraIdentidad: Yo = {
  id: IDS.otraIdentidad, nombre: 'Tomás Riquelme', usuario: '@tomas.r', iniciales: 'TR', nivel: 3,
  nombreNivel: nombresNivel[3], puntos: 860, ciudad: 'Talca', rol: 'Analista de operaciones',
  ofrece: ['Planillas', 'Documentación'], busca: ['Agentes de voz', 'n8n'], insignias: [],
  correo: 'tomas@ejemplo.cl', plan: 'mensual', puntosParaSiguienteNivel: 140, puesto30d: 434,
  racha: { actual: 0, mejor: 3, ultimosDias: [false, true, true, true, false, false] },
};

const destacado: Miembro = {
  id: IDS.miembroDestacado, nombre: 'María José Valenzuela de la Fuente', usuario: '@mjvalenzuela', iniciales: 'MV',
  nivel: 8, nombreNivel: 'Gran Maestra', puntos: 18_734, ciudad: 'Santiago', rol: 'Agencia de IA para clínicas',
  ofrece: ['Agentes de voz', 'Ventas B2B'], busca: ['Socios técnicos'], insignias: [],
};

const nombres = [
  'Isidora Antonia', 'Vicente Andrés', 'Renata Sofía', 'Bastián Ignacio', 'Amanda Belén', 'Diego Emiliano',
  'Florencia Paz', 'Benjamín Alonso', 'Antonia Fernanda', 'Joaquín Mateo', 'Julieta Rosario', 'Gaspar Nicolás',
  'Catalina Esperanza', 'Matías Esteban', 'Luciana Mercedes', 'Sebastián Rafael', 'Milagros Lucía', 'Samuel Elías',
  'Amparo Josefina', 'Emilio Salvador', 'Daniela Rocío', 'Thiago Gabriel', 'Valeria Guadalupe', 'Iñaki Lorenzo',
  'Pilar Alejandra', 'Adrián Julián', 'Elena Victoria', 'Martín Octavio', 'Inés Dominga', 'Agustín Pedro',
];
const apellidos = [
  'Araya', 'Sepúlveda', 'Catrileo', 'Quispe', 'Véliz', 'Montalvo', 'Navarrete', 'Aguirre', 'Mella', 'Huenchumil',
  'Bahamondes', 'Chavarría', 'Caicedo', 'Salvatierra', 'Escalante', 'Mancilla', 'del Río Claro', 'de la Vega',
  'de los Ríos Villarroel', 'del Valle Montenegro', 'de la Peña Alvarado', 'de la Torre del Solar',
];
const ciudades = [
  'Santiago', 'Valparaíso', 'Concepción', 'Temuco', 'Puerto Montt', 'La Serena', 'Antofagasta', 'Talca',
  'Lima', 'Bogotá', 'Medellín', 'Quito', 'Montevideo', 'Córdoba', 'Ciudad de México', 'San José',
];
const perfiles = [
  { rol: 'Consultoría de automatización', ofrece: ['n8n', 'Integraciones'], busca: ['Primeros clientes'] },
  { rol: 'Diseño conversacional', ofrece: ['Agentes de voz', 'Guiones'], busca: ['Socios técnicos'] },
  { rol: 'Operaciones comerciales', ofrece: ['Ventas B2B', 'CRM'], busca: ['Automatización de ventas'] },
  { rol: 'Producción de contenido', ofrece: ['Copy para LinkedIn', 'Edición de video'], busca: ['Claude', 'n8n'] },
  { rol: 'Desarrollo de agentes', ofrece: ['Claude', 'Evaluación de agentes'], busca: ['Diseño conversacional'] },
  { rol: 'Investigación de clientes', ofrece: ['Entrevistas', 'Ventas consultivas'], busca: ['Integraciones'] },
  { rol: 'Operaciones para agencias', ofrece: ['Documentación', 'Automatización de ventas'], busca: ['Ventas B2B'] },
];

const umbrales: readonly (readonly [number, Nivel])[] = [
  [19_000, 9], [12_000, 8], [5500, 7], [3500, 6], [2200, 5], [1000, 4], [600, 3], [250, 2], [0, 1],
];
const sinTildes = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function generarMiembros(): Miembro[] {
  let semilla = 20261214;
  const entero = (max: number) => {
    semilla = (Math.imul(semilla, 1_664_525) + 1_013_904_223) >>> 0;
    return Math.floor(semilla / 0x1_0000_0000 * max);
  };

  return Array.from({ length: 499 }, (_, indice) => {
    const numero = indice + 2;
    const id = `m-${String(numero).padStart(3, '0')}`;
    const nombresPropios = nombres[indice % nombres.length]!;
    const primerNombre = nombresPropios.split(' ')[0]!;
    const largo = indice % 17 === 0;
    const apellido = largo ? apellidos[18 + entero(4)]! : apellidos[Math.floor(indice / nombres.length)]!;
    const segundo = largo ? apellidos[18 + (apellidos.indexOf(apellido) - 17) % 4]! : apellidos[entero(18)]!;
    const nombre = `${largo || indice % 3 === 0 ? nombresPropios : primerNombre} ${apellido} ${segundo}`;
    const puntosRecientes = puntos30d(numero);
    const puntos = puntosRecientes + entero(numero <= 213 ? 9500 : 2800);
    const nivel = umbrales.find(([minimo]) => puntos >= minimo)?.[1] ?? 1;
    const perfil = perfiles[entero(perfiles.length)]!;

    return {
      id, nombre, usuario: `@${sinTildes(primerNombre)}.${sinTildes(apellido).replaceAll(' ', '')}${numero}`,
      iniciales: primerNombre[0]! + apellido[0]!.toUpperCase(),
      nivel, nombreNivel: nombresNivel[nivel], puntos, ciudad: ciudades[entero(ciudades.length)]!,
      rol: perfil.rol, ofrece: [...perfil.ofrece], busca: [...perfil.busca], insignias: [],
    };
  });
}

// Los 213 primeros IDs quedan delante de Camila en 30 días. La tabla calcula los puestos a partir de esos puntos.
function puntos30d(numero: number): number {
  if (numero === 1) return 12_850;
  if (numero <= 213) return 4880 + (213 - numero) * 37;
  return Math.max(0, 4800 - (numero - 214) * 18);
}

export const miembros: Miembro[] = [destacado, ...generarMiembros()];
const porId = new Map([yo, otraIdentidad, ...miembros].map((persona) => [persona.id, persona]));
export const miembro = (id: Id) => porId.get(id);

export const ranking = (periodo: Periodo, miembroId: typeof IDS.yo | typeof IDS.otraIdentidad = IDS.yo): Ranking => {
  const puntosYo = periodo === '7d' ? 360 : yo.puntos;
  const puntosOtraIdentidad = periodo === '7d' ? 75 : otraIdentidad.puntos;
  const fila = ({ id, nombre, iniciales }: Miembro, puntos: number) =>
    ({ miembroId: id, nombre, iniciales, puntos });
  const filas = miembros.map((persona, indice) => {
    const recientes = puntos30d(indice + 1);
    const puntos = periodo === '7d' ? Math.floor(recientes * (1 + indice % 4) / 16)
      : periodo === '30d' ? recientes : persona.puntos;
    return fila(persona, puntos);
  });
  filas.push(fila(yo, puntosYo), fila(otraIdentidad, puntosOtraIdentidad));
  const ordenadas = filas.sort((a, b) => b.puntos - a.puntos || a.miembroId.localeCompare(b.miembroId))
    .map((fila, indice) => ({ ...fila, puesto: indice + 1 }));

  return { periodo, top: ordenadas.slice(0, 10), tuFila: ordenadas.find((fila) => fila.miembroId === miembroId)! };
};
