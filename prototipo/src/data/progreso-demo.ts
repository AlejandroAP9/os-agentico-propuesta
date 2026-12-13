import type { EstadoDemo, Id } from '../domain/contratos';
import { IDS } from '../domain/manifiesto';
import { plan } from './roadmap';

export function estadoInicial(miembroId: Id): EstadoDemo {
  const misiones = miembroId === IDS.yo ? plan.misiones : [];
  const jefes = miembroId === IDS.yo ? plan.jefes : [];
  return {
    miembroId, guardados: [],
    misionesHechas: misiones.filter(({ estado }) => estado === 'hecha').map(({ id }) => id),
    pasosHechos: misiones.flatMap(({ pasos }) => pasos.filter(({ hecho }) => hecho).map(({ id }) => id)),
    golpesDados: jefes.flatMap(({ golpes }) => golpes.filter(({ estado }) => estado === 'dado')
      .map(({ id, evidencia }) => ({ golpeId: id, evidencia: evidencia ?? '' }))),
    xpGanada: 0, wrappedCerrado: false, primerosPasos: [],
  };
}

export function completarGolpesDeDemo(estado: EstadoDemo, iniciales: EstadoDemo['golpesDados']): EstadoDemo {
  if (estado.miembroId !== IDS.yo) return estado;
  const golpes = new Map(iniciales.map((dado) => [dado.golpeId, dado]));
  for (const dado of estado.golpesDados) golpes.set(dado.golpeId, dado);
  // Las partidas antiguas de Camila podían guardar el final con la cita ya hecha en el catálogo.
  if (golpes.has('g-2-4') && !golpes.has('g-2-3')) golpes.set('g-2-3', { golpeId: 'g-2-3', evidencia: '' });
  return { ...estado, golpesDados: [...golpes.values()] };
}
