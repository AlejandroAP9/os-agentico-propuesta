import { accion, region } from './regiones';

interface AvisoInstalacion extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function montarInstalar(raiz: HTMLElement) {
  const boton = accion<HTMLButtonElement>(raiz, 'instalar');
  const instrucciones = region(raiz, 'instrucciones');
  if (!boton || !instrucciones) return;

  const modo = matchMedia('(display-mode: standalone)');
  const instalada = () => modo.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const safariEnIphone = /iPhone/.test(navigator.userAgent) && /Safari\//.test(navigator.userAgent)
    && !/(?:CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser)\//.test(navigator.userAgent);

  let aviso: AvisoInstalacion | undefined;
  let instaladaAhora = false;

  const actualizar = () => {
    boton.hidden = !aviso;
    instrucciones.hidden = Boolean(aviso) || !safariEnIphone;
    raiz.hidden = instaladaAhora || instalada() || (!aviso && !safariEnIphone);
  };

  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    aviso = evento as AvisoInstalacion;
    actualizar();
  });

  boton.addEventListener('click', async () => {
    if (!aviso) return;
    const actual = aviso;
    aviso = undefined;
    boton.disabled = true;
    try {
      const { outcome } = await actual.prompt();
      instaladaAhora ||= outcome === 'accepted';
    } catch {
      // Chrome puede invalidar el aviso antes de que el usuario lo abra.
    } finally {
      actualizar();
      boton.disabled = false;
    }
  });

  window.addEventListener('appinstalled', () => {
    instaladaAhora = true;
    actualizar();
  });
  modo.addEventListener('change', actualizar);
  actualizar();
  raiz.dataset['montado'] = 'true';
}
