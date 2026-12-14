import { expect, it } from 'vitest';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import { aplicarGolpe, estadoInicial } from '../../src/interactions/estado-demo';
import { cifrasWrapped } from '../../src/interactions/wrapped';

it('proyecta el progreso, la racha y el puesto de la identidad activa en Wrapped', () => {
  const camila = estadoInicial(IDS.yo);
  const tomas = estadoInicial(IDS.otraIdentidad);
  expect(cifrasWrapped(camila)).toMatchObject({ puntos: '4.870 pts', numeroNivel: '6', jefes: '1', racha: '6' });
  expect(cifrasWrapped(tomas)).toMatchObject({
    nombre: 'Tomás Riquelme', puntos: '860 pts', nivel: 'Nivel 3, Recluta', numeroNivel: '3',
    misiones: '0', jefes: '0', racha: '0', mejorRacha: '3', puesto: '434.º',
  });

  const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
  const vencido = jefe.golpes.filter(({ estado }) => estado !== 'dado').reduce((estado, golpe) => {
    const evidencia = golpe.final
      ? { problema: 'Revisan las solicitudes a mano.', acuerdo: 'Acordamos revisar el volumen de solicitudes.' }
      : 'Evidencia de la práctica.';
    return aplicarGolpe(estado, jefe, golpe.id, evidencia);
  }, camila);
  expect(cifrasWrapped(vencido)).toMatchObject({ puntos: '4.990 pts', jefes: '2', racha: '7' });
});
