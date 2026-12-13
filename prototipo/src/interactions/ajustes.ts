import { otraIdentidad, yo } from '../data/catalogo';
import { IDS } from '../domain/manifiesto';
import { suscribirEstado } from './estado-demo';

export function montarAjustes(raiz: ParentNode) {
  const ofrece = raiz.querySelector<HTMLInputElement>('#aj-ofrece');
  const busca = raiz.querySelector<HTMLInputElement>('#aj-busca');
  const nombre = raiz.querySelector<HTMLInputElement>('#aj-nombre');
  const correo = raiz.querySelector<HTMLElement>('#aj-correo');
  const formularios = raiz.querySelectorAll<HTMLFormElement>('form[data-form-demo]');
  let identidad: string | undefined;

  suscribirEstado(({ miembroId }) => {
    if (identidad === miembroId) return;
    identidad = miembroId;
    const cuenta = miembroId === IDS.otraIdentidad ? otraIdentidad : miembroId === IDS.yo ? yo : undefined;
    for (const form of formularios) {
      form.reset();
      const aviso = form.querySelector<HTMLElement>('[data-region="aviso"]');
      if (aviso) aviso.textContent = '';
    }
    if (ofrece) ofrece.value = cuenta?.ofrece.join(', ') ?? '';
    if (busca) busca.value = cuenta?.busca.join(', ') ?? '';
    if (nombre) nombre.value = cuenta?.nombre ?? '';
    if (correo) correo.textContent = cuenta?.correo ?? '';
  });
  for (const form of formularios) {
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const aviso = form.querySelector<HTMLElement>('[data-region="aviso"]');
      if (aviso) aviso.textContent = 'Es una demostración: no se guardó ni se envió nada.';
    });
  }
}
