/**
 * Ayudas de presentación para Buscar, Fuente, Conversación y Mis cosas. Dueño: Opus · pantallas B.
 * Sólo texto de interfaz: el formato de fechas y cifras viene de src/domain/formato.ts (Sol).
 */
import type { Fuente, TipoFuente } from '../../domain/contratos';
import { duracion, fechaCorta } from '../../domain/formato';
import { miembro } from '../../data/catalogo';
import { ICONOS } from '../ui/iconos';

export const TIPOS: TipoFuente[] = ['clase', 'video', 'post', 'comentario'];

export const NOMBRE_TIPO: Record<TipoFuente, string> = {
  post: 'Post', comentario: 'Comentario', clase: 'Clase', video: 'Video',
};

export const PLURAL_TIPO: Record<TipoFuente, string> = {
  post: 'Posts', comentario: 'Comentarios', clase: 'Clases', video: 'Videos',
};

/** El ícono de cada tipo tiene el mismo nombre que el tipo en Icono.astro. */
export const ICONO_TIPO = { post: 'post', comentario: 'comentario', clase: 'clase', video: 'video' } as const;

export const autorDe = (f: Fuente) => miembro(f.autorId);

/** «Video de 34 min», «Clase de 1 h 10 min», «Post». */
export function tipoYDuracion(f: Fuente): string {
  return f.duracionMin ? `${NOMBRE_TIPO[f.tipo]} de ${duracion(f.duracionMin)}` : NOMBRE_TIPO[f.tipo];
}

/** Una línea de contexto sin separadores decorativos: «Video de 34 min, de María José, jue 11 dic». */
export function metaFuente(f: Fuente, { conAutor = true } = {}): string {
  const partes = [tipoYDuracion(f)];
  const autor = conAutor ? autorDe(f) : undefined;
  if (autor) partes.push(`de ${autor.nombre}`);
  partes.push(fechaCorta(f.fecha));
  return partes.join(', ');
}

/** Primer párrafo útil para un extracto, por si una fuente viniera sin extracto. */
export const extractoDe = (f: Fuente) => f.extracto || f.cuerpo[0] || '';

/**
 * Ícono del set como `url(data:…)` para una máscara CSS. Sirve donde la isla reescribe el texto del elemento
 * (la fila «Preguntarle a BenjaBot», el error del turno, las fuentes que llegan en vivo) y no puede llevar un <svg>.
 */
export function mascara(nombre: keyof typeof ICONOS): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
