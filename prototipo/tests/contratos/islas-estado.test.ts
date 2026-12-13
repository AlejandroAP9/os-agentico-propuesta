import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EstadoGuardado, Resultado } from '../../src/domain/contratos';
import { cambiosDeGuardados } from '../../src/interactions/guardados';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import {
  activarIdentidad, aplicarGolpe, cerrarSesion, cerrarWrapped, claveDemo, claveSesion, estadoDemo, estadoInicial,
  entrarDemo, identidadActual, marcarGuardado, marcarMision, marcarPaso, marcarPrimerPaso, progresoJefe, suscribirEstado, vigilarSalida,
} from '../../src/interactions/estado-demo';
import { conEvento, estaAlFinal } from '../../src/interactions/conversacion';
import { lecturas } from '../../src/interactions/regiones';
import { numeroPagina } from '../../src/interactions/radar';
import { periodoValido } from '../../src/interactions/ranking';
import { adaptadorHttp } from '../../src/interactions/adaptador-http';
import { montarGuardar } from '../../src/interactions/guardar';
import { montarOrigenGuardados } from '../../src/interactions/fuente';

function almacenamiento() {
  const valores = new Map<string, string>();
  return {
    get length() { return valores.size; },
    key: (i: number) => Array.from(valores.keys())[i] ?? null,
    getItem: (k: string) => valores.get(k) ?? null,
    setItem: (k: string, v: string) => valores.set(k, v),
    removeItem: (k: string) => valores.delete(k),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', almacenamiento());
  vi.stubGlobal('sessionStorage', almacenamiento());
  vi.stubGlobal('window', new EventTarget());
});
afterEach(() => vi.unstubAllGlobals());

describe('progreso compartido', () => {
  it('inicia Camila con el Roadmap que ve Hoy y avisa a las islas al guardar, incluso desde otra pestaña', () => {
    const mision = plan.misiones.find((m) => m.id === IDS.misionEnCurso)!;
    const incompleto = mision.pasos.find((p) => !p.hecho)!;
    const recibir = vi.fn();
    const salir = suscribirEstado(recibir);
    expect(estadoDemo().pasosHechos).toEqual(expect.arrayContaining(mision.pasos.filter((p) => p.hecho).map((p) => p.id)));
    marcarPaso(incompleto.id, true);
    expect(recibir).toHaveBeenLastCalledWith(expect.objectContaining({
      pasosHechos: expect.arrayContaining([incompleto.id]),
    }));
    marcarMision(mision.id, mision.xp);
    marcarMision(mision.id, mision.xp);
    expect(estadoDemo().xpGanada).toBe(mision.xp);
    localStorage.setItem(claveDemo(IDS.yo), JSON.stringify({ ...estadoDemo(), guardados: ['v-101'] }));
    const evento = Object.assign(new Event('storage'), { key: claveDemo(IDS.yo) });
    window.dispatchEvent(evento);
    expect(recibir).toHaveBeenLastCalledWith(expect.objectContaining({ guardados: ['v-101'] }));
    salir();
    recibir.mockClear();
    cerrarWrapped();
    expect(recibir).not.toHaveBeenCalled();
    expect(estadoDemo().wrappedCerrado).toBe(true);
  });

  it('persiste los primeros pasos por identidad y sólo los registra una vez', () => {
    const pasos = ['pp-buscar', 'pp-guardar', 'pp-roadmap'] as const;
    for (const paso of pasos) {
      expect(marcarPrimerPaso(paso)).toBe(true);
      expect(marcarPrimerPaso(paso)).toBe(false);
    }
    expect(estadoDemo().primerosPasos).toEqual(pasos);
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().primerosPasos).toEqual([]);
    expect(marcarPrimerPaso('pp-buscar', IDS.yo)).toBe(false);
  });

  it('acepta los tres golpes en cualquier orden, habilita el final y otorga XP una vez', () => {
    const jefe = plan.jefes.find((j) => j.id === IDS.jefe)!;
    const previo = jefe.golpes.filter((g) => !g.final);
    const final = jefe.golpes.find((g) => g.final)!;
    const notas = { problema: 'Revisan las solicitudes a mano.', acuerdo: 'Acordamos revisar el volumen de solicitudes.' };
    let progreso = estadoInicial(IDS.otraIdentidad);
    expect(progresoJefe(jefe, progreso)).toMatchObject({ estado: 'disponible', vida: jefe.vidaMax, recompensas: [] });
    expect(aplicarGolpe(progreso, jefe, final.id, notas)).toBe(progreso);
    expect(aplicarGolpe(progreso, jefe, previo[0]!.id, ' a ')).toBe(progreso);

    for (const golpe of [...previo].reverse()) {
      progreso = aplicarGolpe(progreso, jefe, golpe.id, 'Evidencia de práctica.');
      expect(progresoJefe(jefe, progreso).estado).toBe('herido');
      expect(progresoJefe(jefe, progreso).recompensas).toEqual([]);
    }
    expect(aplicarGolpe(progreso, jefe, final.id, notas.acuerdo)).toBe(progreso);
    expect(aplicarGolpe(progreso, jefe, final.id, { ...notas, problema: '123456789' })).toBe(progreso);
    expect(aplicarGolpe(progreso, jefe, final.id, { ...notas, acuerdo: 'a'.repeat(281) })).toBe(progreso);
    const vencido = aplicarGolpe(progreso, jefe, final.id, notas);
    expect(progresoJefe(jefe, vencido)).toMatchObject({ vida: 0, estado: 'vencido', recompensas: jefe.recompensas });
    expect(vencido.xpGanada).toBe(120);
    expect(vencido.notasReunion).toEqual(notas);
    expect(aplicarGolpe(vencido, jefe, final.id, notas)).toBe(vencido);
  });

  it('borra toda la cuenta activa y conserva los datos propios de la otra identidad', () => {
    marcarGuardado('v-101', true);
    sessionStorage.setItem(claveSesion(IDS.yo, 'conversacion:c1'), 'turno');
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().guardados).toEqual([]);
    expect(marcarGuardado('v-101', true, IDS.yo)).toBe(false);
    marcarGuardado('cl-105', true);
    activarIdentidad(IDS.yo);
    cerrarSesion();
    expect(identidadActual()).toBe('sin-sesion');
    expect(localStorage.getItem(claveDemo(IDS.yo))).toBeNull();
    expect(sessionStorage.getItem(claveSesion(IDS.yo, 'conversacion:c1'))).toBeNull();
    const alSalir = vi.fn();
    const comprobar = vigilarSalida(alSalir);
    comprobar();
    expect(alSalir).toHaveBeenCalledTimes(1);
    expect(entrarDemo('desconocido')).toBe(false);
    expect(identidadActual()).toBe('sin-sesion');
    expect(entrarDemo(IDS.otraIdentidad)).toBe(true);
    comprobar();
    expect(alSalir).toHaveBeenCalledTimes(1);
    expect(estadoDemo().guardados).toEqual(['cl-105']);
  });
});

