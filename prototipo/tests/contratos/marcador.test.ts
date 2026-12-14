import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { otraIdentidad, yo } from '../../src/data/miembros';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import { claveSesion, entrarDemo, estadoDemo, estadoInicial, marcarPaso, marcarPrimerPaso } from '../../src/interactions/estado-demo';
import { marcador, montarMarcador, resumenMarcador } from '../../src/interactions/marcador';
import { progresoMarco } from '../../src/interactions/progreso-marco';

beforeEach(() => {
  const almacen = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => almacen.get(clave) ?? null,
    setItem: (clave: string, valor: string) => almacen.set(clave, valor),
  });
  vi.stubGlobal('window', new EventTarget());
});

afterEach(() => vi.unstubAllGlobals());

it.each([yo, otraIdentidad])('la racha inicial de $nombre coincide con el tramo final de los seis días', ({ racha }) => {
  expect(racha.ultimosDias).toHaveLength(6);
  expect(racha.ultimosDias.reduce((seguidos, activo) => activo ? seguidos + 1 : 0, 0)).toBe(racha.actual);
});

it.each([
  { miembro: yo, nombre: 'Camila', nivel: 6, faltan: 630, dias: 6, texto: 'Un paso de hoy la lleva a 7 días.' },
  { miembro: otraIdentidad, nombre: 'Tomás', nivel: 3, faltan: 140, dias: 0, texto: 'Un paso de 3 min hoy enciende tu racha.' },
])('actualiza la racha de $nombre al marcar un paso y comparte el progreso del menú', async ({ miembro, nombre, nivel, faltan, dias, texto }) => {
  expect(entrarDemo(miembro.id)).toBe(true);
  const inicial = estadoDemo();
  const antes = marcador(inicial);
  expect(antes).toMatchObject({
    miembroId: miembro.id, nombreCorto: nombre, nivel, faltan, alcanzado: false, textoRacha: texto,
    racha: { dias, mejor: miembro.racha.mejor, hoySuma: false },
  });
  expect(antes.racha.dias7.map(({ etiqueta }) => etiqueta)).toEqual(['M', 'M', 'J', 'V', 'S', 'D', 'L']);
  expect(antes.racha.dias7.map(({ activo }) => activo)).toEqual([...miembro.racha.ultimosDias, false]);
  expect(antes.racha.dias7.map(({ hoy }) => hoy)).toEqual([false, false, false, false, false, false, true]);

  const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
  const paso = mision.pasos.find(({ id }) => !inicial.pasosHechos.includes(id))!;
  expect(await marcarPaso(paso.id, true, mision)).toMatchObject({ aplicado: true });
  const actualizado = estadoDemo();
  const despues = marcador(actualizado);
  expect(despues).toMatchObject({
    racha: { dias: dias + 1, mejor: miembro.racha.mejor, hoySuma: true },
    textoRacha: dias === 0 ? 'Hoy ya sumaste. Tu racha empezó hoy.' : `Hoy ya sumaste. Llevas ${dias + 1} días seguidos.`,
  });
  expect(despues.racha.dias7).toEqual([...antes.racha.dias7.slice(0, -1), { etiqueta: 'L', activo: true, hoy: true }]);

  for (const estado of [inicial, actualizado]) {
    const progreso = progresoMarco(estado);
    expect(marcador(estado)).toMatchObject({
      nivel: progreso.miembro.nivel, faltan: progreso.faltan, porcentaje: progreso.porcentaje,
      textoNivel: progreso.nivel, textoMeta: progreso.meta,
    });
  }
});

it('cuenta misiones, golpes y primeros pasos, y conserva la racha ante otros cambios', () => {
  const estado = estadoInicial(yo.id);
  const mision = plan.misiones.find(({ id }) => !estado.misionesHechas.includes(id))!;
  const conMision = { ...estado, misionesHechas: [...estado.misionesHechas, mision.id] };
  const conGolpe = { ...estado, golpesDados: [...estado.golpesDados, { golpeId: 'g-2-3', evidencia: 'Cita acordada.' }] };
  const conPrimerPaso = { ...estado, primerosPasos: ['pp-buscar'] };
  expect(marcador(conMision).racha.hoySuma).toBe(true);
  expect(marcador(conGolpe).racha.hoySuma).toBe(true);
  expect(marcador(conPrimerPaso).racha.hoySuma).toBe(true);
  expect(marcador({
    ...estado, guardados: [IDS.fuenteHallazgo], wrappedCerrado: true, pasosHechos: estado.pasosHechos.slice(1),
  }).racha.hoySuma).toBe(false);
});

it('muestra el siguiente nivel al alcanzar la meta', () => {
  const estado = { ...estadoInicial(otraIdentidad.id), misionesHechas: plan.misiones.map(({ id }) => id) };
  expect(marcador(estado)).toMatchObject({
    alcanzado: true, faltan: 0, porcentaje: 100, textoNivel: 'Nivel 4', textoMeta: 'Alcanzaste el nivel 4',
  });
});

