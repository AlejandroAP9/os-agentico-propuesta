import { accion, region } from './regiones';

type Plataforma = 'android' | 'safari' | null;
type Eleccion = { outcome: 'accepted' | 'dismissed' };

interface AvisoInstalacion extends Event {
  prompt(): Promise<Eleccion | void>;
  userChoice?: Promise<Eleccion>;
}

const DIAS_DE_PAUSA = 30 * 24 * 60 * 60 * 1000;
const CLAVE_CIERRE = 'os-agentico:aviso-instalar-cerrado';

export function debeMostrarAvisoInstalar({
  instalada, cerradoEn, ahora, webdriver, plataforma, superpuesto = false, sinConexion = false, escritorio = false,
  campoEnFoco = false, respondiendo = false, conversacion = false,
}: {
  instalada: boolean;
  cerradoEn: number | null;
  ahora: number;
  webdriver: boolean;
  plataforma: Plataforma;
  superpuesto?: boolean;
  sinConexion?: boolean;
  escritorio?: boolean;
  campoEnFoco?: boolean;
  respondiendo?: boolean;
  conversacion?: boolean;
}) {
  // en pruebas automáticas no aparece salvo que la prueba lo active
  return plataforma !== null && !instalada && !webdriver && !superpuesto && !sinConexion && !escritorio
    && !campoEnFoco && !respondiendo && !conversacion
    && (cerradoEn === null || ahora - cerradoEn >= DIAS_DE_PAUSA);
}

export function esSafariEnIOS(userAgent: string, maxTouchPoints: number) {
  const dispositivoIOS = /iPhone|iPad|iPod/.test(userAgent)
    || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return dispositivoIOS && /Version\/.*Safari\//.test(userAgent)
    && !/(?:CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser)\//.test(userAgent);
}

function crearEstadoInstalacion() {
  const modo = matchMedia('(display-mode: standalone)');
  const safari = esSafariEnIOS(navigator.userAgent, navigator.maxTouchPoints);
  const suscriptores = new Set<() => void>();
  let aviso: AvisoInstalacion | undefined;
  let instaladaAhora = false;
  let enCurso = false;

  const notificar = () => suscriptores.forEach((actualizar) => actualizar());
  const instalada = () => instaladaAhora || modo.matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;

  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    aviso = evento as AvisoInstalacion;
    notificar();
  });
  window.addEventListener('appinstalled', () => {
    instaladaAhora = true;
    aviso = undefined;
    notificar();
  });
  modo.addEventListener('change', notificar);

  return {
    get plataforma(): Plataforma {
      if (aviso || enCurso) return 'android';
      return safari ? 'safari' : null;
    },
    get instalada() {
      return instalada();
    },
    get enCurso() {
      return enCurso;
    },
    suscribir(actualizar: () => void) {
      suscriptores.add(actualizar);
      actualizar();
    },
    async instalar() {
      if (!aviso || enCurso || instalada()) return;
      const actual = aviso;
      aviso = undefined;
      enCurso = true;
      notificar();
      try {
        const eleccion = (await actual.prompt()) ?? (await actual.userChoice);
        instaladaAhora ||= eleccion?.outcome === 'accepted';
      } catch {
        // Chrome puede invalidar el aviso antes de que el usuario lo abra.
      } finally {
        enCurso = false;
        notificar();
      }
    },
  };
}

let estadoInstalacion: ReturnType<typeof crearEstadoInstalacion> | undefined;
function instalacion() {
  return estadoInstalacion ??= crearEstadoInstalacion();
}

export function montarInstalar(raiz: HTMLElement) {
  const boton = accion<HTMLButtonElement>(raiz, 'instalar');
  const instrucciones = region(raiz, 'instrucciones');
  if (!boton || !instrucciones) return;

  const estado = instalacion();
  estado.suscribir(() => {
    boton.hidden = estado.plataforma !== 'android';
    boton.disabled = estado.enCurso;
    instrucciones.hidden = estado.plataforma !== 'safari';
    raiz.hidden = estado.instalada || estado.plataforma === null;
  });
  boton.addEventListener('click', () => void estado.instalar());
  raiz.dataset['montado'] = 'true';
}

function leerCierre(): number | null {
  try {
    const valor = localStorage.getItem(CLAVE_CIERRE);
    const fecha = Number(valor);
    return valor && Number.isFinite(fecha) ? fecha : null;
  } catch {
    return null;
  }
}

const camposEditables = [
  'textarea', 'input:not([type])', '[contenteditable=""]', '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  ...['text', 'search', 'email', 'password', 'tel', 'url', 'number'].map((tipo) => `input[type="${tipo}"]`),
].join(', ');
const respuestaEnCurso = '[data-isla="conversacion"] [data-region="espera"]:not([hidden])';

export function montarAvisoInstalar(raiz: HTMLElement) {
  const boton = accion<HTMLButtonElement>(raiz, 'instalar');
  const cerrar = accion(raiz, 'cerrar');
  const android = region(raiz, 'android');
  const safari = region(raiz, 'safari');
  if (!boton || !cerrar || !android || !safari) return;

  const escritorio = matchMedia('(min-width: 900px)');
  const sinConexion = /^\/sin-conexion\/?$/.test(location.pathname);
  const conversacion = /^\/demo\/buscar\/conversacion(?:\/|$)/.test(location.pathname);
  const superpuestos = CSS.supports('selector(:popover-open)')
    ? 'dialog[open], :popover-open'
    : 'dialog[open]';
  const estado = instalacion();
  let cerradoEn = leerCierre();
  let listo = false;

  const actualizar = () => {
    if (!listo) return;
    const { plataforma } = estado;
    const ocultar = !debeMostrarAvisoInstalar({
      instalada: estado.instalada,
      cerradoEn,
      ahora: Date.now(),
      webdriver: navigator.webdriver,
      plataforma,
      superpuesto: document.querySelector(superpuestos) !== null,
      sinConexion,
      escritorio: escritorio.matches,
      campoEnFoco: Boolean(document.activeElement?.closest(camposEditables)),
      respondiendo: document.querySelector(respuestaEnCurso) !== null,
      conversacion,
    });
    if (raiz.hidden !== ocultar) raiz.hidden = ocultar;
    if (android.hidden !== (plataforma !== 'android')) android.hidden = plataforma !== 'android';
    if (safari.hidden !== (plataforma !== 'safari')) safari.hidden = plataforma !== 'safari';
    boton.disabled = estado.enCurso;
  };

  const descartar = () => {
    cerradoEn = Date.now();
    try {
      localStorage.setItem(CLAVE_CIERRE, String(cerradoEn));
    } catch {
      // El cierre sigue vigente en la página si el navegador bloquea el almacenamiento.
    }
    actualizar();
  };

  estado.suscribir(actualizar);
  boton.addEventListener('click', () => void estado.instalar());
  cerrar.addEventListener('click', descartar);
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !raiz.hidden && !document.querySelector(superpuestos)) descartar();
  });
  escritorio.addEventListener('change', actualizar);
  document.addEventListener('toggle', actualizar, true);
  document.addEventListener('focusin', actualizar);
  document.addEventListener('focusout', () => queueMicrotask(actualizar));
  new MutationObserver(actualizar).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['open', 'hidden'],
  });
  window.setTimeout(() => {
    listo = true;
    actualizar();
  }, 4000);
  raiz.dataset['montado'] = 'true';
}
