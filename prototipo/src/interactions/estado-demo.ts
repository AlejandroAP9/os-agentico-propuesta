/** Estado compartido por las islas. Véase docs/islas.md. */
import type { EstadoDemo, Id, Jefe, Mision, NotasReunion } from '../domain/contratos';
import { estadoInicial as estadoDelCatalogo, completarGolpesDeDemo } from '../data/progreso-demo';
import { almacenSeguro } from '../domain/almacenamiento.js';
import { identificador, listaDe, numeroNoNegativo, objeto } from '../domain/validacion';
import { IDS } from '../domain/manifiesto';
import { CLAVE_ESCENARIO, demoReiniciando } from '../domain/escenario';
import { proyectarJefe, xpDeJefe } from '../domain/progreso';

const local = almacenSeguro('localStorage');
const sesion = almacenSeguro('sessionStorage');
const identidad = 'osa:identidad';
const salida = 'sin-sesion';
const cambio = 'osa:estado-demo';
export const claveDemo = (id: Id) => `osa:demo:${id}`;
export const cuentaNueva = () => globalThis.document?.documentElement?.dataset['escenario'] === 'primera-vez';
const clavePartida = (id: Id) => cuentaNueva() ? `${claveDemo(id)}:primera-vez` : claveDemo(id);
export const claveSesion = (id: Id, dato: string) => `osa:${id}:${cuentaNueva() ? 'primera-vez:' : ''}${dato}`;

export function identidadActual(): Id {
  const actual = local.getItem(identidad);
  if (actual === `${salida}:${IDS.yo}` || actual === `${salida}:${IDS.otraIdentidad}`) return salida;
  return actual === IDS.otraIdentidad ? actual : IDS.yo;
}

export function estadoInicial(id: Id): EstadoDemo {
  const inicial = estadoDelCatalogo(id);
  return cuentaNueva() ? { ...inicial, misionesHechas: [], pasosHechos: [], golpesDados: [] } : inicial;
}

const esGolpeDado = (v: unknown): v is EstadoDemo['golpesDados'][number] =>
  objeto(v) && identificador(v['golpeId']) && typeof v['evidencia'] === 'string';
const esNota = (v: unknown): v is NotasReunion =>
  objeto(v) && typeof v['problema'] === 'string' && typeof v['acuerdo'] === 'string';

export function estadoDemo(id = identidadActual()): EstadoDemo {
  const inicial = estadoInicial(id);
  const guardado = local.leerJson(clavePartida(id), objeto);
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

async function conBloqueo<T>(id: Id, operar: () => T): Promise<T> {
  const bloqueos = globalThis.navigator?.locks;
  if (!bloqueos) return operar();
  let dentro = false;
  try {
    return await bloqueos.request(claveDemo(id), () => {
      dentro = true;
      return operar();
    });
  } catch (error) {
    if (dentro) throw error;
    return operar();
  }
}

function cambiar(actualizar: (estado: EstadoDemo) => EstadoDemo, id = identidadActual()) {
  return conBloqueo(id, () => {
    if (id === salida || id !== identidadActual() || demoReiniciando()) return false;
    const clave = clavePartida(id);
    const version = local.getItem(clave);
    const anterior = estadoDemo(id);
    let nuevo = actualizar(anterior);
    // Sin Web Locks, reaplicamos el cambio sobre la última versión visible.
    // localStorage no ofrece compare-and-swap: aún puede haber una carrera antes de setItem.
    if (local.getItem(clave) !== version) {
      const reciente = estadoDemo(id);
      nuevo = actualizar(reciente);
      if (nuevo === reciente) return false;
    } else if (nuevo === anterior) return false;
    if (id !== identidadActual()) return false;
    local.setItem(clave, JSON.stringify(nuevo));
    notificar();
    return true;
  });
}

export function suscribirEstado(fn: (estado: EstadoDemo) => void) {
  const actualizar = () => fn(estadoDemo());
  const sincronizar = (evento: StorageEvent) => {
    if (evento.key === null || evento.key === identidad || evento.key === clavePartida(identidadActual())) actualizar();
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

export async function marcarPaso(id: Id, hecho: boolean, mision: Pick<Mision, 'id' | 'xp'> & { pasos: readonly { id: Id }[] }) {
  let completada = false;
  const aplicado = await cambiar((e) => {
    completada = false;
    if (e.misionesHechas.includes(mision.id)) return e;
    const pasosHechos = marcar(e.pasosHechos, id, hecho);
    completada = hecho && mision.pasos.every((paso) => pasosHechos.includes(paso.id));
    if (completada) return {
      ...e, pasosHechos, misionesHechas: [...e.misionesHechas, mision.id], xpGanada: e.xpGanada + mision.xp,
    };
    return pasosHechos === e.pasosHechos ? e : { ...e, pasosHechos };
  });
  return { aplicado, completada: aplicado && completada };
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

export function darGolpe(jefe: Jefe, id: Id, evidencia: EvidenciaGolpe) {
  return cambiar((estado) => aplicarGolpe(estado, jefe, id, evidencia));
}

const clavesDeIdentidad = (id: Id) => (clave: string) =>
  clave === claveDemo(id) || clave === `${claveDemo(id)}:primera-vez` || clave.startsWith(`osa:${id}:`);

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
  return conBloqueo(id, () => {
    if (id === salida || id !== identidadActual()) return;
    local.limpiar(clavesDeIdentidad(id));
    limpiarPestaña(id);
    local.setItem(identidad, `${salida}:${id}`);
    notificar();
  });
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
