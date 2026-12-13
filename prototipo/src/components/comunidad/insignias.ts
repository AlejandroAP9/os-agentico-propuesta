/**
 * Insignias que se muestran en Mi perfil. LOCAL (Opus · pantallas C): el contrato sólo trae IDs en
 * `Miembro.insignias`. Cada insignia sale de un jefe del plan: se gana al vencerlo. Pedido a coordinación/Sol:
 * un tipo `Insignia` en el contrato, si se quiere compartir con otras pantallas.
 */
import type { Id, Plan } from '../../domain/contratos';
import { IDS } from '../../domain/manifiesto';

export interface Insignia { id: Id; titulo: string; detalle: string; jefeId: Id }

export function insigniasDelPlan(plan: Plan): Insignia[] {
  return plan.jefes
    .filter((j) => j.estado === 'vencido' || j.recompensas.some((r) => r.tipo === 'insignia') || j.id === IDS.jefe)
    .map((j) => {
      const r = j.recompensas.find((x) => x.tipo === 'insignia');
      return {
        id: r?.id ?? `ins-${j.id}`,
        titulo: r?.titulo ?? j.nombre,
        detalle: `Venciste al jefe «${j.nombre}», semana ${j.semana}.`,
        jefeId: j.id,
      };
    });
}
