import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EstadoGuardado, Resultado } from '../../src/domain/contratos';
import { cambiosDeGuardados } from '../../src/interactions/guardados';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import {
  activarIdentidad, aplicarGolpe, cerrarSesion, cerrarWrapped, claveDemo, claveSesion, estadoDemo, estadoInicial,
  entrarDemo, identidadActual, marcarGuardado, marcarPaso, marcarPrimerPaso, progresoJefe, suscribirEstado, vigilarSalida,
} from '../../src/interactions/estado-demo';
import { conEvento, estaAlFinal, montarConversacion } from '../../src/interactions/conversacion';
import { lecturas } from '../../src/interactions/regiones';
import { numeroPagina } from '../../src/interactions/radar';
import { periodoValido } from '../../src/interactions/ranking';
import { adaptadorHttp } from '../../src/interactions/adaptador-http';
import { montarGuardar } from '../../src/interactions/guardar';
import { montarOrigenGuardados } from '../../src/interactions/fuente';
import { montarAjustes } from '../../src/interactions/ajustes';
import { hilosLocales } from '../../src/interactions/hilos';
import { otraIdentidad, yo } from '../../src/data/catalogo';
import ajustes from '../../src/pages/demo/perfil/ajustes/index.astro?raw';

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
  it('inicia Camila con el Roadmap que ve Hoy y avisa a las islas al guardar, incluso desde otra pestaña', async () => {
    const mision = plan.misiones.find((m) => m.id === IDS.misionEnCurso)!;
    const incompleto = mision.pasos.find((p) => !p.hecho)!;
    const recibir = vi.fn();
    const salir = suscribirEstado(recibir);
    expect(estadoDemo().pasosHechos).toEqual(expect.arrayContaining(mision.pasos.filter((p) => p.hecho).map((p) => p.id)));
    await marcarPaso(incompleto.id, true, mision);
    expect(recibir).toHaveBeenLastCalledWith(expect.objectContaining({
      pasosHechos: expect.arrayContaining([incompleto.id]),
    }));
    expect(await marcarPaso(incompleto.id, true, mision)).toEqual({ aplicado: false, completada: false });
    expect(estadoDemo().xpGanada).toBe(mision.xp);
    localStorage.setItem(claveDemo(IDS.yo), JSON.stringify({ ...estadoDemo(), guardados: ['v-101'] }));
    const evento = Object.assign(new Event('storage'), { key: claveDemo(IDS.yo) });
    window.dispatchEvent(evento);
    expect(recibir).toHaveBeenLastCalledWith(expect.objectContaining({ guardados: ['v-101'] }));
    salir();
    recibir.mockClear();
    await cerrarWrapped();
    expect(recibir).not.toHaveBeenCalled();
    expect(estadoDemo().wrappedCerrado).toBe(true);
  });

  it('persiste los primeros pasos por identidad y sólo los registra una vez', async () => {
    const pasos = ['pp-buscar', 'pp-guardar', 'pp-roadmap'] as const;
    for (const paso of pasos) {
      expect(await marcarPrimerPaso(paso)).toBe(true);
      expect(await marcarPrimerPaso(paso)).toBe(false);
    }
    expect(estadoDemo().primerosPasos).toEqual(pasos);
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().primerosPasos).toEqual([]);
    expect(await marcarPrimerPaso('pp-buscar', IDS.yo)).toBe(false);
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

  it('borra toda la cuenta activa y conserva los datos propios de la otra identidad', async () => {
    await marcarGuardado('v-101', true);
    sessionStorage.setItem(claveSesion(IDS.yo, 'conversacion:c1'), 'turno');
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().guardados).toEqual([]);
    expect(await marcarGuardado('v-101', true, IDS.yo)).toBe(false);
    await marcarGuardado('cl-105', true);
    activarIdentidad(IDS.yo);
    await cerrarSesion();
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
  await marcarGuardado('a', true);
  await marcarGuardado('b', true);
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
  await marcarGuardado('a', true);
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

it('sigue guardando, cambiando de identidad y cerrando sesión con el almacenamiento bloqueado', async () => {
  const bloqueado = () => { throw new Error('Almacenamiento bloqueado'); };
  const fallos = { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado, key: bloqueado, get length() { return bloqueado(); } };
  vi.stubGlobal('sessionStorage', fallos);
  vi.stubGlobal('localStorage', fallos);
  try {
    activarIdentidad(IDS.yo);
    expect(await marcarGuardado('fuente-local', true)).toBe(true);
    expect(estadoDemo().guardados).toContain('fuente-local');
    activarIdentidad(IDS.otraIdentidad);
    expect(estadoDemo().guardados).not.toContain('fuente-local');
    activarIdentidad(IDS.yo);
    await cerrarSesion();
    expect(identidadActual()).toBe('sin-sesion');
    expect(estadoDemo(IDS.yo).guardados).toEqual([]);
  } finally {
    // Vacía las operaciones pendientes de la simulación en el almacenamiento de prueba.
    vi.stubGlobal('localStorage', almacenamiento());
    activarIdentidad(IDS.yo);
    await marcarGuardado('fuente-local', false);
  }
});

it('sanea campos inválidos de un estado recuperado sin perder los guardados válidos', () => {
  localStorage.setItem(claveDemo(IDS.yo), JSON.stringify({
    miembroId: IDS.yo, guardados: ['v-101'], xpGanada: -20, wrappedCerrado: 'sí',
    pasosHechos: null, golpesDados: [null], notasReunion: { problema: false },
  }));
  expect(estadoDemo()).toEqual({ ...estadoInicial(IDS.yo), guardados: ['v-101'] });
});

it('excluye las contraseñas del envío nativo de Ajustes sin JavaScript', () => {
  const form = ajustes.match(/id="clave-titulo"[^>]*>[\s\S]*?(<form[^>]*>)([\s\S]*?)<\/form>/);
  expect(form?.[1]).toContain('method="post" action="#"');
  const campos = form?.[2]?.match(/<input[^>]+type="password"[^>]*>/g);
  expect(campos).toHaveLength(2);
  expect(campos?.every((campo) => !/\sname\s*=/.test(campo))).toBe(true);
});

it('proyecta la cuenta activa en Ajustes al montar y al cambiar sin perder el borrador en otros cambios', async () => {
  activarIdentidad(IDS.otraIdentidad);
  const nombre = { value: '' };
  const ofrece = { value: '' };
  const busca = { value: '' };
  const correo = { textContent: '' };
  const aviso = { textContent: '' };
  const form = Object.assign(new EventTarget(), { reset: vi.fn(), querySelector: () => aviso });
  const campos = new Map([['#aj-nombre', nombre], ['#aj-ofrece', ofrece], ['#aj-busca', busca]]);
  const raiz = { querySelector: (q: string) => campos.get(q) ?? correo, querySelectorAll: () => [form] };
  montarAjustes(raiz as unknown as ParentNode);
  expect(nombre.value).toBe(otraIdentidad.nombre);
  expect(ofrece.value).toBe(otraIdentidad.ofrece.join(', '));
  expect(busca.value).toBe(otraIdentidad.busca.join(', '));
  expect(correo.textContent).toBe(otraIdentidad.correo);
  nombre.value = 'Borrador';
  await marcarGuardado('fuente', true);
  expect(nombre.value).toBe('Borrador');

  const submit = new Event('submit', { cancelable: true });
  form.dispatchEvent(submit);
  expect(submit.defaultPrevented).toBe(true);
  expect(aviso.textContent).toContain('demostración');
  localStorage.setItem('osa:identidad', IDS.yo);
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'osa:identidad' }));
  expect(nombre.value).toBe(yo.nombre);
  expect(ofrece.value).toBe(yo.ofrece.join(', '));
  expect(busca.value).toBe(yo.busca.join(', '));
  expect(correo.textContent).toBe(yo.correo);
  expect(aviso.textContent).toBe('');
  expect(form.reset).toHaveBeenCalledTimes(2);
});

