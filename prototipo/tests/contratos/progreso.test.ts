import { afterEach, expect, it, vi } from 'vitest';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import { siguienteAccion, totales } from '../../src/domain/progreso';
import { claveDemo, darGolpe, entrarDemo, estadoDemo, estadoInicial, marcarPaso } from '../../src/interactions/estado-demo';
import { progresoMarco } from '../../src/interactions/progreso-marco';

const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
const propuesta = plan.misiones.find(({ id }) => id === 'mi-3-1')!;
const reunion = { problema: 'El equipo revisa las solicitudes a mano.', acuerdo: 'Acordamos medir el tiempo de respuesta.' };

afterEach(() => vi.unstubAllGlobals());

it('pasa del último paso a la propuesta después de vencer y cuenta los 120 XP una vez por identidad', async () => {
  const almacen = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => almacen.get(clave) ?? null,
    setItem: (clave: string, valor: string) => almacen.set(clave, valor),
  });
  vi.stubGlobal('window', new EventTarget());
  expect(totales(plan, estadoDemo())).toEqual({ misionesHechas: 5, xpMisiones: 180, xpJefe: 0, xpTotal: 180 });
  expect(progresoMarco(estadoDemo())).toMatchObject({ meta: 'Faltan 630 pts para el nivel 7' });
  const accion = siguienteAccion(plan, estadoDemo());
  expect(accion).toMatchObject({ tipo: 'paso', mision, minutosPaso: 3, indice: 4, total: 4 });
  if (accion.tipo !== 'paso') throw new Error('Falta el paso en curso.');
  expect(await marcarPaso(accion.paso.id, true, mision)).toMatchObject({ completada: true });
  expect(totales(plan, estadoDemo())).toEqual({ misionesHechas: 6, xpMisiones: 230, xpJefe: 0, xpTotal: 230 });
  expect(progresoMarco(estadoDemo()).meta).toBe('Faltan 580 pts para el nivel 7');
  expect(progresoMarco(estadoDemo()).porcentaje).toBeCloseTo(4920 / 5500 * 100);
  expect(siguienteAccion(plan, estadoDemo())).toMatchObject({ tipo: 'paso', mision: { id: 'mi-2-3' } });

  const jefeConOtroTitulo = { ...jefe, recompensas: jefe.recompensas.map((r) =>
    r.tipo === 'xp' ? { ...r, titulo: 'Experiencia por la reunión' } : r) };
  const planConOtroTitulo = { ...plan, jefes: [jefeConOtroTitulo] };
  expect(await darGolpe(jefeConOtroTitulo, 'g-2-4', reunion)).toBe(false);
  expect(await darGolpe(jefeConOtroTitulo, 'g-2-3', 'Cita acordada para el lunes.')).toBe(true);
  expect(await darGolpe(jefeConOtroTitulo, 'g-2-4', reunion)).toBe(true);
  expect(await darGolpe(jefeConOtroTitulo, 'g-2-4', reunion)).toBe(false);
  expect(estadoDemo()).toMatchObject({ notasReunion: reunion, xpGanada: 170 });
  expect(siguienteAccion(planConOtroTitulo, estadoDemo())).toEqual({ tipo: 'recompensa', mision: propuesta });
  expect(totales(planConOtroTitulo, estadoDemo())).toEqual({ misionesHechas: 6, xpMisiones: 230, xpJefe: 120, xpTotal: 350 });
  expect(progresoMarco(estadoDemo())).toMatchObject({ meta: 'Faltan 460 pts para el nivel 7' });
  await marcarPaso(propuesta.pasos[0]!.id, true, propuesta);
  expect(progresoMarco(estadoDemo()).meta).toBe('Faltan 460 pts para el nivel 7');
  expect(siguienteAccion(plan, estadoDemo())).toMatchObject({ tipo: 'paso', mision: propuesta, indice: 2 });
  entrarDemo(IDS.otraIdentidad);
  expect(estadoDemo().notasReunion).toBeUndefined();
  expect(progresoMarco(estadoDemo())).toMatchObject({ nivel: 'Nivel 3, Aprendiz', meta: 'Faltan 140 pts para el nivel 4' });
  expect(totales(plan, estadoDemo())).toEqual({ misionesHechas: 0, xpMisiones: 0, xpJefe: 0, xpTotal: 0 });
});

it('ofrece primero el tercer golpe, luego el final y nunca vuelve a enviar al jefe vencido', () => {
  const estado = estadoInicial(IDS.yo);
  estado.misionesHechas.push(...plan.misiones.filter(({ semana }) => semana === 2).map(({ id }) => id));
  expect(siguienteAccion(plan, estado)).toMatchObject({ tipo: 'jefe', golpe: { id: 'g-2-3' } });
  estado.golpesDados.push({ golpeId: 'g-2-3', evidencia: 'Cita acordada.' });
  expect(siguienteAccion(plan, estado)).toMatchObject({ tipo: 'jefe', golpe: { id: 'g-2-4' } });
  estado.golpesDados.push({ golpeId: 'g-2-4', evidencia: 'Reunión hecha.' });
  estado.misionesHechas.push(propuesta.id);
  expect(siguienteAccion(plan, estado)).toEqual({ tipo: 'nada' });
});

it('conserva la victoria de una partida guardada con el tercer golpe ya hecho en el catálogo anterior', () => {
  const estado = estadoInicial(IDS.yo);
  estado.golpesDados.push({ golpeId: 'g-2-4', evidencia: 'Evidencia final anterior.' });
  expect(totales(plan, estado).xpJefe).toBe(0);
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => clave === claveDemo(IDS.yo) ? JSON.stringify(estado) : null,
  });
  const recuperado = estadoDemo(IDS.yo);
  expect(siguienteAccion(plan, recuperado)).toEqual({ tipo: 'recompensa', mision: propuesta });
  expect(totales(plan, recuperado).xpJefe).toBe(120);
});
