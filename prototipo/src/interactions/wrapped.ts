import { plan } from '../data/roadmap';
import type { EstadoDemo } from '../domain/contratos';
import { miles, puesto, puntos } from '../domain/formato';
import { proyectarJefe, totales } from '../domain/progreso';
import { suscribirEstado } from './estado-demo';
import { marcador } from './marcador';
import { progresoMarco } from './progreso-marco';

const DURACION_TARJETA = 6000;

export function cifrasWrapped(estado: EstadoDemo) {
  const { miembro, puntosActuales } = progresoMarco(estado);
  const { racha, textoNivel, alcanzado, siguiente, nivel } = marcador(estado);
  return {
    nombre: miembro.nombre,
    puntos: puntos(puntosActuales),
    nivel: textoNivel,
    numeroNivel: miles(alcanzado ? siguiente : nivel),
    misiones: miles(totales(plan, estado).misionesHechas),
    jefes: miles(plan.jefes.filter((jefe) => proyectarJefe(jefe, estado).estado === 'vencido').length),
    racha: miles(racha.dias),
    mejorRacha: miles(racha.mejor),
    puesto: puesto(miembro.puesto30d),
  };
}

export function montarWrapped(raiz: HTMLElement) {
  if (raiz.dataset['montado'] === 'true') return;
  const region = (nombre: string) => raiz.querySelector<HTMLElement>(`[data-region="${nombre}"]`);
  const accion = (nombre: string) => raiz.querySelector<HTMLElement>(`[data-action="${nombre}"]`);
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-region="tarjeta"]')];
  const tramos = [...raiz.querySelectorAll<HTMLElement>('[data-region="tramo"]')];
  const cifras = raiz.querySelectorAll<HTMLElement>('[data-cifra]');
  const avance = region('avance');
  const anuncio = region('anuncio');
  const controles = region('controles');
  const textoPausa = region('pausa');
  const anterior = accion('anterior');
  const siguiente = accion('siguiente');
  const pausa = accion('pausa');
  const repetir = accion('repetir');
  const saltar = accion('ir-final');
  if (!avance || !anuncio || !controles || !textoPausa || !anterior || !siguiente || !pausa || !repetir || !saltar
    || tarjetas.length < 2 || tramos.length !== tarjetas.length) return;

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  const final = tarjetas.length - 1;
  let actual = 0;
  let pausadoPorUsuario = false;
  let fotograma = 0;
  let transcurrido = 0;
  let inicio = 0;

  suscribirEstado((estado) => {
    const datos = cifrasWrapped(estado);
    for (const cifra of cifras) {
      const clave = cifra.dataset['cifra'] as keyof typeof datos;
      cifra.textContent = datos[clave];
    }
  });

  function pintarAvance() {
    tramos.forEach((tramo, indice) => {
      tramo.style.setProperty('--avance-tarjeta', indice < actual || actual === final ? '1' : '0');
      tramo.classList.toggle('tramo-actual', indice === actual);
    });
  }

  function actualizarReloj() {
    cancelAnimationFrame(fotograma);
    const enPausa = pausadoPorUsuario || reducir.matches || actual === final || document.hidden || !document.hasFocus();
    textoPausa!.textContent = enPausa ? 'Reanudar' : 'Pausar';
    pausa!.setAttribute('aria-disabled', String(reducir.matches || actual === final));
    if (enPausa) return;
    inicio = performance.now() - transcurrido;
    fotograma = requestAnimationFrame(avanzarReloj);
  }

  function avanzarReloj(ahora: number) {
    transcurrido = Math.min(DURACION_TARJETA, Math.max(0, ahora - inicio));
    if (transcurrido === DURACION_TARJETA) {
      mostrar(actual + 1, false);
      return;
    }
    tramos[actual]?.style.setProperty('--avance-tarjeta', String(transcurrido / DURACION_TARJETA));
    fotograma = requestAnimationFrame(avanzarReloj);
  }

  function mostrar(indice: number, manual: boolean) {
    if (indice < 0 || indice > final || (manual && indice === actual)) return;
    // Devuelve el foco a un control persistente si se oculta la tarjeta enfocada.
    if (indice !== actual && tarjetas[actual]?.contains(document.activeElement)) siguiente!.focus();
    actual = indice;
    transcurrido = 0;
    tarjetas.forEach((tarjeta, posicion) => { tarjeta.hidden = posicion !== actual; });
    anterior!.setAttribute('aria-disabled', String(actual === 0));
    siguiente!.setAttribute('aria-disabled', String(actual === final));
    saltar!.setAttribute('aria-disabled', String(actual === final));
    anuncio!.textContent = manual ? `Tarjeta ${actual + 1} de ${tarjetas.length}` : '';
    pintarAvance();
    actualizarReloj();
  }

  function alternarPausa() {
    if (reducir.matches || actual === final) return;
    pausadoPorUsuario = !pausadoPorUsuario;
    actualizarReloj();
  }

  anterior.addEventListener('click', () => mostrar(actual - 1, true));
  siguiente.addEventListener('click', () => mostrar(actual + 1, true));
  pausa.addEventListener('click', alternarPausa);
  repetir.addEventListener('click', () => mostrar(0, true));
  saltar.addEventListener('click', (evento) => {
    evento.preventDefault();
    mostrar(final, true);
  });
  tarjetas.forEach((tarjeta) => tarjeta.addEventListener('click', (evento) => {
    if (!(evento.target instanceof Element) || evento.target.closest('a, button') || window.getSelection()?.toString()) return;
    const { left, width } = tarjeta.getBoundingClientRect();
    mostrar(actual + (evento.clientX < left + width / 2 ? -1 : 1), true);
  }));

  document.addEventListener('keydown', (evento) => {
    const objetivo = evento.target;
    if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey
      || !(objetivo instanceof HTMLElement) || (objetivo !== document.body && objetivo !== raiz.parentElement && !raiz.contains(objetivo))
      || document.querySelector('dialog[open], [popover]:popover-open')) return;

    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowRight') {
      evento.preventDefault();
      mostrar(actual + (evento.key === 'ArrowLeft' ? -1 : 1), true);
    } else if (evento.key === ' ' && !objetivo.closest('a, [data-action="repetir"]')) {
      evento.preventDefault();
      if (!evento.repeat) alternarPausa();
    }
  });

  reducir.addEventListener('change', actualizarReloj);
  document.addEventListener('visibilitychange', actualizarReloj);
  window.addEventListener('focus', actualizarReloj);
  window.addEventListener('blur', actualizarReloj);
  window.addEventListener('pagehide', () => cancelAnimationFrame(fotograma));
  window.addEventListener('pageshow', actualizarReloj);

  mostrar(0, false);
  avance.hidden = controles.hidden = repetir.hidden = false;
  raiz.setAttribute('aria-roledescription', 'carrusel');
  raiz.dataset['montado'] = 'true';
}
