import { citarFuente, fuente, fuentes, hallazgo, miembros, ranking } from '../data/catalogo';
import type {
  DetalleHallazgo, Escenario, EstadoGuardado, FacetasBusqueda, Fuente, Pagina, Periodo, Resultado, ResultadoBusqueda, TipoFuente,
} from '../domain/contratos';
import { cursorDePagina, IDS, POR_PAGINA } from '../domain/manifiesto';

const POR_PAGINA_BUSQUEDA = 10;
const palabrasVacias = new Set(['como', 'mi', 'tu', 'el', 'la', 'de', 'en', 'que', 'para', 'un', 'una']);
const ordenNombres = new Intl.Collator('es-CL', { sensitivity: 'base' });
const directorio = [...miembros].sort((a, b) =>
  ordenNombres.compare(a.nombre, b.nombre) || a.id.localeCompare(b.id, 'es-CL'),
);

export function palabras(texto: string): string[] {
  return texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function indiceFuente({ titulo, extracto, cuerpo }: Fuente): string {
  return palabras([titulo, extracto, ...cuerpo].join(' ')).join(' ');
}

const indiceFuentes = fuentes.map((fuente) => {
  const texto = indiceFuente(fuente);
  return { fuente, texto, terminos: new Set(texto.split(' ')) };
});

export function fuentesQueCoinciden(terminos: string[]): Fuente[] {
  return indiceFuentes
    .filter((entrada) => terminos.every((termino) => termino.length <= 3
      ? entrada.terminos.has(termino) : entrada.texto.includes(termino)))
    .map(({ fuente }) => fuente);
}

function paginar<T>(elementos: T[], pagina: number, porPagina: number): Pagina<T> {
  const inicio = (pagina - 1) * porPagina;
  const fin = inicio + porPagina;
  return {
    elementos: elementos.slice(inicio, fin),
    siguiente: fin < elementos.length ? cursorDePagina(pagina + 1) : null,
    total: elementos.length,
  };
}

export function buscarContenidos(
  q: string, tipo: TipoFuente | 'todos', pagina: number, escenario: Escenario,
): Resultado<ResultadoBusqueda> {
  const terminos = palabras(q).filter((termino) => !palabrasVacias.has(termino))
    .map((termino) => termino === 'consigo' ? 'conseguir' : termino);
  const coincidencias = escenario === 'vacio' ? [] : fuentesQueCoinciden(terminos);
  const facetas: FacetasBusqueda = { post: 0, comentario: 0, clase: 0, video: 0 };
  for (const fuente of coincidencias) facetas[fuente.tipo] += 1;
  const filtradas = tipo === 'todos' ? coincidencias : coincidencias.filter((fuente) => fuente.tipo === tipo);
  return { ok: true, dato: { q, tipo, facetas, ...paginar(filtradas, pagina, POR_PAGINA_BUSQUEDA) } };
}

export function buscarMiembros(q: string, pagina: number) {
  const terminos = palabras(q);
  const coincidencias = terminos.length === 0 ? directorio : directorio.filter((miembro) => {
    const texto = palabras([
      miembro.nombre, miembro.usuario, miembro.ciudad, miembro.rol, ...miembro.ofrece, ...miembro.busca,
    ].join(' ')).join(' ');
    return terminos.every((termino) => texto.includes(termino));
  });
  return { ok: true, dato: paginar(coincidencias, pagina, POR_PAGINA) } as const;
}

export function consultarRanking(periodo: Periodo, miembro?: string | null) {
  const miembroId = miembro === IDS.otraIdentidad ? IDS.otraIdentidad : IDS.yo;
  const { top, tuFila } = ranking(periodo, miembroId);
  return { ok: true, dato: { periodo, top: top.slice(0, 10), tuFila } } as const;
}

export function consultarHallazgo(escenario: Escenario): Resultado<DetalleHallazgo> {
  const { fuenteId, ...contexto } = hallazgo;
  const ficha = fuente(fuenteId);
  if (escenario === 'error-region' || !ficha) {
    return {
      ok: false,
      fallo: { codigo: 'temporal', mensaje: 'No pudimos traer lo que encontró BenjaBot.', reintentable: true },
    };
  }
  return { ok: true, dato: { ...contexto, fuente: citarFuente(ficha) } };
}

export function confirmarGuardado(
  fuenteId: string, activo: boolean, escenario: Escenario,
): Resultado<EstadoGuardado> {
  if (!fuente(fuenteId)) {
    return { ok: false, fallo: { codigo: 'no_existe', mensaje: 'No encontramos esa fuente.', reintentable: false } };
  }
  if (escenario === 'error-guardado') {
    return {
      ok: false,
      fallo: {
        codigo: 'temporal',
        mensaje: 'No pudimos guardar. Tu lista quedó como estaba.',
        reintentable: true,
      },
    };
  }
  return { ok: true, dato: { fuenteId, activo } };
}