it('confirma la fuente citada por BenjaBot y conserva el enlace a su hilo en Mis cosas', async () => {
  const id = IDS.fuenteHallazgo;
  const ruta = `/demo/contenido/${id}/?desde=nueva&hilo=h-0123456789ab`;
  vi.stubGlobal('location', new URL(ruta, 'https://demo.test'));
  vi.stubGlobal('document', { documentElement: { dataset: {} } });
  const respuesta = Promise.withResolvers<Response>();
  const enviar = vi.fn(() => respuesta.promise);
  vi.stubGlobal('fetch', enviar);

  const atributos = new Map([['aria-pressed', 'false']]);
  const boton = Object.assign(new EventTarget(), {
    dataset: { fuente: id },
    getAttribute: (nombre: string) => atributos.get(nombre),
    setAttribute: (nombre: string, valor: string) => atributos.set(nombre, valor),
    removeAttribute: (nombre: string) => atributos.delete(nombre),
  });
  const aviso = { textContent: '' };
  const raiz = Object.assign(new EventTarget(), {
    dataset: {},
    querySelector: (selector: string) => selector === '[data-action="guardar"]' ? boton : aviso,
  });
  const enlace = { href: '' };
  const fila = { dataset: { guardado: id }, querySelector: () => enlace };
  const lista = { dataset: {}, querySelectorAll: () => [fila] };

  montarOrigenGuardados(lista as unknown as HTMLElement);
  montarGuardar(raiz as unknown as HTMLElement, adaptadorHttp);
  const guardado = vi.fn();
  raiz.addEventListener('osa:guardado', guardado);
  boton.dispatchEvent(new Event('click'));
  expect(enviar).toHaveBeenCalledWith(`/api/yo/guardados/${id}/?escenario=normal`, expect.objectContaining({
    method: 'PUT', body: '{"activo":true}',
  }));
  expect(boton.getAttribute('aria-pressed')).toBe('false');
  expect(boton.getAttribute('aria-busy')).toBe('true');

  window.dispatchEvent(new Event('pageshow'));
  const dato = { fuenteId: id, activo: true };
  respuesta.resolve(Response.json({ ok: true, dato }));
  await vi.waitFor(() => expect(guardado).toHaveBeenCalledWith(expect.objectContaining({ detail: dato })));
  expect(estadoDemo()).toMatchObject({ miembroId: IDS.yo, guardados: [id], primerosPasos: ['pp-guardar'] });
  expect(boton.getAttribute('aria-pressed')).toBe('true');
  expect(boton.getAttribute('aria-busy')).toBeUndefined();
  expect(aviso.textContent).toBe('Guardado en Mis cosas.');
  expect(enlace.href).toBe(ruta);
});

