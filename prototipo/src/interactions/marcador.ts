import type { EstadoDemo } from '../domain/contratos';
import { AHORA_DEMO, ZONA } from '../domain/manifiesto';
import { estadoInicial, suscribirEstado } from './estado-demo';
import { progresoMarco } from './progreso-marco';
import { DESBLOQUEO_NIVEL, nombresNivel } from '../data/miembros';
import { puntos } from '../domain/formato';

export interface DiaRacha { etiqueta: string; activo: boolean; hoy: boolean }

export interface Marcador {
  miembroId: string;
  nombreCorto: string;
  nivel: number;
  nombreNivel: string;
  siguiente: number;
  faltan: number;
  porcentaje: number;
  alcanzado: boolean;
  textoNivel: string;
  textoMeta: string;
  textoPuntos: string;
  /** Lo que se desbloquea en el próximo nivel, o '' si no hay siguiente. */
  textoDesbloqueo: string;
  racha: { dias: number; mejor: number; hoySuma: boolean; dias7: DiaRacha[]; unidad: string };
  textoRacha: string;
}

const formatoDia = new Intl.DateTimeFormat('es-CL', { weekday: 'long', timeZone: ZONA });
const hoyDemo = Date.parse(AHORA_DEMO);
const msPorDia = 86_400_000;

export function marcador(estado: EstadoDemo): Marcador {
  const progreso = progresoMarco(estado);
  const { miembro, siguiente, faltan, porcentaje, alcanzado } = progreso;
  const inicial = estadoInicial(miembro.id);
  const hoySuma = estado.pasosHechos.some((id) => !inicial.pasosHechos.includes(id))
    || estado.misionesHechas.some((id) => !inicial.misionesHechas.includes(id))
    || estado.golpesDados.some(({ golpeId }) => !inicial.golpesDados.some((golpe) => golpe.golpeId === golpeId))
    || estado.primerosPasos.some((id) => !inicial.primerosPasos.includes(id));

  const { actual, mejor, ultimosDias } = miembro.racha;
  const dias = hoySuma ? actual + 1 : actual;
  const dias7 = [...ultimosDias, hoySuma].map((activo, indice) => ({
    etiqueta: formatoDia.format(hoyDemo - (ultimosDias.length - indice) * msPorDia).charAt(0).toLocaleUpperCase('es-CL'),
    activo,
    hoy: indice === ultimosDias.length,
  }));
  const textoRacha = hoySuma ? (dias === 1 ? 'Hoy ya sumaste. Tu racha empezó hoy.' : `Hoy ya sumaste. Llevas ${dias} días seguidos.`)
    : actual > 0 ? `Un paso de hoy la lleva a ${actual + 1} días.`
    : 'Un paso de 3 min hoy enciende tu racha.';

  return {
    miembroId: miembro.id,
    nombreCorto: miembro.nombre.trim().split(/\s+/, 1)[0] ?? '',
    nivel: miembro.nivel,
    nombreNivel: miembro.nombreNivel,
    siguiente, faltan, porcentaje, alcanzado,
    textoNivel: progreso.nivel,
    textoMeta: progreso.meta,
    textoPuntos: puntos(progreso.puntosActuales),
    textoDesbloqueo: !alcanzado && DESBLOQUEO_NIVEL[siguiente as keyof typeof DESBLOQUEO_NIVEL]
      ? `Al subir a ${nombresNivel[siguiente as keyof typeof nombresNivel]}: ${DESBLOQUEO_NIVEL[siguiente as keyof typeof DESBLOQUEO_NIVEL]}` : '',
    racha: { dias, mejor: Math.max(mejor, dias), hoySuma, dias7, unidad: dias === 1 ? 'día seguido' : 'días seguidos' },
    textoRacha,
  };
}

export function resumenMarcador(m: Marcador): string {
  return `Racha de ${m.racha.dias} ${m.racha.unidad}. ${m.textoNivel}. ${m.textoMeta}.`;
}

export function montarMarcador(raiz: ParentNode): void {
  const seleccionar = (campo: string) => raiz.querySelectorAll<HTMLElement>(`[data-marcador="${campo}"]`);
  const nombre = seleccionar('nombre');
  const nivel = seleccionar('nivel');
  const meta = seleccionar('meta');
  const desbloqueo = seleccionar('desbloqueo');
  const barra = seleccionar('barra');
  const progreso = seleccionar('progreso');
  const rachaDias = seleccionar('racha-dias');
  const rachaTexto = seleccionar('racha-texto');
  const rachaUnidad = seleccionar('racha-unidad');
  const rachaMejor = seleccionar('racha-mejor');
  const anillos = seleccionar('anillo');
  const resumenes = seleccionar('resumen');
  const contenedores = raiz.querySelectorAll<HTMLElement>('[data-marcador-raiz]');
  const grupos = new Map<Element | null, HTMLElement[]>();
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-marcador-dia]')) {
    const grupo = elemento.closest('[data-marcador-dias]');
    const dias = grupos.get(grupo) ?? [];
    dias.push(elemento);
    grupos.set(grupo, dias);
  }

  suscribirEstado((estado) => {
    const datos = marcador(estado);
    const avance = String(Math.round(datos.porcentaje));
    const resumen = resumenMarcador(datos);
    const mejor = `Mejor racha: ${datos.racha.mejor} ${datos.racha.mejor === 1 ? 'día' : 'días'}`;
    nombre.forEach((elemento) => { elemento.textContent = datos.nombreCorto; });
    nivel.forEach((elemento) => { elemento.textContent = datos.textoNivel; });
    meta.forEach((elemento) => { elemento.textContent = datos.textoMeta; });
    desbloqueo.forEach((elemento) => { elemento.textContent = datos.textoDesbloqueo; elemento.hidden = !datos.textoDesbloqueo; });
    barra.forEach((elemento) => { elemento.style.width = `${datos.porcentaje}%`; });
    progreso.forEach((elemento) => {
      elemento.setAttribute('aria-valuetext', datos.textoPuntos);
      elemento.setAttribute('aria-valuenow', avance);
    });
    rachaDias.forEach((elemento) => { elemento.textContent = String(datos.racha.dias); });
    rachaTexto.forEach((elemento) => { elemento.textContent = datos.textoRacha; });
    rachaUnidad.forEach((elemento) => { elemento.textContent = datos.racha.unidad; });
    rachaMejor.forEach((elemento) => { elemento.textContent = mejor; });
    anillos.forEach((elemento) => elemento.style.setProperty('--avance', avance));
    resumenes.forEach((elemento) => {
      elemento.setAttribute('aria-label', resumen);
      elemento.setAttribute('title', resumen);
    });
    for (const [grupo, dias] of grupos) {
      const diasActivos = datos.racha.dias7.filter(({ activo }) => activo).length;
      grupo?.setAttribute('aria-label', `Últimos siete días. ${diasActivos} con actividad.`);
      dias.forEach((elemento, indice) => {
        const dia = datos.racha.dias7[indice];
        if (dia) elemento.dataset['activo'] = String(dia.activo);
      });
    }
    contenedores.forEach((elemento) => { elemento.dataset['hoySuma'] = String(datos.racha.hoySuma); });
  });
}
