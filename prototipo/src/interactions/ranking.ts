/** [data-isla="ranking"], pestañas periodo y plantilla de filas. Ver docs/islas.md. */
import type { FilaRanking, Periodo, Yo } from '../domain/contratos';
import type { DatosOS } from '../domain/datos';
import { miembro } from '../data/catalogo';
import { rutas } from '../domain/manifiesto';
import { puesto, puntos } from '../domain/formato';
import { identidadActual, suscribirEstado } from './estado-demo';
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
  let filaPropia: FilaRanking | undefined;
  let ultimaIdentidad = identidadActual();
  const mostrar = regiones(raiz);
  const peticiones = lecturas();

  function pintar(fila: HTMLElement, dato: FilaRanking, esPropia = false) {
    const perfil = miembro(dato.miembroId);
    texto(fila, 'puesto', puesto(dato.puesto));
    texto(fila, 'puntos', puntos(dato.puntos));
    const enlace = region<HTMLAnchorElement>(fila, 'enlace');
    if (enlace) {
      enlace.href = esPropia ? rutas.perfil() : rutas.miembro(dato.miembroId);
      enlace.textContent = perfil?.nombre ?? 'Miembro del OS';
    }
  }

  function pintarPropia() {
    if (!filaPropia) return;
    const id = identidadActual();
    if (filaPropia.miembroId === id) {
      pintar(propia!, filaPropia, true);
      return;
    }
    const perfil = miembro(id) as Yo | undefined;
    if (!perfil) return;
    // Hasta que el servidor devuelva la segunda identidad, usa sólo los datos que existen de ese periodo.
    if (periodo === '30d') {
      pintar(propia!, { puesto: perfil.puesto30d, puntos: perfil.puntos, miembroId: id }, true);
      return;
    }
    const enlace = region<HTMLAnchorElement>(propia!, 'enlace');
    if (enlace) {
      enlace.href = rutas.perfil();
      enlace.textContent = perfil.nombre;
    }
    texto(propia!, 'puesto', 'Puesto no disponible');
    texto(propia!, 'puntos', periodo === 'historico' ? puntos(perfil.puntos) : 'Puntos no disponibles');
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
      filaPropia = r.dato.tuFila;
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
  suscribirEstado(({ miembroId }) => {
    if (miembroId === ultimaIdentidad) return;
    ultimaIdentidad = miembroId;
    void cargar();
  });
  desdeURL();
  raiz.dataset['montado'] = 'true';
}
