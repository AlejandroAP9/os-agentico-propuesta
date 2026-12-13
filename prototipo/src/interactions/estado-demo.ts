/** Estado compartido por las islas. Véase docs/islas.md. */
import type { EstadoDemo, Id, Jefe, NotasReunion } from '../domain/contratos';
import { estadoInicial, completarGolpesDeDemo } from '../data/progreso-demo';
import { almacenSeguro } from '../domain/almacenamiento.js';
import { identificador, listaDe, numeroNoNegativo, objeto } from '../domain/validacion';
import { IDS } from '../domain/manifiesto';
import { CLAVE_ESCENARIO } from '../domain/escenario';
import { proyectarJefe, xpDeJefe } from '../domain/progreso';

const local = almacenSeguro('localStorage');
const sesion = almacenSeguro('sessionStorage');
const identidad = 'osa:identidad';
const salida = 'sin-sesion';
const cambio = 'osa:estado-demo';
export const claveDemo = (id: Id) => `osa:demo:${id}`;
export const claveSesion = (id: Id, dato: string) => `osa:${id}:${dato}`;

export function identidadActual(): Id {
  const actual = local.getItem(identidad);
  if (actual === `${salida}:${IDS.yo}` || actual === `${salida}:${IDS.otraIdentidad}`) return salida;
  return actual === IDS.otraIdentidad ? actual : IDS.yo;
}

export { estadoInicial };

const esGolpeDado = (v: unknown): v is EstadoDemo['golpesDados'][number] =>
  objeto(v) && identificador(v['golpeId']) && typeof v['evidencia'] === 'string';
const esNota = (v: unknown): v is NotasReunion =>
  objeto(v) && typeof v['problema'] === 'string' && typeof v['acuerdo'] === 'string';

export function estadoDemo(id = identidadActual()): EstadoDemo {
  const inicial = estadoInicial(id);
  const guardado = local.leerJson(claveDemo(id), objeto);
  if (guardado?.['miembroId'] !== id) return inicial;
  const { guardados, misionesHechas, pasosHechos, golpesDados, xpGanada, wrappedCerrado, primerosPasos, notasReunion } = guardado;
  return completarGolpesDeDemo({
    ...inicial,
    guardados: listaDe(guardados, identificador) ? guardados : inicial.guardados,
    misionesHechas: listaDe(misionesHechas, identificador) ? misionesHechas : inicial.misionesHechas,
    pasosHechos: listaDe(pasosHechos, identificador) ? pasosHechos : inicial.pasosHechos,
    golpesDados: listaDe(golpesDados, esGolpeDado) ? golpesDados : inicial.golpesDados,
    xpGanada: numeroNoNegativo(xpGanada) ? xpGanada : inicial.xpGanada,
    wrappedCerrado: typeof wrappedCerrado === 'boolean' ? wrappedCerrado : inicial.wrappedCerrado,
    primerosPasos: listaDe(primerosPasos, identificador) ? primerosPasos : inicial.primerosPasos,
    ...(esNota(notasReunion) && { notasReunion }),
  }, inicial.golpesDados);
}

function notificar() {
  window.dispatchEvent(new Event(cambio));
}

function cambiar(actualizar: (estado: EstadoDemo) => EstadoDemo, id = identidadActual()) {
  if (id === salida || id !== identidadActual()) return false;
  const anterior = estadoDemo(id);
  const nuevo = actualizar(anterior);
  if (nuevo === anterior) return false;
  local.setItem(claveDemo(id), JSON.stringify(nuevo));
  notificar();
  return true;
}

export function suscribirEstado(fn: (estado: EstadoDemo) => void) {
  const actualizar = () => fn(estadoDemo());
  const sincronizar = (evento: StorageEvent) => {
    if (evento.key === null || evento.key === identidad || evento.key === claveDemo(identidadActual())) actualizar();
  };
  window.addEventListener(cambio, actualizar);
  window.addEventListener('storage', sincronizar);
  window.addEventListener('pageshow', actualizar);
  actualizar();
  return () => {
    window.removeEventListener(cambio, actualizar);
    window.removeEventListener('storage', sincronizar);
    window.removeEventListener('pageshow', actualizar);
  };
}

function marcar(lista: Id[], id: Id, activo: boolean) {
  if (activo === lista.includes(id)) return lista;
  return activo ? [...lista, id] : lista.filter((valor) => valor !== id);
}

