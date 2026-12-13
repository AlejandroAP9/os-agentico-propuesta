import type { EstadoDemo, Golpe, Jefe, Mision, PasoMision, Plan } from './contratos';

export type SiguienteAccion =
  | { tipo: 'paso'; mision: Mision; paso: PasoMision; minutosPaso: number; indice: number; total: number }
  | { tipo: 'jefe'; jefe: Jefe; golpe: Golpe }
  | { tipo: 'recompensa'; mision: Mision }
  | { tipo: 'nada' };

type PasoPendiente = Extract<SiguienteAccion, { tipo: 'paso' }>;

export interface TotalesProgreso {
  misionesHechas: number;
  xpMisiones: number;
  xpJefe: number;
  xpTotal: number;
}

export function proyectarJefe(jefe: Jefe, estado: EstadoDemo): Jefe {
  const golpes = jefe.golpes.map<Golpe>((golpe) => {
    const dado = estado.golpesDados.find(({ golpeId }) => golpeId === golpe.id);
    const { evidencia: _evidencia, ...definicion } = golpe;
    return dado
      ? { ...definicion, estado: 'dado', evidencia: dado.evidencia }
      : { ...definicion, estado: 'pendiente' };
  });
  const vencido = golpes.length > 0 && golpes.every((golpe) => golpe.estado === 'dado');
  const vida = Math.max(0, jefe.vidaMax - golpes.reduce((danio, golpe) =>
    danio + (golpe.estado === 'dado' ? golpe.dano : 0), 0));
  return {
    ...jefe, golpes, vida,
    estado: vencido ? 'vencido' : jefe.estado === 'bloqueado' ? 'bloqueado' :
      vida < jefe.vidaMax ? 'herido' : 'disponible',
    recompensas: vencido ? jefe.recompensas.filter(({ ruta }) => /^\/(?!\/)/.test(ruta)) : [],
  };
}

export function xpDeJefe(jefe: Jefe, progreso: Jefe): number {
  if (progreso.estado !== 'vencido') return 0;
  return jefe.recompensas.reduce((suma, premio) => suma + (premio.tipo === 'xp' ? premio.cantidad ?? 0 : 0), 0);
}

function siguientePaso(mision: Mision, estado: EstadoDemo): PasoPendiente | undefined {
  const total = mision.pasos.length;
  const posicion = mision.pasos.findIndex(({ id }) => !estado.pasosHechos.includes(id));
  const paso = mision.pasos[posicion];
  if (!paso) return;
  return {
    tipo: 'paso', mision, paso, minutosPaso: paso.minutos ?? Math.ceil(mision.minutos / total),
    indice: posicion + 1, total,
  };
}

export function siguienteAccion(plan: Plan, estado: EstadoDemo): SiguienteAccion {
  const pendiente = (mision: Mision) => !estado.misionesHechas.includes(mision.id);
  const jefeSemana = plan.jefes.find(({ semana }) => semana === plan.semanaActual);
  const jefe = jefeSemana && proyectarJefe(jefeSemana, estado);

  if (jefe?.estado === 'vencido') {
    const recompensa = jefe.recompensas.find(({ tipo }) => tipo === 'mision');
    const mision = plan.misiones.find((m) => m.id === recompensa?.id && pendiente(m));
    if (mision) {
      if (mision.pasos.some(({ id }) => estado.pasosHechos.includes(id))) {
        const paso = siguientePaso(mision, estado);
        if (paso) return paso;
      }
      return { tipo: 'recompensa', mision };
    }
  }

  const misiones = plan.misiones.filter((m) => m.semana === plan.semanaActual && pendiente(m));
  let primerPaso: PasoPendiente | undefined;
  for (const mision of misiones) {
    const paso = siguientePaso(mision, estado);
    if (!paso) continue;
    if (mision.pasos.some(({ id }) => estado.pasosHechos.includes(id))) return paso;
    primerPaso ??= paso;
  }
  if (primerPaso) return primerPaso;

  if (jefe?.estado === 'disponible' || jefe?.estado === 'herido') {
    const pendientes = jefe.golpes.filter(({ estado }) => estado === 'pendiente');
    const golpe = pendientes.find(({ final }) => !final) ?? pendientes[0];
    if (golpe) return { tipo: 'jefe', jefe, golpe };
  }
  return { tipo: 'nada' };
}

export function totales(plan: Plan, estado: EstadoDemo): TotalesProgreso {
  const misiones = plan.misiones.filter(({ id }) => estado.misionesHechas.includes(id));
  const xpMisiones = misiones.reduce((suma, { xp }) => suma + xp, 0);
  const xpJefe = plan.jefes.reduce((suma, jefe) => suma + xpDeJefe(jefe, proyectarJefe(jefe, estado)), 0);
  return { misionesHechas: misiones.length, xpMisiones, xpJefe, xpTotal: xpMisiones + xpJefe };
}