it('Cuenta nueva empieza sin historial y conserva sus propios primeros pasos', async () => {
  const escenario = { escenario: 'normal' };
  vi.stubGlobal('document', { documentElement: { dataset: escenario } });
  const anterior = estadoDemo();
  const claveDeHilos = claveSesion(yo.id, 'hilos');
  await marcarPrimerPaso('pp-guardar');

  escenario.escenario = 'primera-vez';
  const nueva = estadoDemo();
  expect(nueva).toMatchObject({
    misionesHechas: [], pasosHechos: [], golpesDados: [], primerosPasos: [], xpGanada: 0,
  });
  expect(claveSesion(yo.id, 'hilos')).not.toBe(claveDeHilos);
  expect(progresoMarco(nueva)).toMatchObject({ nivel: 'Nivel 1', puntosActuales: 0, puesto30d: 'Aún sin puesto' });
  expect(marcador(nueva).racha).toMatchObject({ dias: 0, mejor: 0, hoySuma: false });
  await marcarPrimerPaso('pp-buscar');
  expect(estadoDemo().primerosPasos).toEqual(['pp-buscar']);
  expect(marcador(estadoDemo()).racha.dias).toBe(1);

  escenario.escenario = 'normal';
  expect(estadoDemo()).toEqual({ ...anterior, primerosPasos: ['pp-guardar'] });
  expect(claveSesion(yo.id, 'hilos')).toBe(claveDeHilos);
});

it('formatea el resumen para el servidor y el navegador con la unidad de la racha', () => {
  const m = marcador(estadoInicial(yo.id));
  expect(resumenMarcador(m)).toBe(`Racha de 6 días seguidos. ${m.textoNivel}. ${m.textoMeta}.`);
  expect(resumenMarcador({ ...m, racha: { ...m.racha, dias: 1, unidad: 'día seguido' } }))
    .toBe(`Racha de 1 día seguido. ${m.textoNivel}. ${m.textoMeta}.`);
});

it('sincroniza todas las copias del marcador al cambiar de identidad y sumar actividad', async () => {
  const selectores = [
    'nombre', 'nivel', 'meta', 'barra', 'progreso', 'racha-dias', 'racha-texto',
    'racha-unidad', 'racha-mejor', 'anillo', 'resumen',
  ].map((campo) => `[data-marcador="${campo}"]`).concat('[data-marcador-raiz]');
  const elementos = new Map(selectores.map((selector) => [
    selector,
    Array.from({ length: 2 }, () => ({
      textContent: '',
      dataset: {},
      style: { width: '', setProperty: vi.fn() },
      setAttribute: vi.fn(),
    })),
  ]));
  const grupos = Array.from({ length: 2 }, () => ({ setAttribute: vi.fn() })).map((grupo) => Array.from({ length: 7 }, () => ({
    dataset: {},
    closest: (selector: string) => selector === '[data-marcador-dias]' ? grupo : null,
  })));
  montarMarcador({
    querySelectorAll: (selector: string) => selector === '[data-marcador-dia]'
      ? grupos.flat() : elementos.get(selector) ?? [],
  } as unknown as ParentNode);

  const verificar = () => {
    const m = marcador(estadoDemo());
    const textos = {
      nombre: m.nombreCorto,
      nivel: m.textoNivel,
      meta: m.textoMeta,
      'racha-dias': String(m.racha.dias),
      'racha-texto': m.textoRacha,
      'racha-unidad': m.racha.unidad,
      'racha-mejor': `Mejor racha: ${m.racha.mejor} días`,
    };
    const copias = (campo: string) => elementos.get(`[data-marcador="${campo}"]`)!;
    for (const [campo, texto] of Object.entries(textos)) {
      expect(copias(campo).map(({ textContent }) => textContent)).toEqual([texto, texto]);
    }
    const avance = String(Math.round(m.porcentaje));
    for (const elemento of copias('barra')) expect(elemento.style.width).toBe(`${m.porcentaje}%`);
    for (const elemento of copias('progreso')) expect(elemento.setAttribute).toHaveBeenLastCalledWith('aria-valuenow', avance);
    for (const elemento of copias('anillo')) expect(elemento.style.setProperty).toHaveBeenLastCalledWith('--avance', avance);
    for (const elemento of copias('resumen')) {
      expect(elemento.setAttribute.mock.calls.slice(-2)).toEqual([
        ['aria-label', resumenMarcador(m)],
        ['title', resumenMarcador(m)],
      ]);
    }
    for (const elemento of elementos.get('[data-marcador-raiz]')!) {
      expect(elemento.dataset).toEqual({ hoySuma: String(m.racha.hoySuma) });
    }
    for (const dias of grupos) {
      expect(dias.map(({ dataset }) => dataset)).toEqual(
        m.racha.dias7.map(({ activo }) => ({ activo: String(activo) })),
      );
    }
  };

  verificar();
  entrarDemo(otraIdentidad.id);
  verificar();
  const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
  expect(await marcarPaso(mision.pasos[0]!.id, true, mision)).toMatchObject({ aplicado: true });
  verificar();
});

it('permite montar el marcador con sólo el saludo presente', () => {
  const nombre = { textContent: '' };
  montarMarcador({
    querySelectorAll: (selector: string) => selector === '[data-marcador="nombre"]' ? [nombre] : [],
  } as unknown as ParentNode);
  expect(nombre.textContent).toBe('Camila');
  entrarDemo(otraIdentidad.id);
  expect(nombre.textContent).toBe('Tomás');
});
