import { almacenSeguro } from '../domain/almacenamiento.js';
import { identificador, listaDe, objeto } from '../domain/validacion';
import { leerHilo } from './enlaces';
import { claveSesion } from './estado-demo';

const sesion = almacenSeguro('sessionStorage');
const claveIndice = (miembroId: string) => claveSesion(miembroId, 'hilos');

interface HiloLocal {
  id: string;
  titulo: string;
}

function esHilo(v: unknown): v is HiloLocal {
  return objeto(v) && typeof v['id'] === 'string' && leerHilo(v['id']) !== null && identificador(v['titulo']);
}

export function hilosLocales(miembroId: string): HiloLocal[] {
  return sesion.leerJson(claveIndice(miembroId), (v): v is HiloLocal[] => listaDe(v, esHilo)) ?? [];
}

export function recordarHilo(miembroId: string, id: string, pregunta: string) {
  const hilos = hilosLocales(miembroId);
  const primero = hilos.find((hilo) => hilo.id === id);
  const titulo = pregunta.length > 100 ? pregunta.slice(0, 99).trimEnd() + '…' : pregunta;
  const recientes = [primero ?? { id, titulo }, ...hilos.filter((hilo) => hilo.id !== id)];
  sesion.setItem(claveIndice(miembroId), JSON.stringify(recientes));
}
