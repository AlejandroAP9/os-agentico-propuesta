/** [data-isla="conversacion"], formulario, turno, espera y avisos. Ver docs/islas.md. */
import { tipoYDuracion } from '../components/buscar/fuentes';
import { esFuenteCitada, esIntentoId, identificador, listaDe, numeroNoNegativo, objeto } from '../domain/validacion';
import type { DatosOS, EventoConversacion } from '../domain/datos';
import type { FuenteCitada, Id } from '../domain/contratos';
import { demoReiniciando } from '../domain/escenario';
import { IDS, rutas } from '../domain/manifiesto';
import { clavePregunta } from './buscar';
import { crearHilo, fuenteDesdeConversacion, leerHilo } from './enlaces';
import { claveSesion, identidadActual, marcarPrimerPaso, suscribirEstado } from './estado-demo';
import { recordarHilo } from './hilos';
import { accion, clonar, region, texto } from './regiones';
import { almacenSeguro } from '../domain/almacenamiento.js';

const sesion = almacenSeguro('sessionStorage');

interface TurnoLocal {
  pregunta: string;
  respuesta: string;
  fuentes: (FuenteCitada | Id)[];
  estado: 'en-curso' | 'fin' | 'detenido' | 'fallo';
  aviso?: string;
  reintentable?: boolean;
  repetirIntento?: Id;
}

// Las sesiones anteriores guardaban sólo el ID. Se conservan sus enlaces al reabrirlas.
const esCitaLocal = (v: unknown): v is FuenteCitada | Id => esFuenteCitada(v) || identificador(v);
const idCita = (cita: FuenteCitada | Id): Id => typeof cita === 'string' ? cita : cita.id;

function esTurnoLocal(v: unknown): v is TurnoLocal {
  return objeto(v) && identificador(v['pregunta']) && typeof v['respuesta'] === 'string' &&
    listaDe(v['fuentes'], esCitaLocal) &&
    (v['estado'] === 'en-curso' || v['estado'] === 'fin' || v['estado'] === 'detenido' || v['estado'] === 'fallo') &&
    (v['aviso'] === undefined || typeof v['aviso'] === 'string') &&
    (v['reintentable'] === undefined || typeof v['reintentable'] === 'boolean') &&
    (v['repetirIntento'] === undefined || esIntentoId(v['repetirIntento']));
}

function esHistorial(v: unknown): v is { turnos: TurnoLocal[]; y: number } {
  return objeto(v) && listaDe(v['turnos'], esTurnoLocal) && numeroNoNegativo(v['y']);
}

export function estaAlFinal(altura: number, visible: number, posicion: number) {
  return altura - visible - posicion <= 32;
}

export function conEvento(turno: TurnoLocal, evento: EventoConversacion): TurnoLocal {
  switch (evento.tipo) {
    case 'texto': return { ...turno, respuesta: turno.respuesta + evento.fragmento };
    case 'fuente': return turno.fuentes.some((cita) => idCita(cita) === evento.fuente.id)
      ? turno : { ...turno, fuentes: [...turno.fuentes, evento.fuente] };
    case 'fin': return { ...turno, estado: 'fin', respuesta: evento.turno.texto, fuentes: evento.turno.fuentes };
    case 'detenido': return { ...turno, estado: 'detenido', respuesta: evento.textoParcial || turno.respuesta };
    case 'fallo': return { ...turno, estado: 'fallo', respuesta: evento.textoParcial || turno.respuesta, aviso: evento.fallo.mensaje,
      reintentable: evento.fallo.reintentable, ...(evento.repetirIntento && { repetirIntento: evento.repetirIntento }),
    };
    default: return turno;
  }
}