it('el chat carga el hilo de la nueva identidad y descarta eventos tardíos de la anterior', async () => {
  const hilo = 'h-0123456789ab';
  const url = new URL(`https://demo.test/demo/buscar/conversacion/nueva/?hilo=${hilo}`);
  vi.stubGlobal('location', url);
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => fn());
  vi.stubGlobal('document', { activeElement: null, documentElement: { dataset: {} } });
  const previo = (pregunta: string) => JSON.stringify({ y: 0, turnos: [
    { pregunta, respuesta: 'Respuesta', fuentes: [], estado: 'fin' },
  ] });
  const claveCamila = claveSesion(IDS.yo, `conversacion:${hilo}`);
  const claveTomas = claveSesion(IDS.otraIdentidad, `conversacion:${hilo}`);
  sessionStorage.setItem(claveCamila, previo('Hilo de Camila'));
  sessionStorage.setItem(claveTomas, previo('Hilo de Tomás'));

  const visibles = new Set<{ pregunta: { textContent: string } }>();
  const turno = () => {
    const pregunta = { textContent: '' };
    const respuesta = { textContent: '' };
    const nodo = {
      pregunta,
      querySelector: (q: string) => q === '[data-region="pregunta"]' ? pregunta :
        q === '[data-region="respuesta"]' ? respuesta : null,
      remove: () => visibles.delete(nodo),
    };
    return nodo;
  };
  const form = new EventTarget();
  const campo = { value: '' };
  const enviar = { disabled: false };
  const caja = Object.assign(new EventTarget(), { scrollTop: 0, scrollHeight: 300, clientHeight: 300, scrollTo: vi.fn() });
  const historial = { append: (nodo: ReturnType<typeof turno>) => visibles.add(nodo) };
  const plantilla = { content: { firstElementChild: { cloneNode: turno } } };
  const elementos = new Map<string, unknown>([
    ['[data-action="enviar"]', form], ['[data-action="pregunta"]', campo], ['[data-action="enviar-pregunta"]', enviar],
    ['[data-region="conversacion"]', historial], ['[data-region="turno"]', plantilla], ['[data-region="desplazamiento"]', caja],
  ]);
  const raiz = { dataset: { conversacion: 'nueva' }, querySelector: (q: string) => elementos.get(q) ?? null };
  const demora = Promise.withResolvers<void>();
  const terminada = vi.fn();
  const responder = vi.fn(async function* (_id: string, _pregunta: string, _signal: AbortSignal) {
    try {
      await demora.promise;
      yield { seq: 1, tipo: 'texto', fragmento: 'Texto anterior' } as const;
    } finally {
      terminada();
    }
  });
  montarConversacion(raiz as unknown as HTMLElement, { responder });
  const preguntas = () => Array.from(visibles, (nodo) => nodo.pregunta.textContent);
  expect(preguntas()).toEqual(['Hilo de Camila']);
  campo.value = 'Pregunta pendiente';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  expect(preguntas()).toEqual(['Hilo de Camila', 'Pregunta pendiente']);
  const signal = responder.mock.calls[0]?.[2];
  campo.value = 'Borrador de Camila';
  localStorage.setItem('osa:identidad', IDS.otraIdentidad);
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'osa:identidad' }));
  expect(signal?.aborted).toBe(true);
  expect(enviar.disabled).toBe(false);
  expect(campo.value).toBe('');
  expect(preguntas()).toEqual(['Hilo de Tomás']);
  demora.resolve();
  await vi.waitFor(() => expect(terminada).toHaveBeenCalledOnce());
  expect(preguntas()).toEqual(['Hilo de Tomás']);
  expect(sessionStorage.getItem(claveCamila)).toBe(previo('Hilo de Camila'));
  expect(sessionStorage.getItem(claveTomas)).toBe(previo('Hilo de Tomás'));

  campo.value = 'Pregunta de Tomás';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  await vi.waitFor(() => expect(hilosLocales(IDS.otraIdentidad)).toEqual([{ id: hilo, titulo: 'Hilo de Tomás' }]));
  expect(hilosLocales(IDS.yo)).toEqual([]);
});

