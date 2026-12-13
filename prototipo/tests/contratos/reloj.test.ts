import { expect, it } from 'vitest';
import { sesion } from '../../src/data/catalogo';
import { ESCENARIOS } from '../../src/domain/contratos';
import { hora, relativo } from '../../src/domain/formato';
import { abreSala, ahoraDemo, momentoSesion } from '../../src/domain/reloj';

const soporte = sesion('s1')!;

it('sitúa Soporte en vivo en curso por defecto y próxima sólo antes de la sesión', () => {
  expect(ahoraDemo()).toBe(ahoraDemo('normal'));
  for (const escenario of ESCENARIOS) {
    const ahora = ahoraDemo(escenario);
    const vivo = escenario !== 'antes-del-vivo';
    expect(hora(ahora)).toBe(vivo ? '19:10' : '18:40');
    expect(momentoSesion(soporte, ahora)).toBe(vivo ? 'en-vivo' : 'proxima');
    if (!vivo) expect(relativo(soporte.inicio, ahora)).toBe('en 20 min');
  }
});

it('abre la sala antes del inicio y clasifica inicio y fin sin depender del ID', () => {
  const otra = { ...soporte, id: 'otra' };
  const apertura = abreSala(otra);
  expect(hora(apertura)).toBe('18:50');
  expect(Date.parse(otra.inicio) - Date.parse(apertura)).toBe(600_000);
  expect(momentoSesion(otra, apertura)).toBe('proxima');
  expect(momentoSesion(otra, otra.inicio)).toBe('en-vivo');
  expect(momentoSesion(otra, otra.fin)).toBe('pasada');
});
