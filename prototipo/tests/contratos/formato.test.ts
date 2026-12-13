import { describe, expect, it } from 'vitest';
import { duracion, fechaCorta, fechaHora, hora, miles, puesto, puntos, rangoSemana, relativo, xp } from '../../src/domain/formato';
import { AHORA_DEMO } from '../../src/domain/manifiesto';

describe('formato de cifras', () => {
  it('agrupa cifras de cuatro dígitos y conserva las unidades', () => {
    expect(miles(18_734)).toBe('18.734');
    expect(miles(1000)).toBe('1.000');
    expect(miles(999)).toBe('999');
    expect(miles(12_345.5)).toBe('12.345,5');
    expect(puntos(4870)).toBe('4.870 pts');
    expect(xp(40)).toBe('+40 XP');
    expect(xp(-40)).toBe('-40 XP');
    expect(xp(0)).toBe('+0 XP');
    expect(puesto(214)).toBe('214.º');
  });

  it('muestra los minutos sólo cuando corresponden', () => {
    expect([0, 59, 60, 90, 120].map(duracion)).toEqual(['0 min', '59 min', '1 h', '1 h 30 min', '2 h']);
  });
});

describe('fechas en Santiago', () => {
  it('convierte instantes según la zona y acepta fechas de calendario', () => {
    expect(fechaCorta('2026-12-14T02:59:00Z')).toBe('dom 13 dic');
    expect(fechaCorta('2026-12-14')).toBe('lun 14 dic');
    expect(fechaHora('2026-12-14T22:00:00Z')).toBe('lun 14 dic, 19:00');
    expect(hora('2026-12-14T03:00:00Z')).toBe('00:00');
    expect(hora('2026-07-14T22:00:00Z')).toBe('18:00');
  });

  it('redondea hacia abajo y usa la fecha desde las 24 horas', () => {
    expect(relativo(AHORA_DEMO)).toBe('ahora');
    expect(relativo('2026-12-14T19:10:59-03:00')).toBe('ahora');
    expect(relativo('2026-12-14T19:09:00-03:00')).toBe('hace 1 min');
    expect(relativo('2026-12-14T20:00:00-03:00')).toBe('en 50 min');
    expect(relativo('2026-12-14T15:11:00-03:00')).toBe('hace 3 h');
    expect(relativo('2026-12-15T19:09:59-03:00')).toBe('en 23 h');
    expect(relativo('2026-12-15T19:10:00-03:00')).toBe('mar 15 dic');
    expect(relativo('2026-12-13T19:10:00-03:00')).toBe('dom 13 dic');
    expect(relativo('2026-12-15T19:15:00-03:00', '2026-12-15T19:10:00-03:00')).toBe('en 5 min');
  });

  it('calcula los límites ISO a través de meses y años', () => {
    expect(rangoSemana('2026-W50')).toBe('7 al 13 dic');
    expect(rangoSemana('2026-W49')).toBe('30 nov al 6 dic');
    expect(rangoSemana('2026-W01')).toBe('29 dic al 4 ene');
    expect(rangoSemana('2026-W53')).toBe('28 dic al 3 ene');
    expect(rangoSemana('2025-W53')).toBe('');
    expect(rangoSemana('2026-W00')).toBe('');
    expect(rangoSemana('W50')).toBe('');
  });
});