it('serializa cambios de una misma partida bajo el bloqueo de su identidad', async () => {
  const abrir = Promise.withResolvers<void>();
  let cola = abrir.promise;
  const request = vi.fn((_clave: string, operar: () => boolean) => {
    const resultado = cola.then(operar);
    cola = resultado.then(() => undefined);
    return resultado;
  });
  vi.stubGlobal('navigator', { locks: { request } });
  const guardado = marcarGuardado('a', true);
  const primerPaso = marcarPrimerPaso('pp-buscar');
  expect(estadoDemo().guardados).toEqual([]);
  expect(request.mock.calls.map(([clave]) => clave)).toEqual([claveDemo(IDS.yo), claveDemo(IDS.yo)]);
  localStorage.setItem(claveDemo(IDS.yo), JSON.stringify({ ...estadoDemo(), guardados: ['b'] }));
  abrir.resolve();
  await Promise.all([guardado, primerPaso]);
  expect(estadoDemo()).toMatchObject({ guardados: ['b', 'a'], primerosPasos: ['pp-buscar'] });
});

it('sin Web Locks reaplica una mutación sobre el progreso escrito después de la primera lectura', async () => {
  vi.stubGlobal('navigator', {});
  const nativo = almacenamiento();
  const clave = claveDemo(IDS.yo);
  const deOtraPestaña = JSON.stringify({ ...estadoInicial(IDS.yo), guardados: ['b'] });
  let lecturas = 0;
  vi.stubGlobal('localStorage', {
    ...nativo,
    getItem(k: string) {
      const valor = nativo.getItem(k);
      if (k === clave && ++lecturas === 2) nativo.setItem(clave, deOtraPestaña);
      return valor;
    },
  });
  await marcarGuardado('a', true);
  expect(estadoDemo().guardados).toEqual(['b', 'a']);
});

it('Mis cosas proyecta una sola vez el enlace al restaurar desde la caché', () => {
  const escribir = vi.fn();
  const enlace = { set href(valor: string) { escribir(valor); } };
  const fila = { dataset: { guardado: IDS.fuenteHallazgo }, querySelector: () => enlace };
  const raiz = { dataset: {}, querySelectorAll: () => [fila] };
  montarOrigenGuardados(raiz as unknown as HTMLElement);
  escribir.mockClear();
  window.dispatchEvent(new Event('pageshow'));
  expect(escribir).toHaveBeenCalledExactlyOnceWith(`/demo/contenido/${IDS.fuenteHallazgo}/`);
});
