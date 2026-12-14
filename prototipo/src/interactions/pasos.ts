/** [data-isla="pasos"][data-mision][data-xp] con casillas data-paso. Ver docs/islas.md. */
import type { DatosOS } from '../domain/datos';
import { identidadActual, marcarPaso, suscribirEstado } from './estado-demo';
import { texto } from './regiones';

// La isla usa el estado local compartido. ListaMisiones pasa el adaptador en el montaje.
export function montarPasos(raiz: HTMLElement, _datos: DatosOS) {
  const misionId = raiz.dataset['mision'];
  const xp = Number(raiz.dataset['xp'] ?? 0);
  const pasos = Array.from(raiz.querySelectorAll<HTMLInputElement>('input[data-action="paso"][data-paso]'));
  if (!misionId || pasos.length === 0) return;
  const mision = {
    id: misionId,
    xp: Number.isFinite(xp) && xp >= 0 ? xp : 0,
    pasos: pasos.map((paso) => ({ id: paso.dataset['paso'] ?? '' })),
  };
  let completa = false;
  suscribirEstado((estado) => {
    completa = estado.misionesHechas.includes(misionId);
    for (const paso of pasos) {
      paso.checked = estado.pasosHechos.includes(paso.dataset['paso'] ?? '');
      paso.setAttribute('aria-disabled', String(completa));
    }
  });
  for (const paso of pasos) paso.addEventListener('click', (evento) => {
    if (completa) evento.preventDefault();
  });
  for (const paso of pasos) paso.addEventListener('change', async () => {
    const id = paso.dataset['paso'];
    if (!id) return;
    const miembroId = identidadActual();
    const hecho = paso.checked;
    const { aplicado, completada } = await marcarPaso(id, hecho, mision);
    if (aplicado && miembroId === identidadActual()) {
      texto(raiz, 'aviso', completada ? 'Misión completada.' : hecho ? 'Paso completado.' : 'Paso pendiente.');
    }
  });
  raiz.dataset['montado'] = 'true';
}
