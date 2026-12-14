/** [data-isla="buscar"], form buscar, consulta, tipo y fila preguntar. Ver docs/islas.md. */
import type { TipoFuente } from '../domain/contratos';
import type { DatosOS } from '../domain/datos';
import { plan } from '../data/roadmap';
import { demoReiniciando, escenarioActual } from '../domain/escenario';
import { rutas } from '../domain/manifiesto';
import { siguienteAccion } from '../domain/progreso';
import { crearHilo, filtroBusqueda, fuenteDesdeBusqueda, rutaConversacion } from './enlaces';
import { claveSesion, cuentaNueva, identidadActual, suscribirEstado } from './estado-demo';
import { accion, clonar, falloLectura, lecturas, region, regiones, texto, urlDeVista } from './regiones';
import { almacenSeguro } from '../domain/almacenamiento.js';

import { hilosLocales } from './hilos';

const sesion = almacenSeguro('sessionStorage');

type Filtro = TipoFuente | 'todos';
interface Posicion { tandas: number; y: number }
function esPosicion(valor: unknown): valor is Posicion {
  if (typeof valor !== 'object' || valor === null || !('tandas' in valor) || !('y' in valor)) return false;
  return typeof valor.tandas === 'number' && Number.isSafeInteger(valor.tandas) && valor.tandas > 0
    && typeof valor.y === 'number' && Number.isFinite(valor.y) && valor.y >= 0;
}

const etiquetas = { post: 'Post', comentario: 'Comentario', clase: 'Clase', video: 'Video' };
export const clavePregunta = (id: string, hilo: string) => claveSesion(id, `pregunta:${hilo}`);

