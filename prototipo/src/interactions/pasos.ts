/** [data-isla="pasos"][data-mision][data-xp] con casillas data-paso. Ver docs/islas.md. */
import type { DatosOS } from '../domain/datos';
import { marcarMision, marcarPaso, suscribirEstado } from './estado-demo';
import { texto } from './regiones';

export function montarPasos(raiz: HTMLElement, _datos: DatosOS) {
  const mision = raiz.dataset['mision'];
  const xp = Number(raiz.dataset['xp'] ?? 0);
  const pasos = Array.from(raiz.querySelectorAll<HTMLInputElement>('input[data-action="paso"][data-paso]'));
  if (!mision || pasos.length === 0) return;
  let completa = false;
  suscribirEstado((estado) => {
    completa = estado.misionesHechas.includes(mision);
    for (const paso of pasos) {
      paso.checked = estado.pasosHechos.includes(paso.dataset['paso'] ?? '');
      paso.setAttribute('aria-disabled', String(completa));
    }
  });
  for (const paso of pasos) paso.addEventListener('click', (evento) => {
    if (completa) evento.preventDefault();
  });
  for (const paso of pasos) paso.addEventListener('change', () => {
    const id = paso.dataset['paso'];
    if (!id) return;
    marcarPaso(id, paso.checked);
    const nueva = pasos.every((p) => p.checked) && marcarMision(mision, Number.isFinite(xp) && xp >= 0 ? xp : 0);
    texto(raiz, 'aviso', nueva ? 'Misión completada.' : paso.checked ? 'Paso completado.' : 'Paso pendiente.');
  });
  raiz.dataset['montado'] = 'true';
}