export function montarConversacion(raiz: HTMLElement, datos: Pick<DatosOS, 'responder'>) {
  const form = accion<HTMLFormElement>(raiz, 'enviar');
  const campo = accion<HTMLTextAreaElement>(raiz, 'pregunta');
  const historial = region(raiz, 'conversacion');
  const plantilla = region<HTMLTemplateElement>(raiz, 'turno');
  const id = raiz.dataset['conversacion'];
  if (!form || !campo || !historial || !plantilla || !id) return;
  const caja = region(raiz, 'desplazamiento');
  const detener = accion(raiz, 'detener');
  const enviar = accion<HTMLButtonElement>(raiz, 'enviar-pregunta');
  const bajar = accion(raiz, 'ir-final');
  const reintentar = accion(raiz, 'reintentar');
  const ejemplo = accion<HTMLAnchorElement>(raiz, 'ejemplo');
  const espera = region(raiz, 'espera');
  const error = region(raiz, 'error');
  const plantillaFuente = region<HTMLTemplateElement>(raiz, 'fuente');
  let miembroId = identidadActual();
  const params = new URLSearchParams(location.search);
  let hilo = id === 'nueva' ? leerHilo(params.get('hilo')) : null;
  const clave = () => id === 'nueva' && !hilo ? null : claveSesion(miembroId, `conversacion:${hilo ?? id}`);
  const esEjemplo = params.get('ejemplo') === '1';
  const urlEjemplo = new URL(rutas.conversacion(IDS.conversacion), location.href);
  urlEjemplo.searchParams.set('ejemplo', '1');
  if (ejemplo) ejemplo.href = urlEjemplo.href;
  let turnos: TurnoLocal[] = [];
  const nodos: HTMLElement[] = [];
  let corriente: AbortController | undefined;
  let sigue = true;

  const posicion = () => caja ? caja.scrollTop : window.scrollY;
  const mover = (top: number) => {
    if (caja) caja.scrollTo({ top, behavior: 'instant' });
    else window.scrollTo({ top, behavior: 'instant' });
  };
  const fondo = () => caja ? caja.scrollHeight : document.documentElement.scrollHeight;
  const visible = () => caja ? caja.clientHeight : window.innerHeight;
  const alFinal = () => estaAlFinal(fondo(), visible(), posicion());
  function actualizarDesplazamiento() {
    sigue = alFinal();
    if (bajar) bajar.hidden = sigue;
  }
  function irAlFinal() {
    mover(fondo());
    actualizarDesplazamiento();
  }
  (caja ?? window).addEventListener('scroll', actualizarDesplazamiento, { passive: true });
  bajar?.addEventListener('click', () => {
    if (!caja) historial.tabIndex = -1;
    (caja ?? historial).focus({ preventScroll: true });
    irAlFinal();
  });

  function dibujar(turno: TurnoLocal, indice: number) {
    let nodo = nodos[indice];
    if (!nodo) {
      nodo = clonar(plantilla!);
      if (!nodo) return;
      nodos[indice] = nodo;
      historial!.append(nodo);
    }
    texto(nodo, 'pregunta', turno.pregunta);
    texto(nodo, 'respuesta', turno.respuesta);
    const lista = region(nodo, 'fuentes');
    if (!lista) return;
    // Conservar enlaces existentes mantiene el foco mientras se transmite texto.
    const ids = JSON.stringify(turno.fuentes);
    if (lista.dataset['fuentes'] === ids) return;
    lista.dataset['fuentes'] = ids;
    lista.replaceChildren();
    turno.fuentes.forEach((citada, indiceFuente) => {
      const item = (plantillaFuente && clonar(plantillaFuente)) || document.createElement('li');
      const enlace = region<HTMLAnchorElement>(item, 'enlace') ?? item.appendChild(document.createElement('a'));
      enlace.href = fuenteDesdeConversacion(idCita(citada), id!, hilo);
      if (typeof citada !== 'string') {
        item.dataset['tipo'] = citada.tipo;
        texto(item, 'tipo-fuente', tipoYDuracion(citada));
      }
      enlace.textContent = typeof citada === 'string' ? `Fuente ${indiceFuente + 1}` : citada.titulo;
      lista.append(item);
    });
  }

  function guardar(actualizarIndice = false) {
    const claveActual = clave();
    if (claveActual && !demoReiniciando() && !esEjemplo && identidadActual() === miembroId) {
      sesion.setItem(claveActual, JSON.stringify({ turnos, y: Math.max(0, posicion()) }));
      const primero = turnos[0];
      if (actualizarIndice && hilo && primero) recordarHilo(miembroId, hilo, primero.pregunta);
    }
  }

  function presentar(turno: TurnoLocal, anunciar: boolean) {
    const falló = turno.estado === 'fallo';
    if (error) {
      error.hidden = !falló;
      error.textContent = falló ? turno.aviso ?? 'Se interrumpió la respuesta.' : '';
    }
    if (reintentar) reintentar.hidden = !falló || turno.reintentable === false;
    if (ejemplo) ejemplo.hidden = !falló;
    if (anunciar) texto(raiz, 'aviso',
      turno.estado === 'fin' ? 'BenjaBot terminó de responder.' :
      turno.estado === 'detenido' ? 'Respuesta detenida. Conservamos el texto recibido.' : '');
  }

  async function enviarPregunta(pregunta: string, repetir = false) {
    if (!pregunta || corriente) return;
    if (id === 'nueva' && !hilo) {
      hilo = crearHilo();
      const url = new URL(location.href);
      url.searchParams.set('hilo', hilo);
      history.replaceState(history.state, '', url);
      raiz.dispatchEvent(new Event('osa:hilo-creado'));
    }
    const seguirAlEnviar = !repetir || (sigue && alFinal());
    const control = new AbortController();
    corriente = control;
    const signal = control.signal;
    const indice = repetir ? turnos.length - 1 : turnos.length;
    const anterior = repetir ? turnos[indice] : undefined;
    let esperarTexto = Boolean(anterior);
    let turno: TurnoLocal = {
      pregunta, respuesta: anterior?.respuesta ?? '', fuentes: anterior?.fuentes ?? [], estado: 'en-curso',
    };
    turnos[indice] = turno;
    presentar(turno, false);
    if (enviar) enviar.disabled = true;
    if (detener) detener.hidden = false;
    if (espera) espera.hidden = false;
    texto(raiz, 'aviso', 'Enviando tu pregunta a BenjaBot…');
    texto(raiz, 'duracion', 'unos 6 s');
    const inicio = performance.now();
    const reloj = () => {
      const segundos = Math.floor((performance.now() - inicio) / 1000);
      const resto = String(segundos % 60).padStart(2, '0');
      texto(raiz, 'tiempo', `${Math.floor(segundos / 60)}:${resto}`);
    };
    reloj();
    const intervalo = setInterval(reloj, 1000);
    const pararReloj = () => clearInterval(intervalo);
    signal.addEventListener('abort', pararReloj, { once: true });
    dibujar(turno, indice);
    if (seguirAlEnviar) irAlFinal();
    else actualizarDesplazamiento();

    try {
      let seq = -1;
      for await (const evento of datos.responder(hilo ?? id!, pregunta, signal, indice, anterior?.repetirIntento)) {
        if (sincronizarIdentidad(identidadActual()) || corriente !== control || signal.aborted) break;
        if (evento.seq <= seq) continue;
        seq = evento.seq;
        if (evento.tipo === 'en_cola') texto(raiz, 'aviso', `Pregunta en cola. Posición ${evento.posicion}.`);
        if (evento.tipo === 'en_curso') {
          void marcarPrimerPaso('pp-buscar', miembroId);
          texto(raiz, 'aviso', 'BenjaBot está respondiendo.');
          texto(raiz, 'duracion', `unos ${evento.duracionTipicaSeg} s`);
        }
        const seguir = sigue && alFinal();
        if (esperarTexto && evento.tipo === 'texto' && evento.fragmento) {
          turno = { ...turno, respuesta: '', fuentes: [] };
          esperarTexto = false;
        }
        turno = turnos[indice] = conEvento(turno, evento);
        dibujar(turno, indice);
        if (seguir) irAlFinal();
        else actualizarDesplazamiento();
        if (turno.estado !== 'en-curso') break;
      }
    } catch {
      // El estado terminal se resuelve abajo con el texto que ya llegó.
    } finally {
      pararReloj();
      signal.removeEventListener('abort', pararReloj);
      sincronizarIdentidad(identidadActual());
      if (corriente === control) terminarTurno();
    }

    function terminarTurno() {
      corriente = undefined;
      if (turno.estado === 'en-curso') {
        turno = { ...turno, estado: signal.aborted ? 'detenido' : 'fallo' };
      }
      turnos[indice] = turno;
      if (enviar) enviar.disabled = false;
      if (detener && document.activeElement === detener) campo!.focus({ preventScroll: true });
      if (detener) detener.hidden = true;
      if (espera) espera.hidden = true;
      presentar(turno, true);
      guardar(true);
    }
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (sincronizarIdentidad(identidadActual())) return;
    const pregunta = campo.value.trim();
    if (!pregunta || corriente) return;
    campo.value = '';
    void enviarPregunta(pregunta);
  });
  detener?.addEventListener('click', () => corriente?.abort());
  reintentar?.addEventListener('click', () => {
    if (sincronizarIdentidad(identidadActual())) return;
    const turno = turnos.at(-1);
    if (turno?.estado === 'fallo' && turno.reintentable !== false) {
      campo.focus({ preventScroll: true });
      void enviarPregunta(turno.pregunta, true);
    }
  });
  window.addEventListener('pagehide', () => {
    if (identidadActual() !== miembroId) return;
    if (corriente) {
      corriente.abort();
      const ultimo = turnos.at(-1);
      if (ultimo?.estado === 'en-curso') ultimo.estado = 'detenido';
    }
    guardar(Boolean(corriente));
  });
  function cargarHistorial() {
    const claveActual = clave();
    const anterior = !esEjemplo && claveActual ? sesion.leerJson(claveActual, esHistorial) : undefined;
    turnos = anterior?.turnos.map((turno) => turno.estado === 'en-curso' ? { ...turno, estado: 'detenido' } : turno) ?? [];
    nodos.forEach((nodo) => nodo.remove());
    nodos.length = 0;
    turnos.forEach(dibujar);
    presentar(turnos.at(-1) ?? { pregunta: '', respuesta: '', fuentes: [], estado: 'en-curso' }, false);
    const cargados = turnos;
    if (anterior) requestAnimationFrame(() => {
      if (turnos !== cargados || corriente) return;
      mover(anterior.y);
      actualizarDesplazamiento();
    });
    else actualizarDesplazamiento();
  }

  function sincronizarIdentidad(nueva: string) {
    if (miembroId === nueva) return false;
    corriente?.abort();
    corriente = undefined;
    miembroId = nueva;
    campo!.value = '';
    if (enviar) enviar.disabled = false;
    if (detener) detener.hidden = true;
    if (espera) espera.hidden = true;
    texto(raiz, 'aviso', '');
    mover(0);
    cargarHistorial();
    return true;
  }

  cargarHistorial();
  suscribirEstado(({ miembroId: actual }) => sincronizarIdentidad(actual));
  raiz.dataset['montado'] = 'true';
  if (id === 'nueva' && hilo && turnos.length === 0) {
    const pendiente = clavePregunta(miembroId, hilo);
    const pregunta = sesion.getItem(pendiente);
    sesion.removeItem(pendiente);
    if (pregunta?.trim() && pregunta.length <= 2000) void enviarPregunta(pregunta.trim());
  }
}
