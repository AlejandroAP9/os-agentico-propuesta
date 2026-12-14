/**
 * Resúmenes ficticios para la vista Historial del Roadmap. El tipo y los datos son locales a esta vista.
 */
import type { Plan } from '../../domain/contratos';

export interface PlanResumen {
  id: string;
  titulo: string;
  clase: Plan['clase'];
  inicio: string;
  fin: string;
  plazoTerminado: boolean;
  misionesHechas: number;
  misiones: number;
  jefesVencidos: number;
}

export const historialPlanes: PlanResumen[] = [
  {
    id: 'r0b', titulo: 'Ordenar mi oferta de automatización para pymes', clase: 'mercenario',
    inicio: '2026-11-03T00:00:00-03:00', fin: '2026-11-30T23:59:00-03:00', plazoTerminado: true,
    misionesHechas: 7, misiones: 12, jefesVencidos: 2,
  },
  {
    id: 'r0a', titulo: 'Armar mi primer flujo en n8n de punta a punta', clase: 'aprendiz',
    inicio: '2026-10-06T00:00:00-03:00', fin: '2026-11-02T23:59:00-03:00', plazoTerminado: true,
    misionesHechas: 12, misiones: 12, jefesVencidos: 4,
  },
];
