import { AHORA_DEMO, ZONA } from './manifiesto';

const numero = new Intl.NumberFormat('es-CL', { useGrouping: 'always' });
const fecha = new Intl.DateTimeFormat('es-CL', {
  timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'short',
});
const reloj = new Intl.DateTimeFormat('es-CL', {
  timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const diaYMes = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'UTC', day: 'numeric', month: 'short',
});

export const miles = (n: number) => numero.format(n);
export const puntos = (n: number) => `${miles(n)} pts`;
export const xp = (n: number) => `${n < 0 ? '' : '+'}${miles(n)} XP`;
export const puesto = (n: number) => `${miles(n)}.º`;
/** «Nivel 6, Comandante». El nivel 1 de Imperio no tiene nombre: se escribe «Nivel 1», sin coma colgando. */
export const textoNivel = (nivel: number, nombre: string) => (nombre ? `Nivel ${nivel}, ${nombre}` : `Nivel ${nivel}`);
/** Igual, sin la palabra «Nivel», para celdas que ya dicen «Nivel» en su rótulo: «6, Comandante» o «1». */
export const nivelCorto = (nivel: number, nombre: string) => (nombre ? `${nivel}, ${nombre}` : String(nivel));

const comoFecha = (iso: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00Z` : iso);

export function fechaCorta(iso: string): string {
  const partes = fecha.formatToParts(comoFecha(iso));
  return ['weekday', 'day', 'month']
    .map((tipo) => partes.find(({ type }) => type === tipo)?.value.replace(/\.$/, ''))
    .join(' ');
}

export const hora = (iso: string) => reloj.format(comoFecha(iso));
export const fechaHora = (iso: string) => `${fechaCorta(iso)}, ${hora(iso)}`;

export function relativo(iso: string, ahora = AHORA_DEMO): string {
  const diferencia = (comoFecha(iso).getTime() - comoFecha(ahora).getTime()) / 60_000;
  const minutos = Math.floor(Math.abs(diferencia));
  if (minutos >= 24 * 60) return fechaCorta(iso);
  if (minutos === 0) return 'ahora';
  const lapso = minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h`;
  return diferencia > 0 ? `en ${lapso}` : `hace ${lapso}`;
}

export function duracion(min: number): string {
  if (min < 60) return `${min} min`;
  const resto = min % 60;
  return `${Math.floor(min / 60)} h${resto ? ` ${resto} min` : ''}`;
}

export function rangoSemana(semanaIso: string): string {
  const partes = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/.exec(semanaIso);
  if (!partes) return '';

  // El 4 de enero siempre pertenece a la primera semana ISO.
  const anio = Number(partes[1]);
  const lunes = new Date(0);
  lunes.setUTCFullYear(anio, 0, 4);
  lunes.setUTCDate(lunes.getUTCDate() - (lunes.getUTCDay() + 6) % 7 + 7 * (Number(partes[2]) - 1));
  const domingo = new Date(lunes);
  domingo.setUTCDate(lunes.getUTCDate() + 6);
  const jueves = new Date(lunes);
  jueves.setUTCDate(lunes.getUTCDate() + 3);
  if (jueves.getUTCFullYear() !== anio) return '';

  const extremo = (dia: Date) => diaYMes.formatToParts(dia)
    .filter(({ type }) => type === 'day' || type === 'month')
    .map(({ value }) => value.replace(/\.$/, ''))
    .join(' ');
  const inicio = lunes.getUTCMonth() === domingo.getUTCMonth() ? lunes.getUTCDate() : extremo(lunes);
  return `${inicio} al ${extremo(domingo)}`;
}
