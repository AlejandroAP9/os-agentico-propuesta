import { otraIdentidad, yo } from '../data/miembros';
import { plan } from '../data/roadmap';
import type { EstadoDemo } from '../domain/contratos';
import { puntos } from '../domain/formato';
import { totales } from '../domain/progreso';
import { estadoInicial, suscribirEstado } from './estado-demo';

export function progresoMarco(estado: EstadoDemo) {
  const miembro = estado.miembroId === otraIdentidad.id ? otraIdentidad : yo;
  const inicial = totales(plan, estadoInicial(miembro.id)).xpTotal;
  const ganados = Math.max(0, totales(plan, estado).xpTotal - inicial);
  const meta = miembro.puntos + miembro.puntosParaSiguienteNivel;
  const faltan = Math.max(0, miembro.puntosParaSiguienteNivel - ganados);
  const siguiente = miembro.nivel + 1;
  return {
    miembro,
    nivel: faltan ? `Nivel ${miembro.nivel}, ${miembro.nombreNivel}` : `Nivel ${siguiente}`,
    meta: faltan ? `Faltan ${puntos(faltan)} para el nivel ${siguiente}` : `Alcanzaste el nivel ${siguiente}`,
    porcentaje: (meta - faltan) / meta * 100,
  };
}

export function montarProgresoMarco(raiz: ParentNode) {
  const nombre = raiz.querySelector('[data-progreso-nombre]');
  const nivel = raiz.querySelector('[data-progreso-nivel]');
  const meta = raiz.querySelector('[data-progreso-meta]');
  const barra = raiz.querySelector<HTMLElement>('[data-progreso-barra]');
  const avatares = raiz.querySelectorAll<HTMLElement>('[data-avatar-demo]');
  suscribirEstado((estado) => {
    const progreso = progresoMarco(estado);
    if (nombre) nombre.textContent = progreso.miembro.nombre;
    if (nivel) nivel.textContent = progreso.nivel;
    if (meta) meta.textContent = progreso.meta;
    if (barra) barra.style.width = `${progreso.porcentaje}%`;
    for (const avatar of avatares) avatar.hidden = avatar.dataset['avatarDemo'] !== progreso.miembro.id;
  });
}
