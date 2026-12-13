import { afterEach, describe, expect, it, vi } from 'vitest';
import { fuentes, miembros, otraIdentidad, yo } from '../../src/data/catalogo';
import type { Resultado, TipoFuente } from '../../src/domain/contratos';
import { cursorDePagina, IDS, paginaDeCursor, POR_PAGINA } from '../../src/domain/manifiesto';
import { GET as getContenidos } from '../../src/pages/api/contenidos';
import { GET as getMiembros } from '../../src/pages/api/miembros';
import { GET as getRanking } from '../../src/pages/api/ranking';
import {
  buscarContenidos, buscarMiembros, confirmarGuardado, consultarRanking, indiceFuente, palabras,
} from '../../src/servidor/catalogo';
import { json, leerEscenario, leerPagina, simularLectura } from '../../src/servidor/http';

function dato<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) throw new Error(resultado.fallo.mensaje);
  return resultado.dato;
}

describe('GET contenidos', () => {
  it.each([
    ['IA', 'todos', ['cl-131']],
    ['n8n', 'todos', ['cl-108', 'cl-115', 'c-134']],
    ['API', 'todos', []],
    ['primera reunión', 'todos', ['v-101', 'c-114']],
    ['primera reunión?', 'video', ['v-101']],
    ['cómo consigo mi primera reunión', 'todos', ['v-101']],
  ] as const)('encuentra las fuentes conocidas para «%s» en %s', (q, tipo, ids) => {
    const resultado = dato(buscarContenidos(q, tipo, 1, 'normal'));
    expect(resultado.elementos.map(({ id }) => id)).toEqual(ids);
    expect(resultado.total).toBe(ids.length);
    expect(resultado.q).toBe(q);
    expect(resultado.siguiente).toBeNull();
  });

  it('conserva las facetas de todos los tipos al filtrar por video', () => {
    const video = dato(buscarContenidos('primera reunión?', 'video', 1, 'normal'));
    expect(video.facetas).toEqual({ post: 0, comentario: 1, clase: 0, video: 1 });
  });

  it('normaliza el contenido de los tres campos', () => {
    expect(palabras('¿AyÚdA? IA')).toEqual(['ayuda', 'ia']);
    const fuente = fuentes.find(({ id }) => id === IDS.fuenteHallazgo)!;
    expect(indiceFuente({
      ...fuente, titulo: 'TÍTULO', extracto: 'Extrácto?', cuerpo: ['Cuerpo uno.', 'Cuerpo dos.'],
    })).toBe('titulo extracto cuerpo uno cuerpo dos');
  });

  it.each<TipoFuente | 'todos'>(['todos', 'post', 'comentario', 'clase', 'video'])(
    'pagina sin duplicados e incluye todos los resultados de tipo %s',
    (tipo) => {
      const ids: string[] = [];
      let pagina = 1;
      let siguiente: string | null;
      do {
        const resultado = dato(buscarContenidos('', tipo, pagina, 'error-guardado'));
        expect(resultado.elementos.length).toBeLessThanOrEqual(10);
        expect(resultado.tipo).toBe(tipo);
        ids.push(...resultado.elementos.map(({ id }) => id));
        siguiente = resultado.siguiente;
        expect(siguiente).toBe(ids.length < (resultado.total ?? 0) ? cursorDePagina(pagina + 1) : null);
        pagina++;
      } while (siguiente);
      const esperadas = tipo === 'todos' ? fuentes : fuentes.filter((fuente) => fuente.tipo === tipo);
      expect(ids).toEqual(esperadas.map(({ id }) => id));
      expect(new Set(ids).size).toBe(ids.length);
      if (tipo === 'video') expect(ids).toContain(IDS.fuenteHallazgo);
    },
  );

  it('devuelve éxito con lista y facetas vacías en el escenario vacio', () => {
    expect(buscarContenidos('ayuda?', 'todos', 1, 'vacio')).toEqual({
      ok: true,
      dato: {
        q: 'ayuda?', tipo: 'todos', elementos: [], total: 0, siguiente: null,
        facetas: { post: 0, comentario: 0, clase: 0, video: 0 },
      },
    });
  });
});

describe('GET miembros', () => {
  it('recorre los 500 miembros ordenados y permite abrir directamente la página 20', () => {
    const nombres = new Intl.Collator('es-CL', { sensitivity: 'base' });
    const ordenados = [...miembros].sort((a, b) => nombres.compare(a.nombre, b.nombre) ||
      a.id.localeCompare(b.id, 'es-CL'));
    const ids: string[] = [];
    for (let pagina = 1; pagina <= 20; pagina++) {
      const resultado = buscarMiembros('', paginaDeCursor(cursorDePagina(pagina))).dato;
      expect(resultado.total).toBe(500);
      expect(resultado.elementos).toHaveLength(POR_PAGINA);
      expect(resultado.siguiente).toBe(pagina === 20 ? null : cursorDePagina(pagina + 1));
      ids.push(...resultado.elementos.map(({ id }) => id));
    }
    expect(ids).toEqual(ordenados.map(({ id }) => id));
    expect(new Set(ids).size).toBe(500);
    expect(buscarMiembros('', paginaDeCursor('p20')).dato.elementos).toEqual(ordenados.slice(-POR_PAGINA));
  });

  it('busca por nombre de usuario y pagina sólo los miembros filtrados', () => {
    const miembro = miembros[0]!;
    const { elementos, total, siguiente } = buscarMiembros(miembro.usuario.toUpperCase(), 1).dato;
    expect(elementos).toContainEqual(miembro);
    expect(total).toBeGreaterThanOrEqual(elementos.length);
    expect(siguiente).toBe(total! > POR_PAGINA ? 'p2' : null);
  });
});

