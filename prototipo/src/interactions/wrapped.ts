import { NOMBRE_CLASE, RUTA_CLASE } from '../components/roadmap/plan';
import { plan } from '../data/roadmap';
import type { EstadoDemo } from '../domain/contratos';
import { miles } from '../domain/formato';
import { rutas } from '../domain/manifiesto';
import { proyectarJefe, totales } from '../domain/progreso';
import {
  cartaDeClase, cartaDePersonalidad, claseRegistrada, colectivoWrapped, INVITACION_WRAPPED, TITULO_COMPARTIR, topPorcentaje,
} from '../domain/wrapped';
import { suscribirEstado } from './estado-demo';
import { marcador } from './marcador';
import { progresoMarco, SIN_PUESTO } from './progreso-marco';

const DURACION_TARJETA = 6000;
const formatoPorcentaje = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });

export function cifrasWrapped(estado: EstadoDemo) {
  const { miembro, puntosActuales, nueva } = progresoMarco(estado);
  const { racha, textoNivel, textoPuntos, alcanzado, siguiente, nivel } = marcador(estado);
  const clase = claseRegistrada(miembro.id, nueva);
  const cartaClase = clase ? cartaDeClase(clase) : null;
  const personalidad = cartaDePersonalidad({ puntos: puntosActuales, busca: nueva ? [] : miembro.busca }, estado);
  const top = topPorcentaje(miembro.puesto30d, colectivoWrapped.miembros);

  return {
    clase,
    rarezaClaseId: cartaClase?.rareza.id,
    personalidadId: personalidad.id,
    rarezaPersonalidadId: personalidad.rareza.id,
    textos: {
      miembrosMuestra: miles(colectivoWrapped.miembros),
      puntosMuestra: miles(colectivoWrapped.puntos),
      ciudadesMuestra: miles(colectivoWrapped.ciudades),
      nombre: nueva ? 'Cuenta nueva' : miembro.nombre,
      puntos: textoPuntos,
      nivel: textoNivel,
      numeroNivel: miles(alcanzado ? siguiente : nivel),
      misiones: miles(totales(plan, estado).misionesHechas),
      jefes: miles(plan.jefes.filter((jefe) => proyectarJefe(jefe, estado).estado === 'vencido').length),
      racha: miles(racha.dias),
      mejorRacha: miles(racha.mejor),
      top: top === null ? SIN_PUESTO : `Top ${top} %`,
      clase: clase ? NOMBRE_CLASE[clase] : 'Todavía no tienes un personaje',
      ruta: clase ? `${RUTA_CLASE[clase]}. Abres conversaciones para conseguir tus primeros clientes.` : '',
      rarezaClase: cartaClase?.rareza.nombre ?? '',
      frecuenciaClase: clase && cartaClase
        ? `Sólo el ${formatoPorcentaje.format(cartaClase.porcentaje)} % del Imperio de muestra tiene registrada la clase ${NOMBRE_CLASE[clase]}.` : '',
      personalidad: personalidad.nombre,
      frasePersonalidad: personalidad.frase,
      rarezaPersonalidad: personalidad.rareza.nombre,
      frecuenciaPersonalidad: `El ${formatoPorcentaje.format(personalidad.porcentaje)} % del Imperio de muestra tiene tu personalidad.`,
    },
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
  const compartir = accion('compartir');
  const estadoCompartir = region('estado-compartir');
  const enlaceCompartir = raiz.querySelector<HTMLInputElement>('[data-region="enlace-compartir"]');
  const cartaClase = raiz.querySelector<HTMLElement>('[data-tarjeta="personaje"]');
  const cartaPersonalidad = raiz.querySelector<HTMLElement>('[data-tarjeta="personalidad"]');
  const detalleClase = region('detalle-clase');
  const anterior = accion('anterior');
  const siguiente = accion('siguiente');
  const pausa = accion('pausa');
  const repetir = accion('repetir');
  const saltar = accion('ir-final');
  if (!avance || !anuncio || !controles || !textoPausa || !anterior || !siguiente || !pausa || !repetir || !saltar
    || !compartir || !estadoCompartir || !enlaceCompartir || !cartaClase || !cartaPersonalidad || !detalleClase
    || tarjetas.length < 2 || tramos.length !== tarjetas.length) return;

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  const final = tarjetas.length - 1;
  let actual = 0;
  let pausadoPorUsuario = false;
  let fotograma = 0;
  let transcurrido = 0;
  let inicio = 0;

  let personalidad = '';
  let compartiendo = false;

  suscribirEstado((estado) => {
    const datos = cifrasWrapped(estado);
    personalidad = datos.textos.personalidad;
    cartaClase.dataset['clase'] = datos.clase ?? 'sin-clase';
    detalleClase.hidden = !datos.clase;
    cartaPersonalidad.dataset['personalidad'] = datos.personalidadId;
    cartaPersonalidad.dataset['rareza'] = datos.rarezaPersonalidadId;
    tarjetas[final]!.dataset['personalidad'] = datos.personalidadId;
    for (const cifra of cifras) {
      const clave = cifra.dataset['cifra'] as keyof typeof datos.textos;
      cifra.textContent = datos.textos[clave];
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
  compartir.addEventListener('click', async () => {
    if (compartiendo) return;
    compartiendo = true;
    compartir.setAttribute('aria-busy', 'true');
    estadoCompartir.textContent = '';
    enlaceCompartir.hidden = true;
    const url = new URL(rutas.wrapped(), window.location.origin).href;
    try {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: TITULO_COMPARTIR, text: `Soy ${personalidad} en el Imperio. ${INVITACION_WRAPPED}`, url,
          });
          return;
        } catch (error) {
          if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        estadoCompartir.textContent = 'Enlace copiado';
      } catch {
        enlaceCompartir.value = url;
        enlaceCompartir.hidden = false;
        estadoCompartir.textContent = 'Copia el enlace para compartir.';
        if (actual === final && document.activeElement === compartir) {
          enlaceCompartir.focus();
          enlaceCompartir.select();
        }
      }
    } finally {
      compartiendo = false;
      compartir.removeAttribute('aria-busy');
    }
  });
  enlaceCompartir.addEventListener('focus', () => enlaceCompartir.select());

  tarjetas.forEach((tarjeta) => tarjeta.addEventListener('click', (evento) => {
    if (!(evento.target instanceof Element) || evento.target.closest('a, button, input') || window.getSelection()?.toString()) return;
    const { left, width } = tarjeta.getBoundingClientRect();
    mostrar(actual + (evento.clientX < left + width / 2 ? -1 : 1), true);
  }));

  document.addEventListener('keydown', (evento) => {
    const objetivo = evento.target;
    if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey
      || !(objetivo instanceof HTMLElement) || (objetivo !== document.body && objetivo !== raiz.parentElement && !raiz.contains(objetivo))
      || objetivo.closest('input') || document.querySelector('dialog[open], [popover]:popover-open')) return;

    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowRight') {
      evento.preventDefault();
      mostrar(actual + (evento.key === 'ArrowLeft' ? -1 : 1), true);
    } else if (evento.key === ' ' && !objetivo.closest('a, [data-action="repetir"], [data-action="compartir"]')) {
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
  avance.hidden = controles.hidden = repetir.hidden = compartir.hidden = false;
  raiz.setAttribute('aria-roledescription', 'carrusel');
  raiz.dataset['montado'] = 'true';
}
