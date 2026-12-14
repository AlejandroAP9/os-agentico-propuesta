/** [data-isla="ranking"], pestañas periodo y plantilla de filas. Ver docs/islas.md. */
import type { FilaRanking, Periodo } from '../domain/contratos';
import type { DatosOS } from '../domain/datos';
import { rutas } from '../domain/manifiesto';
import { puesto, puntos } from '../domain/formato';
import { tonoDe } from '../domain/tono';
import { estadoDemo, suscribirEstado } from './estado-demo';
import { progresoMarco, SIN_PUESTO } from './progreso-marco';
import { accion, clonar, falloLectura, lecturas, region, regiones, texto, urlDeVista } from './regiones';

export function periodoValido(valor: string | null): Periodo {
  return valor === '7d' || valor === 'historico' ? valor : '30d';
}

export function montarRanking(raiz: HTMLElement, datos: Pick<DatosOS, 'ranking'>) {
  const pestañas = Array.from(raiz.querySelectorAll<HTMLButtonElement>('[data-action="periodo"]'));
  const lista = region(raiz, 'lista');
  const propia = region(raiz, 'tu-fila');
  const plantilla = region<HTMLTemplateElement>(raiz, 'fila');
  if (!lista || !propia || !plantilla || !pestañas.length) return;

  let periodo: Periodo;
  let estado = estadoDemo();
  let tuFila: FilaRanking | undefined;
  let periodoDeTuFila: Periodo | undefined;
  const mostrar = regiones(raiz);
  const peticiones = lecturas();

  function pintar(fila: HTMLElement, dato: FilaRanking, esPropia = false) {
    texto(fila, 'puesto', puesto(dato.puesto));
    texto(fila, 'puntos', puntos(dato.puntos));
    texto(fila, 'iniciales', dato.iniciales);
    region(fila, 'avatar')?.style.setProperty('--tono', String(tonoDe(dato.nombre)));
    const enlace = region<HTMLAnchorElement>(fila, 'enlace');
    if (enlace) {
      enlace.href = esPropia ? rutas.perfil() : rutas.miembro(dato.miembroId);
      enlace.textContent = dato.nombre;
    }
  }

  function pintarPropia() {
    const { miembro, ganados, puntosActuales, nueva } = progresoMarco(estado);
    if (!tuFila || tuFila.miembroId !== miembro.id || periodoDeTuFila !== periodo) return;
    const total = periodo === '7d' && !nueva ? tuFila.puntos + ganados : puntosActuales;
    pintar(propia!, { ...tuFila, puntos: total }, true);
    propia!.toggleAttribute('data-sin-puesto', nueva);
    if (nueva) texto(propia!, 'puesto', SIN_PUESTO);
  }

  async function cargar() {
    const signal = peticiones.iniciar();
    mostrar('cargando', 'Cargando el Ranking…');
    try {
      const r = await datos.ranking(periodo, signal);
      if (signal.aborted) return;
      if (!r.ok) {
        mostrar('error', r.fallo.mensaje);
        return;
      }
      lista!.replaceChildren();
      for (const dato of r.dato.top) {
        const fila = clonar(plantilla!);
        if (!fila) continue;
        pintar(fila, dato);
        lista!.append(fila);
      }
      tuFila = r.dato.tuFila;
      periodoDeTuFila = periodo;
      pintarPropia();
      mostrar('lleno', r.dato.top.length ? 'Ranking actualizado.' : 'Todavía no hay miembros en este periodo.');
    } catch {
      if (!signal.aborted) mostrar('error', falloLectura);
    }
  }

  function seleccionar(valor: Periodo, navegar = false) {
    periodo = valor;
    const url = urlDeVista(rutas.ranking(periodo));
    if (navegar && location.href !== url.href) history.pushState(history.state, '', url);
    for (const tab of pestañas) {
      const activa = tab.dataset['periodo'] === periodo;
      tab.setAttribute('aria-selected', String(activa));
      tab.tabIndex = activa ? 0 : -1;
      if (activa && tab.id) document.getElementById(tab.getAttribute('aria-controls') ?? '')?.setAttribute('aria-labelledby', tab.id);
    }
    void cargar();
  }
  pestañas.forEach((tab, indice) => {
    tab.addEventListener('click', () => seleccionar(periodoValido(tab.dataset['periodo'] ?? null), true));
    tab.addEventListener('keydown', (evento) => {
      let destino: number;
      switch (evento.key) {
        case 'Home': destino = 0; break;
        case 'End': destino = pestañas.length - 1; break;
        case 'ArrowLeft': destino = (indice - 1 + pestañas.length) % pestañas.length; break;
        case 'ArrowRight': destino = (indice + 1) % pestañas.length; break;
        default: return;
      }
      evento.preventDefault();
      pestañas[destino]?.focus();
      pestañas[destino]?.click();
    });
  });

  const desdeURL = () => seleccionar(periodoValido(new URLSearchParams(location.search).get('periodo')));
  accion(raiz, 'reintentar')?.addEventListener('click', () => void cargar());
  window.addEventListener('popstate', desdeURL);
  suscribirEstado((actualizado) => {
    const cambioIdentidad = actualizado.miembroId !== estado.miembroId;
    estado = actualizado;
    if (cambioIdentidad) void cargar();
    else pintarPropia();
  });
  desdeURL();
  raiz.dataset['montado'] = 'true';
}
