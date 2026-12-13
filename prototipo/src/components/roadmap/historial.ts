/**
 * Historial de planes. Tipo y datos LOCALES (Opus · pantallas C): el contrato no trae una lista de planes pasados.
 * Pedido a coordinación/Sol: si se agrega `PlanResumen` al contrato y `historialPlanes` al catálogo, esto se borra.
 * Todo es ficticio.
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
    id: 'r0b', titulo: 'Ordenar mi oferta de automatización para pymes', clase: 'guerrero',
    inicio: '2026-11-03T00:00:00-03:00', fin: '2026-11-30T23:59:00-03:00', plazoTerminado: true,
    misionesHechas: 7, misiones: 12, jefesVencidos: 2,
  },
  {
    id: 'r0a', titulo: 'Armar mi primer flujo en n8n de punta a punta', clase: 'ninja',
    inicio: '2026-10-06T00:00:00-03:00', fin: '2026-11-02T23:59:00-03:00', plazoTerminado: true,
    misionesHechas: 12, misiones: 12, jefesVencidos: 4,
  },
];
