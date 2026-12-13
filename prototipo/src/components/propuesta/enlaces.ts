/** Utilidades de enlace de la propuesta. */
import type { Escenario } from '../../domain/contratos';

/** Agrega `escenario=` a una ruta del manifiesto, respetando la consulta que ya traiga. */
export function conEscenario(ruta: string, escenario: Escenario): string {
  const [base, hash] = ruta.split('#') as [string, string | undefined];
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}escenario=${escenario}${hash ? `#${hash}` : ''}`;
}

/** Repositorio público con el código de la propuesta y su verificación. */
export const REPOSITORIO = 'https://github.com/AlejandroAP9/os-agentico-propuesta';

/** Página «Antes y después»: cada pantalla del OS actual junto a la de la propuesta. */
export const ANTES_Y_DESPUES = '/antes-y-despues/';

/** Páginas de la propuesta, en el orden en que se leen. `n` es el número del entregable del concurso. */
export type ClavePagina =
  | 'portada'
  | 'mapa'
  | 'navegacion'
  | 'entrada'
  | 'pantallas'
  | 'que-resolvi'
  | 'ficha-tecnica'
  | 'evaluar'
  | 'antes-y-despues'
  | 'por-que-asi'
  | 'sistema';
