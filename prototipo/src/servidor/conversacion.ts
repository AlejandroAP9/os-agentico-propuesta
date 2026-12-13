import type { Escenario, EventoIA, Fuente, Turno } from '../domain/contratos';
import { citarFuente } from '../data/fuentes';
import { AHORA_DEMO } from '../domain/manifiesto';
import { fuentesQueCoinciden, palabras } from './catalogo';
import { esperar } from './espera';

const palabrasComunes = new Set([
  'a', 'al', 'como', 'con', 'cual', 'de', 'del', 'el', 'en', 'es', 'la', 'las', 'lo', 'los', 'me',
  'mi', 'para', 'por', 'puedes', 'puedo', 'que', 'se', 'sobre', 'un', 'una', 'y',
]);

function fuentesParaPregunta(pregunta: string): Fuente[] {
  const terminos = palabras(pregunta);
  if (!terminos.length) return [];

  const coincidencias = fuentesQueCoinciden(terminos);
  if (coincidencias.length) return coincidencias.slice(0, 3);

  // Una pregunta completa suele incluir palabras que no aparecen en las fuentes.
  const coincidenciasPorId = new Map<string, { fuente: Fuente; coincidencias: number }>();
  for (const termino of new Set(terminos.filter((palabra) => !palabrasComunes.has(palabra)))) {
    for (const fuente of fuentesQueCoinciden([termino])) {
      const anterior = coincidenciasPorId.get(fuente.id);
      if (anterior) anterior.coincidencias += 1;
      else coincidenciasPorId.set(fuente.id, { fuente, coincidencias: 1 });
    }
  }

  return [...coincidenciasPorId.values()]
    .sort((a, b) => b.coincidencias - a.coincidencias)
    .slice(0, 3)
    .map(({ fuente }) => fuente);
}

export function armarGuion(pregunta: string) {
  const fuentes = fuentesParaPregunta(pregunta);
  if (fuentes.length === 0) {
    return {
      fuentes,
      fragmentos: [
        'No encontré fuentes que coincidan con tu pregunta. ',
        'Prueba con el nombre de una herramienta o con el paso concreto que quieres resolver.',
      ],
    };
  }
  return {
    fuentes,
    fragmentos: [
      'Encontré material que puedes revisar para avanzar con tu pregunta.',
      ...fuentes.map(({ titulo, extracto }) => `\n\n«${titulo}»\n${extracto}`),
      '\n\nAbre una de las fuentes para ver el detalle y guárdala si quieres volver a ella.',
    ],
  };
}

export async function* eventosTurno(
  turnoId: string, pregunta: string, escenario: Escenario, signal: AbortSignal,
  guion = armarGuion(pregunta),
): AsyncGenerator<EventoIA> {
  let seq = 1;
  const duracionTipicaSeg = escenario === 'ia-40s' ? 40 : 6;
  if (signal.aborted) return;
  yield { seq: seq++, tipo: 'en_curso', duracionTipicaSeg };

  const falloInicial = escenario === 'ia-falla';
  const corte = escenario === 'ia-corte';
  const { fuentes, fragmentos } = guion;
  const limite = corte ? Math.ceil(fragmentos.length / 2) : fragmentos.length;
  const inicioTextoMs = 800;
  const duracionMs = (corte ? duracionTipicaSeg / 2 : duracionTipicaSeg) * 1000;
  const intervaloMs = (duracionMs - inicioTextoMs) / limite;
  let texto = '';

  if (!falloInicial) {
    for (const fragmento of fragmentos.slice(0, limite)) {
      if (!await esperar(texto === '' ? inicioTextoMs : intervaloMs, signal) || signal.aborted) return;
      texto += fragmento;
      yield { seq: seq++, tipo: 'texto', fragmento };
    }
  }

  if (!await esperar(falloInicial ? inicioTextoMs : intervaloMs, signal) || signal.aborted) return;
  if (falloInicial || corte) {
    yield {
      seq, tipo: 'fallo', textoParcial: texto,
      fallo: {
        codigo: 'temporal',
        mensaje: corte ? 'La respuesta se interrumpió. Puedes volver a intentarlo.' :
          'No pudimos responder tu pregunta. Puedes volver a intentarlo.',
        reintentable: true,
      },
    };
    return;
  }

  const turno: Turno = { id: turnoId, rol: 'benjabot', texto, fuentes: [], fecha: AHORA_DEMO };
  for (const fuente of fuentes) {
    if (signal.aborted) return;
    const citada = citarFuente(fuente);
    turno.fuentes.push(citada);
    yield { seq: seq++, tipo: 'fuente', fuente: citada };
  }
  if (!signal.aborted) yield { seq, tipo: 'fin', turno };
}