describe('lecturas y conversación', () => {
  it('invalida la señal y la respuesta anterior al iniciar otra lectura', () => {
    const r = lecturas();
    const primera = r.iniciar();
    const segunda = r.iniciar();
    expect(primera.aborted).toBe(true);
    expect(segunda.aborted).toBe(false);
    r.cancelar();
    expect(segunda.aborted).toBe(true);
  });

  it('conserva fragmentos en el corte y añade cada fuente una sola vez', () => {
    const inicio = { pregunta: '¿Cómo preparo una reunión?', respuesta: '', fuentes: [], estado: 'en-curso' as const };
    const texto = conEvento(inicio, { tipo: 'texto', seq: 1, fragmento: 'Prepara una pregunta.' });
    const fuente = { tipo: 'fuente', seq: 2, fuente: {
      id: 'ajena-al-catalogo', tipo: 'clase', titulo: 'Una clase nueva', autorNombre: 'Autora remota',
    } } as const;
    const conFuente = conEvento(texto, fuente);
    expect(conEvento(conFuente, fuente)).toBe(conFuente);
    expect(conEvento(conFuente, {
      seq: 3, tipo: 'fallo', textoParcial: '', fallo: { codigo: 'temporal', mensaje: 'Se cortó.', reintentable: true },
    })).toMatchObject({ estado: 'fallo', respuesta: 'Prepara una pregunta.', fuentes: [fuente.fuente] });
    expect(estaAlFinal(1000, 500, 468)).toBe(true);
    expect(estaAlFinal(1000, 500, 300)).toBe(false);
  });

  it('sólo admite páginas enteras positivas y periodos del contrato', () => {
    expect(['20', '1.5', '-1', 'muchas', null].map(numeroPagina)).toEqual([20, 1, 1, 1, 1]);
    expect(['7d', 'historico', 'mes', null].map(periodoValido)).toEqual(['7d', 'historico', '30d', '30d']);
  });
});

it('resuelve quitas independientes sin reemplazar el aviso más reciente', async () => {
  marcarGuardado('a', true);
  marcarGuardado('b', true);
  const a = Promise.withResolvers<Resultado<EstadoGuardado>>();
  const b = Promise.withResolvers<Resultado<EstadoGuardado>>();
  const guardar = vi.fn((id: string) => id === 'a' ? a.promise : b.promise);
  const cambios = cambiosDeGuardados({ guardar });
  const terminar = vi.fn();
  const quitar = (id: string) => cambios.cambiar({ id, activo: false, titulo: id }, vi.fn(), terminar);
  const primera = quitar('a');
  await quitar('a');
  const segunda = quitar('b');
  expect(guardar).toHaveBeenCalledTimes(2);
  b.resolve({ ok: true, dato: { fuenteId: 'b', activo: false } });
  await segunda;
  a.resolve({ ok: true, dato: { fuenteId: 'a', activo: false } });
  await primera;
  expect(terminar.mock.calls.map(([, visible]) => visible)).toEqual([true, false]);
  expect(estadoDemo().guardados).toEqual([]);
});

it('descarta una respuesta de Mis cosas al salir y volver a la misma identidad', async () => {
  marcarGuardado('a', true);
  const peticion = Promise.withResolvers<Resultado<EstadoGuardado>>();
  const cambios = cambiosDeGuardados({ guardar: () => peticion.promise });
  const cancelar = suscribirEstado(({ miembroId }) => cambios.actualizarIdentidad(miembroId));
  const terminar = vi.fn();
  const pendiente = cambios.cambiar({ id: 'a', activo: false, titulo: 'A' }, vi.fn(), terminar);
  activarIdentidad(IDS.otraIdentidad);
  activarIdentidad(IDS.yo);
  peticion.resolve({ ok: true, dato: { fuenteId: 'a', activo: false } });
  await pendiente;
  expect(estadoDemo().guardados).toEqual(['a']);
  expect(terminar).not.toHaveBeenCalled();
  cancelar();
});

it('sigue guardando, cambiando de identidad y cerrando sesión con el almacenamiento bloqueado', () => {
  const bloqueado = () => { throw new Error('Almacenamiento bloqueado'); };
  const fallos = { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado, key: bloqueado, get length() { return bloqueado(); } };
  vi.stubGlobal('sessionStorage', fallos);
  vi.stubGlobal('localStorage', fallos);
  try {
    activarIdentidad(IDS.yo);
    expect(marcarGuardado('fuente-local', true)).toBe(true);
    expect(estadoDemo().guardados).toContain('fuente-local');
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().guardados).not.toContain('fuente-local');
    activarIdentidad(IDS.yo);
    cerrarSesion();
    expect(identidadActual()).toBe('sin-sesion');
    expect(estadoDemo(IDS.yo).guardados).toEqual([]);
  } finally {
    // Vacía las operaciones pendientes de la simulación en el almacenamiento de prueba.
    vi.stubGlobal('localStorage', almacenamiento());
    activarIdentidad(IDS.yo);
    marcarGuardado('fuente-local', false);
  }
});

it('sanea campos inválidos de un estado recuperado sin perder los guardados válidos', () => {
  localStorage.setItem(claveDemo(IDS.yo), JSON.stringify({
    miembroId: IDS.yo, guardados: ['v-101'], xpGanada: -20, wrappedCerrado: 'sí',
    pasosHechos: null, golpesDados: [null], notasReunion: { problema: false },
  }));
  expect(estadoDemo()).toEqual({ ...estadoInicial(IDS.yo), guardados: ['v-101'] });
});
