export function region<T extends HTMLElement = HTMLElement>(raiz: ParentNode, nombre: string) {
  return raiz.querySelector<T>(`[data-region="${nombre}"]`);
}

export function accion<T extends HTMLElement = HTMLElement>(raiz: ParentNode, nombre: string) {
  return raiz.querySelector<T>(`[data-action="${nombre}"]`);
}

export function texto(raiz: ParentNode, nombre: string, valor: string) {
  const nodo = region(raiz, nombre);
  if (nodo) nodo.textContent = valor;
}

export function clonar(plantilla: HTMLTemplateElement) {
  return plantilla.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
}

export function regiones(raiz: HTMLElement) {
  const panel = region(raiz, 'resultados') ?? raiz;
  const estados = ['cargando', 'vacio', 'error', 'lleno'] as const;
  let alturaInicial = panel.style.minHeight;
  return (estado: typeof estados[number], aviso = '') => {
    if (estado === 'cargando' && panel.dataset['estado'] !== 'cargando') {
      alturaInicial = panel.style.minHeight;
      panel.style.minHeight = `${panel.offsetHeight}px`;
    } else if (estado !== 'cargando') {
      panel.style.minHeight = alturaInicial;
    }
    panel.dataset['estado'] = estado;
    panel.setAttribute('aria-busy', String(estado === 'cargando'));
    for (const nombre of estados) {
      const nodo = region(panel, nombre);
      if (nodo) nodo.hidden = nombre !== estado;
    }
    const mensajeError = region(panel, 'mensaje-error');
    texto(panel, 'mensaje-error', estado === 'error' ? aviso : '');
    texto(raiz, 'aviso', aviso);
    // Si el error ya se ve en la región, el aviso sólo se anuncia: así no aparece dos veces en pantalla.
    region(raiz, 'aviso')?.classList.toggle('solo-lectores', estado === 'error' && mensajeError != null);
  };
}

/** Lógica de «última lectura gana», incluso si el adaptador ignora la señal. */
export function lecturas() {
  let actual: AbortController | undefined;
  return {
    cancelar: () => actual?.abort(),
    iniciar() {
      actual?.abort();
      actual = new AbortController();
      return actual.signal;
    },
  };
}

export const falloLectura = 'No pudimos cargar los resultados. Intenta de nuevo.';

export function urlDeVista(ruta: string) {
  const url = new URL(ruta, location.href);
  const escenario = new URLSearchParams(location.search).get('escenario');
  if (escenario !== null) url.searchParams.set('escenario', escenario);
  return url;
}
