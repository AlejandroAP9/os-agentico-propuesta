/**
 * Utilidades de Sesiones (Opus · pantallas A). Siempre día y hora absolutos en Santiago, nunca «en 71 horas» (N7).
 * El «ahora» sale de reloj.ts según el escenario: la demo se ve igual siempre.
 */
import type { Sesion } from '../../domain/contratos';
import { AHORA_DEMO, ZONA } from '../../domain/manifiesto';
import { abreSala, ahoraDemo as ahoraDemoSol, momentoSesion } from '../../domain/reloj';
import { duracion, fechaCorta, hora } from '../../domain/formato';

const ms = (iso: string) => new Date(iso).getTime();

/** Los dos relojes que pinta el HTML estático. */
export type Reloj = 'normal' | 'antes-del-vivo';
export const ahoraIso = (reloj: Reloj) => ahoraDemoSol(reloj);
export const ahoraDemo = (reloj: Reloj): number => ms(ahoraDemoSol(reloj));
export const momento = (s: Sesion, reloj: Reloj = 'normal') => momentoSesion(s, ahoraDemoSol(reloj));

/** La sala abre 10 minutos antes del inicio (abreSala de reloj.ts). */
export const aperturaSala = (s: Sesion) => abreSala(s);

export const enVivoCon = (lista: Sesion[], reloj: Reloj) => lista.filter((s) => momento(s, reloj) === 'en-vivo');
export const proximasCon = (lista: Sesion[], reloj: Reloj) =>
  [...lista].filter((s) => momento(s, reloj) === 'proxima').sort((a, b) => a.inicio.localeCompare(b.inicio));

export const minutos = (s: Sesion) => Math.round((ms(s.fin) - ms(s.inicio)) / 60_000);

/** «mié 16 dic, 19:00 a 20:30» */
export const horario = (s: Sesion) => `${fechaCorta(s.inicio)}, ${hora(s.inicio)} a ${hora(s.fin)}`;

/** «hora de Santiago (UTC−3)», con el desfase real de esa fecha. */
export function zonaDe(iso: string) {
  const nombre = new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, timeZoneName: 'shortOffset' })
    .formatToParts(new Date(iso))
    .find((p) => p.type === 'timeZoneName')?.value.replace('GMT', 'UTC').replace('-', '−') ?? '';
  return `hora de Santiago${nombre ? ` (${nombre})` : ''}`;
}

export const duracionDe = (s: Sesion) => duracion(minutos(s));

/** Archivo .ics de la sesión, como enlace data: (no sale nada a ningún servidor). */
export function enlaceCalendario(s: Sesion, url: string) {
  const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escapar = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OS Agentico//Demo//ES', 'BEGIN:VEVENT',
    `UID:${s.id}@os-agentico-demo`, `DTSTAMP:${utc(AHORA_DEMO)}`, `DTSTART:${utc(s.inicio)}`, `DTEND:${utc(s.fin)}`,
    `SUMMARY:${escapar(s.titulo)}`, `DESCRIPTION:${escapar(`${s.descripcion} Con ${s.anfitrion}.`)}`, `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}