export function marcarPaso(id: Id, hecho: boolean) {
  return cambiar((e) => ({ ...e, pasosHechos: marcar(e.pasosHechos, id, hecho) }));
}

export function marcarPrimerPaso(id: 'pp-buscar' | 'pp-guardar' | 'pp-roadmap', miembroId = identidadActual()) {
  return cambiar((e) => e.primerosPasos.includes(id) ? e : {
    ...e, primerosPasos: [...e.primerosPasos, id],
  }, miembroId);
}

export function marcarGuardado(id: Id, activo: boolean, miembroId = identidadActual()) {
  return cambiar((e) => ({ ...e, guardados: marcar(e.guardados, id, activo) }), miembroId);
}

export function cerrarWrapped() {
  return cambiar((e) => ({ ...e, wrappedCerrado: true }));
}

export function marcarMision(id: Id, xp: number) {
  return cambiar((e) => e.misionesHechas.includes(id) ? e : {
    ...e, misionesHechas: [...e.misionesHechas, id], xpGanada: e.xpGanada + xp,
  });
}

export function progresoJefe(jefe: Jefe, estado = estadoDemo()) {
  return proyectarJefe(jefe, estado);
}

export type EvidenciaGolpe = string | NotasReunion;

const MAX_EVIDENCIA = 280;
export const MIN_NOTA = 3;
export const MIN_RESPUESTA = 10;

export function evidenciaValida(texto: string, minimo: number): boolean {
  const longitud = texto.trim().length;
  return longitud >= minimo && longitud <= MAX_EVIDENCIA;
}

export function aplicarGolpe(estado: EstadoDemo, jefe: Jefe, id: Id, evidencia: EvidenciaGolpe): EstadoDemo {
  const progreso = progresoJefe(jefe, estado);
  const golpe = progreso.golpes.find((g) => g.id === id);
  if (!golpe || golpe.estado === 'dado' || progreso.estado === 'bloqueado') return estado;

  let nota: string;
  let notasReunion: NotasReunion | undefined;
  if (golpe.final) {
    if (progreso.golpes.some((g) => !g.final && g.estado !== 'dado') || typeof evidencia === 'string') return estado;
    const { problema, acuerdo } = evidencia;
    if (!evidenciaValida(problema, MIN_RESPUESTA) || !evidenciaValida(acuerdo, MIN_RESPUESTA)) return estado;
    nota = `Problema: ${problema.trim()}\nAcuerdo: ${acuerdo.trim()}`;
    if (jefe.id === IDS.jefe) notasReunion = { problema: problema.trim(), acuerdo: acuerdo.trim() };
  } else {
    if (typeof evidencia !== 'string' || !evidenciaValida(evidencia, MIN_NOTA)) return estado;
    nota = evidencia.trim();
  }

  const nuevo = {
    ...estado, golpesDados: [...estado.golpesDados, { golpeId: id, evidencia: nota }],
    ...(notasReunion && { notasReunion }),
  };
  return { ...nuevo, xpGanada: estado.xpGanada + xpDeJefe(jefe, progresoJefe(jefe, nuevo)) };
}

export function darGolpe(jefe: Jefe, id: Id, evidencia: EvidenciaGolpe): boolean {
  return cambiar((estado) => aplicarGolpe(estado, jefe, id, evidencia));
}

const clavesDeIdentidad = (id: Id) => (clave: string) =>
  clave === claveDemo(id) || clave.startsWith(claveSesion(id, ''));

function limpiarPestaña(id: Id) {
  sesion.limpiar(clavesDeIdentidad(id));
  sesion.removeItem(CLAVE_ESCENARIO);
}

export function vigilarSalida(alSalir: () => void) {
  const comprobar = () => {
    const actual = local.getItem(identidad);
    if (!actual || identidadActual() !== salida) return;
    limpiarPestaña(actual.slice(salida.length + 1));
    alSalir();
  };
  window.addEventListener('storage', comprobar);
  window.addEventListener('pageshow', comprobar);
  return comprobar;
}

export function cerrarSesion() {
  const id = identidadActual();
  if (id === salida) return;
  local.limpiar(clavesDeIdentidad(id));
  limpiarPestaña(id);
  local.setItem(identidad, `${salida}:${id}`);
  notificar();
}

export function entrarDemo(identidadId: Id): boolean {
  if (identidadId !== IDS.yo && identidadId !== IDS.otraIdentidad) return false;
  local.setItem(identidad, identidadId);
  notificar();
  return true;
}

export function activarIdentidad(id: Id) {
  entrarDemo(id);
}