describe('GET ranking', () => {
  function solicitarRanking(consulta: string) {
    const url = new URL(`https://example.test/api/ranking?${consulta}`);
    const request = new Request(url);
    return getRanking({ url, request });
  }

  it.each(['7d', '30d', 'historico'] as const)('incluye el top y tu fila para %s', (periodo) => {
    const resultado = consultarRanking(periodo).dato;
    expect(resultado.periodo).toBe(periodo);
    expect(resultado.top).toHaveLength(10);
    expect(resultado.top.map(({ puesto }) => puesto)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(resultado.top.map(({ puntos }) => puntos)).toEqual(resultado.top.map(({ puntos }) => puntos).sort((a, b) => b - a));
    expect(resultado.tuFila).toMatchObject({ miembroId: IDS.yo, nombre: yo.nombre, iniciales: yo.iniciales });
    expect(resultado.top[0]).toMatchObject({ nombre: expect.stringMatching(/\S/), iniciales: expect.stringMatching(/\S/) });
    if (periodo === '30d') expect(resultado.tuFila.puesto).toBe(yo.puesto30d);
  });

  it.each([
    ['7d', 75],
    ['30d', otraIdentidad.puntos],
    ['historico', otraIdentidad.puntos],
  ] as const)('devuelve la fila de Tomás fuera del top en %s', async (periodo, puntos) => {
    const respuesta = await solicitarRanking(`periodo=${periodo}&miembro=${IDS.otraIdentidad}`);
    expect(respuesta.status).toBe(200);
    const resultado = await respuesta.json();
    expect(resultado).toMatchObject({
      ok: true,
      dato: { periodo, top: consultarRanking(periodo).dato.top, tuFila: { miembroId: IDS.otraIdentidad, puntos, nombre: otraIdentidad.nombre, iniciales: otraIdentidad.iniciales } },
    });
    expect(resultado.dato.tuFila.puesto).toBeGreaterThan(10);
    if (periodo === '30d') expect(resultado.dato.tuFila.puesto).toBe(otraIdentidad.puesto30d);
  });

  it.each(['', `miembro=${IDS.yo}`, 'miembro=', 'miembro=m-002'])(
    'devuelve la fila de Camila con la consulta «%s»', async (consulta) => {
      const respuesta = await solicitarRanking(consulta);
      expect(respuesta.status).toBe(200);
      expect(await respuesta.json()).toEqual(consultarRanking('30d'));
    },
  );
});

describe('PUT guardados', () => {
  it('confirma tanto el alta como la baja aunque haya un escenario de otra operación', async () => {
    for (const activo of [true, false]) {
      const respuesta = json(confirmarGuardado(IDS.fuenteHallazgo, activo, 'lento'));
      expect(respuesta.status).toBe(200);
      expect(await respuesta.json()).toEqual({ ok: true, dato: { fuenteId: IDS.fuenteHallazgo, activo } });
    }
  });

  it('responde 503 reintentable y conserva el 404 para fuentes inexistentes', async () => {
    const falla = json(confirmarGuardado(IDS.fuenteHallazgo, true, 'error-guardado'));
    expect(falla.status).toBe(503);
    expect(await falla.json()).toEqual({
      ok: false, fallo: {
        codigo: 'temporal', mensaje: 'No pudimos guardar. Tu lista quedó como estaba.', reintentable: true,
      },
    });
    expect(json(confirmarGuardado('fuente-inexistente', true, 'error-guardado')).status).toBe(404);
  });
});

describe('parámetros y escenarios de lectura', () => {
  afterEach(() => vi.useRealTimers());

  it('acepta los cursores del manifiesto y rechaza valores inválidos', () => {
    const url = new URL('https://example.test/');
    expect(leerPagina(url)).toBe(1);
    url.searchParams.set('cursor', 'p20');
    expect(leerPagina(url)).toBe(20);
    for (const invalido of ['p0', 'p2.5', 'x20', 'p99999999999999999']) {
      url.searchParams.set('cursor', invalido);
      expect(leerPagina(url)).toBeNull();
    }
  });

  it('sólo demora las lecturas cuando el escenario es lento', async () => {
    vi.useFakeTimers();
    const signal = new AbortController().signal;
    const url = new URL('https://example.test/?escenario=lento');
    let termino = false;
    const lectura = simularLectura(leerEscenario(url), signal).then(() => { termino = true; });

    await vi.advanceTimersByTimeAsync(2499);
    expect(termino).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await lectura;
    expect(termino).toBe(true);

    for (const escenario of ['desconocido', 'ia-40s']) {
      url.searchParams.set('escenario', escenario);
      await simularLectura(leerEscenario(url), signal);
      expect(vi.getTimerCount()).toBe(0);
    }
  });
});

it.each([
  [getContenidos, 'contenidos/?tipo=inventado'],
  [getMiembros, 'miembros/?cursor=p0'],
  [getRanking, 'ranking/?periodo=inventado'],
] as const)('responde 400 ante parámetros de lectura inválidos en %s', async (leer, consulta) => {
  const url = new URL(`https://example.test/api/${consulta}`);
  const respuesta = await leer({ url, request: new Request(url) });
  expect(respuesta.status).toBe(400);
  expect(await respuesta.json()).toMatchObject({ ok: false, fallo: { codigo: 'invalido', reintentable: false } });
});
