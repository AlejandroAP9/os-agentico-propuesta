import { puntos, puesto, textoNivel } from '../domain/formato';
import { otraIdentidad, yo } from '../data/miembros';
import { plan } from '../data/roadmap';
import type { EstadoDemo } from '../domain/contratos';
import { totales } from '../domain/progreso';
import { cuentaNueva, estadoInicial, suscribirEstado } from './estado-demo';

export const SIN_PUESTO = 'Aún sin puesto';

export function progresoMarco(estado: EstadoDemo) {
  const cuenta = estado.miembroId === otraIdentidad.id ? otraIdentidad : yo;
  const nueva = cuentaNueva();
  const miembro = nueva ? {
    ...cuenta, nivel: 1 as const, nombreNivel: '', puntos: 0, puntosParaSiguienteNivel: 250, puesto30d: 0,
    insignias: [], racha: { actual: 0, mejor: 0, ultimosDias: cuenta.racha.ultimosDias.map(() => false) },
  } : cuenta;
  const inicial = totales(plan, estadoInicial(miembro.id)).xpTotal;
  const ganados = Math.max(0, totales(plan, estado).xpTotal - inicial);
  const puntosMeta = miembro.puntos + miembro.puntosParaSiguienteNivel;
  const faltan = Math.max(0, miembro.puntosParaSiguienteNivel - ganados);
  const siguiente = miembro.nivel + 1;
  const alcanzado = faltan === 0;
  return {
    miembro, faltan, siguiente, alcanzado, ganados, nueva,
    puesto30d: nueva ? SIN_PUESTO : puesto(miembro.puesto30d),
    puntosActuales: miembro.puntos + ganados,
    puntosMeta,
    nivel: alcanzado ? `Nivel ${siguiente}` : textoNivel(miembro.nivel, miembro.nombreNivel),
    meta: alcanzado ? `Alcanzaste el nivel ${siguiente}` : `Faltan ${puntos(faltan)} para el nivel ${siguiente}`,
    porcentaje: (puntosMeta - faltan) / puntosMeta * 100,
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
