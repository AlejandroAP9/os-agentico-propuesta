/**
 * Proyección de Hoy. El HTML estático ya trae el estado del catálogo; esto sólo lo ajusta al
 * progreso de la identidad activa y monta la isla del hallazgo.
 * - Misión: lo decide sólo `siguienteAccion` vía `vistaDeHoy` (accion.ts) con `pasosHechos` como única fuente de verdad: el paso
 *   pendiente, el jefe si no está vencido, o la misión siguiente tras vencerlo.
 * - Primeros pasos (primera-vez): se marcan con el progreso de la cuenta y los guardados de partidas anteriores.
 * - Vínculo pendiente: si llegaste con «Seguir sin vincular», Hoy lo recuerda con una fila (P14), no con un muro.
 * - Hallazgo: isla `montarHallazgo` (error sólo en esa región y «Reintentar», P24).
 */
import { claveSesion, identidadActual, suscribirEstado } from '../../interactions/estado-demo';
import { duracion, xp } from '../../domain/formato';
import { plan } from '../../data/roadmap';
import { vistaDeHoy } from './accion';
import { adaptador } from '../../interactions/adaptador';
import { montarHallazgo } from '../../interactions/hallazgo';
import type { EstadoDemo } from '../../domain/contratos';
import { almacenSeguro } from '../../domain/almacenamiento.js';

const sesion = almacenSeguro('sessionStorage');

const poner = (raiz: ParentNode, nombre: string, valor: string) => {
  const nodo = raiz.querySelector<HTMLElement>(`[data-region="${nombre}"]`);
  if (nodo && nodo.textContent !== valor) nodo.textContent = valor;
};

function proyectarMision(estado: EstadoDemo, bloque: HTMLElement) {
  const v = vistaDeHoy(plan, estado, { duracion, xp });
  poner(bloque, 'contexto', v.contexto);
  poner(bloque, 'titulo', v.titulo);
  poner(bloque, 'etiqueta', v.etiqueta);
  poner(bloque, 'paso', v.paso);
  poner(bloque, 'falta', v.detalle);
  poner(bloque, 'minutos', v.minutos);
  poner(bloque, 'xp', v.xp);
  const datos = bloque.querySelector<HTMLElement>('[data-region="datos"]');
  if (datos) datos.hidden = !v.minutos;
  const continuar = bloque.querySelector<HTMLAnchorElement>('[data-action="continuar-mision"]');
  if (continuar && continuar.getAttribute('href') !== v.href) continuar.href = v.href;
  const marcas = bloque.querySelector<HTMLElement>('[data-region="marcas"]');
  if (marcas) {
    // Se clonan las marcas existentes para conservar el atributo de estilo con alcance de Astro.
    const modelo = marcas.firstElementChild;
    while (modelo && marcas.children.length < v.marcas.length) marcas.append(modelo.cloneNode());
    while (marcas.children.length > v.marcas.length) marcas.lastElementChild?.remove();
    [...marcas.children].forEach((li, i) => li.classList.toggle('mision__marca--hecha', v.marcas[i] ?? false));
  }
}

function proyectarPrimerosPasos(estado: EstadoDemo, bloque: HTMLElement) {
  const hecho = (id: string) =>
    estado.primerosPasos.includes(id) || (id === 'pp-guardar' && estado.guardados.length > 0);
  const items = [...bloque.querySelectorAll<HTMLElement>('[data-primer-paso]')];
  let cuenta = 0;
  for (const item of items) {
    const listo = hecho(item.dataset['primerPaso'] ?? '');
    if (listo) cuenta += 1;
    item.dataset['hecho'] = String(listo);
    poner(item, 'estado-paso', listo ? 'Hecho' : 'Pendiente');
  }
  poner(
    bloque,
    'cuenta',
    cuenta === items.length
      ? 'Listo, hiciste los tres primeros pasos.'
      : `${cuenta} de ${items.length} hechos. Se marcan solos cuando los haces.`,
  );
}

function recordarVinculo(bloque: HTMLElement) {
  const clave = claveSesion(identidadActual(), 'vinculo-pendiente');
  if (new URLSearchParams(location.search).get('vinculo') === 'pendiente') sesion.setItem(clave, '1');
  const fila = bloque.querySelector<HTMLElement>('[data-region="vinculo-pendiente"]');
  if (fila) fila.hidden = sesion.getItem(clave) !== '1';
}

export function montarHoy() {
  const mision = document.querySelector<HTMLElement>('[data-hoy-mision]');
  const primeros = document.querySelector<HTMLElement>('[data-hoy-primeros-pasos]');
  if (primeros) recordarVinculo(primeros);

  suscribirEstado((estado) => {
    if (mision) proyectarMision(estado, mision);
    if (primeros) proyectarPrimerosPasos(estado, primeros);
  });

  const hallazgo = document.querySelector<HTMLElement>('[data-hoy-hallazgo]');
  // La isla gestiona el fallo y el reintento de la región (P24).
  if (hallazgo) montarHallazgo(hallazgo, adaptador);
}
