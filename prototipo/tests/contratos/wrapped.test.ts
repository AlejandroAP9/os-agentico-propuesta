import { expect, it } from 'vitest';
import { miembros, otraIdentidad, yo } from '../../src/data/miembros';
import { plan } from '../../src/data/roadmap';
import { IDS } from '../../src/domain/manifiesto';
import {
  cartaDeClase, cartaDePersonalidad, claseRegistrada, colectivoWrapped, personalidadDe, rareza, topPorcentaje,
} from '../../src/domain/wrapped';
import { aplicarGolpe, estadoInicial } from '../../src/interactions/estado-demo';
import { cifrasWrapped } from '../../src/interactions/wrapped';

const muestra = [...miembros, yo, otraIdentidad];

it.each([
  [0, 'Legendaria'], [4.99, 'Legendaria'], [5, 'Épica'], [9.99, 'Épica'],
  [10, 'Rara'], [19.99, 'Rara'], [20, 'Común'], [100, 'Común'],
])('asigna la rareza correspondiente al %s por ciento', (porcentaje, nombre) => {
  expect(rareza(porcentaje).nombre).toBe(nombre);
});

it('calcula el retrato colectivo y la frecuencia de clase con los perfiles de muestra', () => {
  expect(colectivoWrapped).toEqual({
    miembros: muestra.length,
    puntos: muestra.reduce((total, { puntos }) => total + puntos, 0),
    ciudades: new Set(muestra.map(({ ciudad }) => ciudad).filter(Boolean)).size,
  });
  expect(claseRegistrada(yo.id, false)).toBe(plan.clase);
  expect(claseRegistrada(otraIdentidad.id, false)).toBeNull();
  expect(claseRegistrada(yo.id, true)).toBeNull();

  const clase = cartaDeClase(plan.clase);
  expect(clase.porcentaje).toBeCloseTo(100 / muestra.length);
  expect(clase.porcentaje).toBeGreaterThan(0);
  expect(clase.porcentaje).toBeLessThanOrEqual(100);
  expect(clase.rareza).toEqual(rareza(clase.porcentaje));
});

it('distingue a Camila, Tomás y Cuenta nueva y aplica la misma regla a la muestra', () => {
  const camila = estadoInicial(yo.id);
  const tomas = estadoInicial(otraIdentidad.id);
  const nueva = { puntos: 0, busca: [] };
  expect(cartaDePersonalidad(yo, camila).nombre).toBe('La Prospectora');
  expect(cartaDePersonalidad(otraIdentidad, tomas).nombre).toBe('El Explorador');
  expect(cartaDePersonalidad(nueva).nombre).toBe('El Recién Llegado');
  expect(personalidadDe({ puntos: yo.puntos, busca: [] }, camila)).toBe('prospectora');
  expect(personalidadDe({ puntos: 12_000, busca: [] })).toBe('referente');

  for (const perfil of [...muestra, nueva]) {
    const progreso = perfil === yo ? camila : undefined;
    const carta = cartaDePersonalidad(perfil, progreso);
    const coincidencias = muestra.filter((miembro) => personalidadDe(miembro, miembro === yo ? camila : undefined) === carta.id);
    expect(carta.porcentaje).toBeCloseTo(coincidencias.length * 100 / muestra.length);
    expect(carta.porcentaje).toBeGreaterThanOrEqual(0);
    expect(carta.porcentaje).toBeLessThanOrEqual(100);
    expect(carta.rareza).toEqual(rareza(carta.porcentaje));
  }
});

it('calcula el Top % a partir del puesto y el total del ranking', () => {
  const total = muestra.length;
  expect(topPorcentaje(1, total)).toBe(1);
  expect(topPorcentaje(yo.puesto30d, total)).toBe(43);
  expect(topPorcentaje(otraIdentidad.puesto30d, total)).toBe(87);
  expect(topPorcentaje(total, total)).toBe(100);
  expect(topPorcentaje(0, total)).toBeNull();
  expect(topPorcentaje(total + 1, total)).toBeNull();
  expect(topPorcentaje(1, 0)).toBeNull();
});

it('proyecta el progreso, la racha y el puesto de la identidad activa en Wrapped', () => {
  const camila = estadoInicial(IDS.yo);
  const tomas = estadoInicial(IDS.otraIdentidad);
  expect(cifrasWrapped(camila).textos).toMatchObject({
    puntos: '4.870 pts', numeroNivel: '6', jefes: '1', racha: '6', top: 'Top 43 %',
    clase: 'Mercenario', ruta: 'Agencia. Abres conversaciones para conseguir tus primeros clientes.', personalidad: 'La Prospectora',
  });
  expect(cifrasWrapped(tomas).textos).toMatchObject({
    nombre: 'Tomás Riquelme', puntos: '860 pts', nivel: 'Nivel 3, Recluta', numeroNivel: '3',
    misiones: '0', jefes: '0', racha: '0', mejorRacha: '3', top: 'Top 87 %', personalidad: 'El Explorador',
  });

  const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
  const vencido = jefe.golpes.filter(({ estado }) => estado !== 'dado').reduce((estado, golpe) => {
    const evidencia = golpe.final
      ? { problema: 'Revisan las solicitudes a mano.', acuerdo: 'Acordamos revisar el volumen de solicitudes.' }
      : 'Evidencia de la práctica.';
    return aplicarGolpe(estado, jefe, golpe.id, evidencia);
  }, camila);
  expect(cifrasWrapped(vencido).textos).toMatchObject({ puntos: '4.990 pts', jefes: '2', racha: '7' });
});
