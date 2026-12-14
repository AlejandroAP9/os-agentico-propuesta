import { miembros, otraIdentidad, yo } from '../data/miembros';
import { estadoInicial } from '../data/progreso-demo';
import { plan } from '../data/roadmap';
import type { EstadoDemo, Miembro } from './contratos';
import { IDS } from './manifiesto';

export const TITULO_COMPARTIR = 'Mi Wrapped Agéntico 2026';
export const INVITACION_WRAPPED = '¿Y tú? Descubre el tuyo.';

const PERSONALIDADES = {
  inicial: { nombre: 'El Recién Llegado', frase: 'Tienes todo el Imperio por descubrir. Empieza con un paso.' },
  prospectora: { nombre: 'La Prospectora', frase: 'Donde otros dudan, tú abres una conversación.' },
  referente: { nombre: 'La Referencia', frase: 'Cada paso suma. Ya tienes un recorrido que puedes compartir.' },
  explorador: { nombre: 'El Explorador', frase: 'Sigues tu curiosidad hasta encontrar algo que puedes poner a prueba.' },
} as const;

type Actividad = Pick<Miembro, 'puntos' | 'busca'>;
type Misiones = Pick<EstadoDemo, 'misionesHechas' | 'pasosHechos'>;
const misionesDeProspeccion = plan.misiones.filter(({ id }) => id === 'mi-2-1' || id === IDS.misionEnCurso);

export function personalidadDe(actividad: Actividad, progreso?: Misiones) {
  if (actividad.puntos === 0) return 'inicial';
  if (actividad.busca.includes('Primeros clientes') || (progreso && misionesDeProspeccion.some((mision) =>
    progreso.misionesHechas.includes(mision.id) || mision.pasos.some(({ id }) => progreso.pasosHechos.includes(id))))) {
    return 'prospectora';
  }
  return actividad.puntos >= 12_000 ? 'referente' : 'explorador';
}

export function rareza(porcentaje: number) {
  if (porcentaje < 5) return { id: 'legendaria', nombre: 'Legendaria' } as const;
  if (porcentaje < 10) return { id: 'epica', nombre: 'Épica' } as const;
  if (porcentaje < 20) return { id: 'rara', nombre: 'Rara' } as const;
  return { id: 'comun', nombre: 'Común' } as const;
}

const porcentajeDe = (cantidad: number, total: number) => total > 0 ? cantidad / total * 100 : 0;

export function topPorcentaje(puesto: number, total: number): number | null {
  if (!Number.isInteger(puesto) || !Number.isInteger(total) || puesto < 1 || puesto > total) return null;
  return Math.ceil(porcentajeDe(puesto, total));
}

// El catálogo del ranking contiene a los miembros generados y las dos cuentas con historial.
const muestra = [...miembros, yo, otraIdentidad];
export const colectivoWrapped = {
  miembros: muestra.length,
  puntos: muestra.reduce((suma, miembro) => suma + miembro.puntos, 0),
  ciudades: new Set(muestra.flatMap(({ ciudad }) => ciudad ? [ciudad] : [])).size,
};

export function claseRegistrada(miembroId: string, nueva: boolean) {
  return miembroId === yo.id && !nueva ? plan.clase : null;
}

export function cartaDeClase(clase: NonNullable<ReturnType<typeof claseRegistrada>>) {
  const porcentaje = porcentajeDe(muestra.filter(({ id }) => claseRegistrada(id, false) === clase).length, muestra.length);
  return { porcentaje, rareza: rareza(porcentaje) };
}

const progresoCamila = estadoInicial(yo.id);
const personalidadesMuestra = muestra.map((miembro) =>
  personalidadDe(miembro, miembro.id === yo.id ? progresoCamila : undefined));

export function cartaDePersonalidad(actividad: Actividad, progreso?: Misiones) {
  const id = personalidadDe(actividad, progreso);
  const porcentaje = porcentajeDe(personalidadesMuestra.filter((personalidad) => personalidad === id).length, muestra.length);
  return { id, ...PERSONALIDADES[id], porcentaje, rareza: rareza(porcentaje) };
}
