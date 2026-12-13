import type { Escenario } from '../domain/contratos';
import { armarGuion } from './conversacion';

const VIGENCIA_MS = 5 * 60_000;
const MAX_INTENTOS = 512;
const intentos = new Map<string, {
  id: string;
  pregunta: string;
  escenario: Escenario;
  vence: number;
  guion: ReturnType<typeof armarGuion>;
}>();

/** La demo conserva el guion durante cinco minutos por proceso, con un máximo de
 * 512 entradas. Repetir el intento vuelve a transmitir el mismo turno. */
export async function registrarIntento(
  identidad: string, conversacionId: string, intentoId: string, pregunta: string, escenario: Escenario,
) {
  const clave = JSON.stringify([identidad, conversacionId, intentoId]);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave));
  const ahora = Date.now();
  const anterior = intentos.get(clave);
  if (anterior && anterior.vence > ahora) return anterior.pregunta === pregunta ? anterior : null;

  for (const [id, intento] of intentos) {
    if (intento.vence <= ahora) intentos.delete(id);
    else break;
  }
  const primero = intentos.keys().next().value;
  if (intentos.size >= MAX_INTENTOS && primero !== undefined) intentos.delete(primero);

  const intento = {
    // La identidad del turno también es estable entre instancias y tras expirar el guion.
    id: Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join(''),
    pregunta, escenario, vence: ahora + VIGENCIA_MS, guion: armarGuion(pregunta),
  };
  intentos.set(clave, intento);
  return intento;
}
