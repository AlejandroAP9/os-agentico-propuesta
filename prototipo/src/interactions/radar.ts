/** [data-isla="radar"], filtros, paginación y plantilla de miembro. Ver docs/islas.md. */
import { demoReiniciando } from '../domain/escenario';
import type { DatosOS } from '../domain/datos';
import { cursorDePagina, paginaDeCursor, POR_PAGINA, rutas } from '../domain/manifiesto';
import { claveSesion, identidadActual } from './estado-demo';
import { accion, clonar, falloLectura, lecturas, region, regiones, texto, urlDeVista } from './regiones';
import { almacenSeguro } from '../domain/almacenamiento.js';
import { tonoDe } from '../domain/tono';

const sesion = almacenSeguro('sessionStorage');

export function numeroPagina(valor: string | null) {
  const n = Number(valor);
  return Number.isSafeInteger(n) && n >= 1 ? n : 1;
}

export function montarRadar(raiz: HTMLElement, datos: Pick<DatosOS, 'miembros'>) {
  const consulta = accion<HTMLInputElement>(raiz, 'consulta');
  const entrada = accion<HTMLInputElement>(raiz, 'pagina');
  const anterior = accion<HTMLButtonElement>(raiz, 'anterior');
  const siguiente = accion<HTMLButtonElement>(raiz, 'siguiente');
  const lista = region(raiz, 'lista');
  const fila = region<HTMLTemplateElement>(raiz, 'fila');
  if (!consulta || !entrada || !anterior || !siguiente || !lista || !fila) return;
  const mostrar = regiones(raiz);
  const peticiones = lecturas();
  const clave = () => claveSesion(identidadActual(), `radar:${location.search}`);
  let pagina = 1;
  let q = '';
  let siguienteCursor: string | null = null;
  let totalPaginas: number | undefined;
  const recordar = () => {
    if (!demoReiniciando()) sesion.setItem(clave(), String(window.scrollY));
  };

  async function cargar(restaurar = false) {
    const signal = peticiones.iniciar();
    mostrar('cargando', 'Cargando miembros…');
    anterior!.disabled = true;
    siguiente!.disabled = true;
    entrada!.value = String(pagina);
    entrada!.removeAttribute('max');
    texto(raiz, 'paginacion', `Página ${pagina}`);
    try {
      const r = await datos.miembros(q, cursorDePagina(pagina), signal);
      if (signal.aborted) return;
      anterior!.disabled = pagina <= 1;
      if (!r.ok) {
        mostrar('error', r.fallo.mensaje);
        return;
      }
      const { elementos, total, siguiente: cursor } = r.dato;
      totalPaginas = total === undefined ? undefined : Math.max(1, Math.ceil(total / POR_PAGINA));
      siguienteCursor = cursor;
      siguiente!.disabled = cursor === null;
      if (totalPaginas !== undefined) entrada!.max = String(totalPaginas);
      texto(raiz, 'paginacion', totalPaginas ? `Página ${pagina} de ${totalPaginas}` : `Página ${pagina}`);
      lista!.replaceChildren();
      for (const miembro of elementos) {
        const item = clonar(fila!);
        if (!item) continue;
        const enlace = region<HTMLAnchorElement>(item, 'enlace');
        if (enlace) {
          enlace.href = rutas.miembro(miembro.id);
          enlace.textContent = miembro.nombre;
        }
        texto(item, 'iniciales', miembro.iniciales);
        region(item, 'avatar')?.style.setProperty('--tono', String(tonoDe(miembro.nombre)));
        texto(item, 'rol', miembro.rol ?? '');
        texto(item, 'ofrece', miembro.ofrece.join(', '));
        texto(item, 'busca', miembro.busca.join(', '));
        lista!.append(item);
      }
      mostrar(elementos.length ? 'lleno' : 'vacio', elementos.length ? '' : 'No encontramos miembros en esta página.');
      if (restaurar) {
        const y = Number(sesion.getItem(clave()));
        if (Number.isFinite(y) && y > 0) requestAnimationFrame(() => {
          if (!signal.aborted) window.scrollTo({ top: y, behavior: 'instant' });
        });
      }
    } catch {
      if (!signal.aborted) mostrar('error', falloLectura);
    }
  }
  function navegar(destino: number, filtro: string) {
    recordar();
    pagina = destino;
    q = filtro;
    totalPaginas = undefined;
    const url = urlDeVista(rutas.radar({ pagina, q }));
    url.searchParams.set('q', q);
    if (url.href !== location.href) history.pushState(history.state, '', url);
    void cargar();
  }

  anterior.addEventListener('click', () => navegar(pagina - 1, q));
  siguiente.addEventListener('click', () => {
    if (siguienteCursor) navegar(paginaDeCursor(siguienteCursor), q);
  });
  accion(raiz, 'filtrar')?.addEventListener('submit', (e) => {
    e.preventDefault();
    navegar(1, consulta.value.trim());
  });
  accion(raiz, 'ir-pagina')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const destino = numeroPagina(entrada.value);
    navegar(Math.min(destino, totalPaginas ?? destino), q);
  });
  accion(raiz, 'reintentar')?.addEventListener('click', () => void cargar());
  window.addEventListener('pagehide', recordar);
  function leerURL(inicial = false) {
    const params = new URLSearchParams(location.search);
    pagina = numeroPagina(params.get('pagina'));
    const editada = inicial && consulta!.value !== consulta!.defaultValue;
    q = editada ? consulta!.value.trim() : params.get('q') ?? '';
    if (!editada) consulta!.value = q;
    void cargar(true);
  }
  window.addEventListener('popstate', () => leerURL());
  leerURL(true);
  raiz.dataset['montado'] = 'true';
}
