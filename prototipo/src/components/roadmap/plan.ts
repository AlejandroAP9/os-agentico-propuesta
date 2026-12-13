/**
 * Cálculos de presentación del Roadmap (Opus · pantallas C). Sólo derivan del Plan del catálogo; no guardan nada.
 */
import type { Jefe, Mision, PasoMision, Plan } from '../../domain/contratos';
import { duracion, fechaCorta } from '../../domain/formato';
import guerrero from '../../assets/arte/warrior.png';
import ninja from '../../assets/arte/ninja.png';
import mago from '../../assets/arte/wizard.png';
import dragon from '../../assets/arte/dragon.png';

export const SEMANAS = [1, 2, 3, 4] as const;
export type NumeroSemana = (typeof SEMANAS)[number];

export const ARTE_CLASE = { guerrero, ninja, mago, dragon } as const;
export const NOMBRE_CLASE: Record<Plan['clase'], string> = {
  guerrero: 'Guerrero', ninja: 'Ninja', mago: 'Mago', dragon: 'Dragón',
};
export const ALT_CLASE: Record<Plan['clase'], string> = {
  guerrero: 'Ilustración de la clase Guerrero: una figura con armadura frente a una fortaleza.',
  ninja: 'Ilustración de la clase Ninja: una figura encapuchada sobre los tejados de una ciudad.',
  mago: 'Ilustración de la clase Mago: una figura con capa y bastón que levanta ondas de luz bajo dos lunas.',
  dragon: 'Ilustración de la clase Dragón: una figura frente a una ciudad con un dragón enroscado en la torre.',
};

export const VISTAS = ['mision', 'jefe', 'ficha', 'historial'] as const;

const DIA = 24 * 60 * 60 * 1000;

/** Lunes y domingo de la semana n del plan, como ISO (el plan empieza un lunes). */
export function limitesSemana(plan: Plan, n: number) {
  const inicio = new Date(new Date(plan.inicio).getTime() + (n - 1) * 7 * DIA);
  const fin = new Date(inicio.getTime() + 6 * DIA);
  return { desde: inicio.toISOString(), hasta: fin.toISOString() };
}

export function rangoTexto(desdeIso: string, hastaIso: string) {
  return `del ${fechaCorta(desdeIso)} al ${fechaCorta(hastaIso)}`;
}

export const misionesDeSemana = (plan: Plan, n: number) => plan.misiones.filter((m) => m.semana === n);
export const jefeDeSemana = (plan: Plan, n: number): Jefe | undefined => plan.jefes.find((j) => j.semana === n);

/** La misión que se retoma: la primera en curso; si no hay, la primera pendiente de la semana actual. */
export function misionActual(plan: Plan): Mision | undefined {
  return plan.misiones.find((m) => m.estado === 'en_curso')
    ?? misionesDeSemana(plan, plan.semanaActual).find((m) => m.estado === 'pendiente')
    ?? plan.misiones.find((m) => m.estado === 'pendiente');
}

export function pasoActual(m: Mision): { paso: PasoMision; indice: number } | undefined {
  const indice = m.pasos.findIndex((p) => !p.hecho);
  return indice === -1 ? undefined : { paso: m.pasos[indice]!, indice };
}

export const sumaMinutos = (ms: Mision[]) => ms.reduce((t, m) => t + m.minutos, 0);

/** «4 h 30 min de 10 h disponibles». */
export function presupuestoTexto(plan: Plan, ms: Mision[]) {
  return `${duracion(sumaMinutos(ms))} de ${duracion(plan.minutosSemana)} disponibles`;
}

export type EstadoPlan = 'en_curso' | 'completado' | 'plazo_terminado';
/** Fin de plazo y logro son estados distintos (N4 de la auditoría). */
export function estadoPlan(p: { plazoTerminado: boolean; hechas: number; total: number }): EstadoPlan {
  if (p.total > 0 && p.hechas === p.total) return 'completado';
  return p.plazoTerminado ? 'plazo_terminado' : 'en_curso';
}

export function textoEstadoPlan(estado: EstadoPlan, hechas: number, total: number, semana?: number) {
  if (estado === 'completado') return `Completaste el plan: ${hechas} de ${total} misiones`;
  if (estado === 'plazo_terminado') return `Terminó el plazo: completaste ${hechas} de ${total} misiones`;
  return `Semana ${semana ?? 1} de 4, en curso`;
}

export const rutaPaso = (pasoId: string) => `#${pasoId}`;
