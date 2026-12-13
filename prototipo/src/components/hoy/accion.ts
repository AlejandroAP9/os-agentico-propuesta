/**
 * PUNTO ÚNICO de «qué toca ahora» en Hoy (Opus · pantallas A). Lo usan el HTML inicial (BloqueMision) y la
 * proyección del navegador (hoy.ts). La decisión es de `siguienteAccion` (src/domain/progreso.ts, Sol); aquí sólo
 * se traduce a lo que pinta el bloque: el paso con su tiempo, la misión desbloqueada tras vencer al jefe
 * («Redacta tu propuesta») o el golpe que falta. Nunca manda a un jefe vencido: eso lo garantiza siguienteAccion.
 */
import type { EstadoDemo, Mision, Plan } from '../../domain/contratos';
import { rutas } from '../../domain/manifiesto';
import { siguienteAccion } from '../../domain/progreso';

/** Lo que pinta el bloque de misión, igual en el servidor y en el navegador. */
export interface VistaAccion {
  contexto: string;
  titulo: string;
  etiqueta: string;
  paso: string;
  detalle: string;
  marcas: boolean[];
  minutos: string;
  xp: string;
  href: string;
}

interface Formato {
  duracion: (m: number) => string;
  xp: (n: number) => string;
}

function numeroEnSemana(plan: Plan, mision: Mision) {
  const semana = plan.misiones.filter((m) => m.semana === mision.semana);
  return { numero: semana.findIndex((m) => m.id === mision.id) + 1, total: semana.length };
}

export function vistaDeHoy(plan: Plan, estado: EstadoDemo, formato: Formato): VistaAccion {
  const a = siguienteAccion(plan, estado);
  const hecho = (id: string) => estado.pasosHechos.includes(id);

  if (a.tipo === 'paso') {
    const { numero, total } = numeroEnSemana(plan, a.mision);
    return {
      contexto: `Semana ${a.mision.semana} de 4, misión ${numero} de ${total}`,
      titulo: a.mision.titulo,
      etiqueta: 'Tu siguiente paso:',
      paso: a.paso.texto,
      detalle: `Unos ${formato.duracion(a.minutosPaso)}. Paso ${a.indice} de ${a.total}.`,
      marcas: a.mision.pasos.map((p) => hecho(p.id)),
      minutos: `${formato.duracion(a.mision.minutos)} la misión`,
      xp: formato.xp(a.mision.xp),
      href: `${rutas.roadmap({ semana: a.mision.semana, vista: 'mision' })}#${a.paso.id}`,
    };
  }
  if (a.tipo === 'recompensa') {
    const { numero, total } = numeroEnSemana(plan, a.mision);
    const primero = a.mision.pasos[0];
    return {
      contexto: `Semana ${a.mision.semana} de 4, misión ${numero} de ${total}`,
      titulo: a.mision.titulo,
      etiqueta: 'Desbloqueaste esta misión al vencer al jefe:',
      paso: a.mision.porQue,
      detalle: `${a.mision.pasos.length} pasos. Empiezas por: ${primero?.texto ?? ''}`,
      marcas: a.mision.pasos.map(() => false),
      minutos: `${formato.duracion(a.mision.minutos)} la misión`,
      xp: formato.xp(a.mision.xp),
      href: `${rutas.roadmap({ semana: a.mision.semana, vista: 'mision' })}${primero ? `#${primero.id}` : ''}`,
    };
  }
  if (a.tipo === 'jefe') {
    return {
      contexto: `Semana ${a.jefe.semana} de 4, jefe de la semana`,
      titulo: a.jefe.nombre,
      etiqueta: 'Te falta el golpe:',
      paso: a.golpe.titulo,
      detalle: `Le queda ${a.jefe.vida} de ${a.jefe.vidaMax} de vida.`,
      marcas: a.jefe.golpes.map((g) => g.estado === 'dado'),
      minutos: '',
      xp: '',
      href: rutas.jefe(a.jefe.semana),
    };
  }
  return {
    contexto: `Semana ${plan.semanaActual} de 4`,
    titulo: 'Estás al día con tu Roadmap',
    etiqueta: 'Lo que sigue:',
    paso: 'Revisa lo que lograste esta semana o busca una clase para la próxima.',
    detalle: '',
    marcas: [],
    minutos: '',
    xp: '',
    href: rutas.roadmap({ vista: 'historial' }),
  };
}
