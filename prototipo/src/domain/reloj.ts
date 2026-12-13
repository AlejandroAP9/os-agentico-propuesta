import type { Escenario, Sesion } from './contratos';
import { AHORA_DEMO } from './manifiesto';

export type MomentoSesion = 'en-vivo' | 'proxima' | 'pasada';

export function ahoraDemo(escenario: Escenario = 'normal'): string {
  return escenario === 'antes-del-vivo' ? '2026-12-14T18:40:00-03:00' : AHORA_DEMO;
}

export function momentoSesion(sesion: Sesion, ahora: string): MomentoSesion {
  const instante = Date.parse(ahora);
  if (instante < Date.parse(sesion.inicio)) return 'proxima';
  return instante < Date.parse(sesion.fin) ? 'en-vivo' : 'pasada';
}

export function abreSala(sesion: Sesion): string {
  return new Date(Date.parse(sesion.inicio) - 10 * 60_000).toISOString();
}