export function montarBuscar(raiz: HTMLElement, datos: Pick<DatosOS, 'buscar'>) {
  const campo = accion<HTMLInputElement>(raiz, 'consulta');
  const preguntar = accion<HTMLAnchorElement>(raiz, 'preguntar');
  const lista = region(raiz, 'lista');
  const fila = region<HTMLTemplateElement>(raiz, 'fila');
  if (!campo || !preguntar || !lista || !fila) return;
  const sugerencia = region(raiz, 'mision');
  const enlaceMision = sugerencia && region<HTMLAnchorElement>(sugerencia, 'mision-enlace');
  if (sugerencia && enlaceMision) {
    suscribirEstado((estado) => {
      if (cuentaNueva()) {
        sugerencia.hidden = true;
        return;
      }
      const siguiente = siguienteAccion(plan, estado);
      sugerencia.hidden = !('mision' in siguiente);
      if (!('mision' in siguiente)) return;
      const { consultaBenjaBot, titulo } = siguiente.mision;
      enlaceMision.href = rutas.buscar({ q: consultaBenjaBot });
      texto(sugerencia, 'mision-titulo', titulo);
      texto(sugerencia, 'mision-consulta', consultaBenjaBot.charAt(0).toUpperCase() + consultaBenjaBot.slice(1));
    });
  }
  const listaHilos = region(raiz, 'hilos');
  const plantillaHilo = region<HTMLTemplateElement>(raiz, 'hilo-local');
  if (listaHilos && plantillaHilo) {
    const catalogo = Array.from(listaHilos.children);
    const vacio = region(raiz, 'hilos-vacio');
    let hilosAnteriores: string | undefined;
    suscribirEstado(({ miembroId }) => {
      const hilos = hilosLocales(miembroId);
      const nueva = cuentaNueva();
      const firma = JSON.stringify([miembroId, nueva, hilos]);
      if (firma === hilosAnteriores) return;
      hilosAnteriores = firma;
      const locales = hilos.flatMap(({ id, titulo }) => {
        const item = clonar(plantillaHilo);
        const enlace = item && region<HTMLAnchorElement>(item, 'enlace');
        if (!item || !enlace) return [];
        enlace.href = rutaConversacion('nueva', id);
        texto(item, 'titulo', titulo);
        return [item];
      });
      listaHilos.replaceChildren(...locales, ...(nueva ? [] : catalogo));
      listaHilos.hidden = listaHilos.childElementCount === 0;
      if (vacio) vacio.hidden = !listaHilos.hidden;
    });
  }
  const verMas = accion<HTMLButtonElement>(raiz, 'ver-mas');
  const botones = Array.from(raiz.querySelectorAll<HTMLButtonElement>('[data-action="tipo"]'));
  const mostrar = regiones(raiz);
  const peticiones = lecturas();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let tipo: Filtro = 'todos';
  let confirmada = location.href;
  const clavePosicion = () => {
    const params = new URLSearchParams(location.search);
    return claveSesion(identidadActual(), `buscar:${JSON.stringify([
      escenarioActual(), params.get('q')?.trim() ?? '', filtroBusqueda(params.get('tipo')),
    ])}`);
  };
  let siguiente: string | null = null;
  let cantidad = 0;
  let tandas = 0;
  let claveCargada: string | undefined;
  let cursorFallido: string | null = null;
  let posicionPendiente: Posicion | undefined;
  let cargando = false;

  function guardarPosicion() {
    if (!demoReiniciando() && !posicionPendiente && claveCargada && claveCargada === clavePosicion() && tandas > 0) {
      sesion.setItem(claveCargada, JSON.stringify({ tandas, y: window.scrollY }));
    }
  }
  window.addEventListener('pagehide', guardarPosicion);

  function controles() {
    const q = campo!.value.trim();
    preguntar!.hidden = !q;
    preguntar!.textContent = `Preguntarle a BenjaBot: ${q}`;
    preguntar!.href = rutaConversacion('nueva');
    for (const boton of botones) boton.setAttribute('aria-pressed', String(tipo === boton.dataset['tipo']));
  }

  async function cargar(cursor: string | null = null, posicion?: Posicion) {
    const signal = peticiones.iniciar();
    const q = campo!.value.trim();
    const clave = clavePosicion();
    posicionPendiente = posicion;
    cargando = true;
    if (!cursor) {
      cantidad = 0;
      tandas = 0;
      siguiente = null;
      mostrar('cargando', 'Buscando…');
    } else if (cursorFallido) {
      mostrar('cargando', 'Cargando más resultados…');
    } else {
      region(raiz, 'resultados')?.setAttribute('aria-busy', 'true');
      texto(raiz, 'aviso', 'Cargando más resultados…');
    }
    if (verMas) verMas.disabled = true;
    try {
      let total: number | undefined;
      do {
        const r = await datos.buscar(q, tipo, cursor, signal);
        if (signal.aborted) return;
        if (!r.ok) {
          cursorFallido = cursor;
          mostrar('error', r.fallo.mensaje);
          return;
        }
        if (!cursor) lista!.replaceChildren();
        const elementos = r.dato.elementos;
        const ordenados = tipo === 'todos'
          ? Object.keys(etiquetas).flatMap((clave) => elementos.filter((fuente) => fuente.tipo === clave))
          : elementos;
        for (const fuente of ordenados) {
          const item = clonar(fila!);
          if (!item) continue;
          item.dataset['tipo'] = fuente.tipo;
          const enlace = region<HTMLAnchorElement>(item, 'enlace');
          if (enlace) {
            enlace.href = fuenteDesdeBusqueda(fuente.id, q, tipo);
            enlace.textContent = fuente.titulo;
          }
          texto(item, 'extracto', fuente.extracto);
          texto(item, 'tipo-fuente', etiquetas[fuente.tipo]);
          lista!.append(item);
        }
        for (const nodo of raiz.querySelectorAll<HTMLElement>('[data-faceta]')) {
          const categoria = filtroBusqueda(nodo.dataset['faceta'] ?? null);
          if (categoria !== 'todos') nodo.textContent = String(r.dato.facetas[categoria]);
        }
        cantidad += elementos.length;
        tandas++;
        total = r.dato.total;
        cursor = siguiente = r.dato.siguiente;
      } while (cursor && posicion && tandas < posicion.tandas);
      cursorFallido = null;
      posicionPendiente = undefined;
      claveCargada = clave;
      if (verMas) verMas.hidden = !siguiente;
      const quitar = accion(raiz, 'quitar-filtro');
      if (quitar) quitar.hidden = tipo === 'todos';
      texto(raiz, 'mensaje-vacio', tipo === 'todos' ? 'Prueba con otras palabras.' : 'Quita el filtro para buscar en todos los tipos.');
      mostrar(cantidad ? 'lleno' : 'vacio', siguiente && total != null ? `${cantidad} de ${total} resultados` :
        cantidad === 1 ? '1 resultado' : cantidad ? `${cantidad} resultados` : 'No encontramos coincidencias.');
      if (posicion) requestAnimationFrame(() => {
        if (!signal.aborted) window.scrollTo({ top: posicion.y, behavior: 'instant' });
      });
    } catch {
      if (!signal.aborted) {
        cursorFallido = cursor;
        mostrar('error', falloLectura);
      }
    } finally {
      if (!signal.aborted) {
        cargando = false;
        if (verMas) verMas.disabled = false;
      }
    }
  }

  const urlActual = () => urlDeVista(rutas.buscar(tipo === 'todos' ? { q: campo.value.trim() } : { q: campo.value.trim(), tipo }));

  function confirmar(nuevoTipo?: Filtro) {
    clearTimeout(temporizador);
    const anterior = location.href;
    if (nuevoTipo !== undefined) {
      guardarPosicion();
      tipo = nuevoTipo;
    }
    const url = urlActual();
    if (url.href !== (nuevoTipo === undefined ? confirmada : anterior)) {
      // El formulario confirma el borrador. Un filtro parte de la consulta ya escrita.
      if (nuevoTipo === undefined) history.replaceState(history.state, '', confirmada);
      history.pushState(history.state, '', url);
    }
    confirmada = url.href;
    controles();
    void cargar();
  }

  campo.addEventListener('input', () => {
    peticiones.cancelar();
    clearTimeout(temporizador);
    history.replaceState(history.state, '', urlActual());
    controles();
    mostrar('cargando', 'Buscando…');
    temporizador = setTimeout(() => { void cargar(); }, 200);
  });
  accion(raiz, 'buscar')?.addEventListener('submit', (e) => {
    e.preventDefault();
    confirmar();
  });
  for (const boton of botones) boton.addEventListener('click', () => {
    confirmar(filtroBusqueda(boton.dataset['tipo'] ?? null));
  });
  accion(raiz, 'quitar-filtro')?.addEventListener('click', () => {
    confirmar('todos');
    botones.find((b) => b.dataset['tipo'] === 'todos')?.focus();
  });
  accion(raiz, 'reintentar')?.addEventListener('click', () => void cargar(cursorFallido, posicionPendiente));
  verMas?.addEventListener('click', () => {
    if (siguiente && !cargando) void cargar(siguiente);
  });
  const prepararPregunta = () => {
    const hilo = crearHilo();
    sesion.setItem(clavePregunta(identidadActual(), hilo), campo.value.trim());
    preguntar.href = rutaConversacion('nueva', hilo);
  };
  preguntar.addEventListener('click', prepararPregunta);
  preguntar.addEventListener('auxclick', (evento) => {
    if (evento.button === 1) prepararPregunta();
  });
  preguntar.addEventListener('contextmenu', prepararPregunta);
  function desdeURL(inicial = false) {
    clearTimeout(temporizador);
    const params = new URLSearchParams(location.search);
    if (!inicial) campo!.value = params.get('q') ?? '';
    tipo = filtroBusqueda(params.get('tipo'));
    confirmada = location.href;
    controles();
    if (campo!.value.trim() || tipo !== 'todos') void cargar(null, sesion.leerJson(clavePosicion(), esPosicion));
    else {
      peticiones.cancelar();
      const quitar = accion(raiz, 'quitar-filtro');
      if (quitar) quitar.hidden = true;
      texto(raiz, 'mensaje-vacio', 'Escribe para encontrar una fuente.');
      mostrar('vacio');
    }
  }
  window.addEventListener('popstate', () => desdeURL());
  desdeURL(true);
  raiz.dataset['montado'] = 'true';
}
