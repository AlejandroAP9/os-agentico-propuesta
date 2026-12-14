import type { Golpe, Jefe, Mision, Plan, RecompensaXP } from '../domain/contratos';
import { xp } from '../domain/formato';
import { IDS, rutas } from '../domain/manifiesto';

type Semana = Mision['semana'];
type FichaPaso = [texto: string, minutos: number];
type FichaMision = [titulo: string, porQue: string, xp: number, consulta: string, fuente: string, pasos: FichaPaso[]];

const semanas: Record<Semana, FichaMision[]> = {
  1: [
    ['Elige un problema repetitivo', 'Un problema frecuente te da casos para validar una oferta.', 30,
      'problema eliges automatizar primero', 'p-121', [['Lista tres problemas frecuentes.', 8], ['Elige uno que puedas medir.', 7]]],
    ['Define tu cliente ideal', 'Un segmento claro te ayuda a detectar buenas señales de compra.', 35,
      'definir tu cliente ideal', 'c-122', [['Elige un sector.', 6], ['Describe quién gestiona el proceso.', 10]]],
    ['Dibuja tu proceso de ejemplo', 'Un ejemplo te permite explicar qué parte vas a mejorar.', 40,
      'documentar un flujo', 'v-124', [['Describe la entrada y la salida.', 10], ['Anota una excepción habitual.', 10]]],
    ['Escribe tu oferta en una frase', 'Una frase fácil de recordar ayuda a explicar tu trabajo en una conversación.', 35,
      'oferta de automatización en una frase', 'cl-123', [['Escribe a quién ayudas.', 8], ['Añade el resultado que puedes medir.', 7]]],
  ],
  2: [
    ['Arma tu lista de prospectos', 'Las señales públicas te ayudan a elegir a quién escribir.', 40,
      'lista de 10 prospectos', 'p-102', [['Define qué señales públicas buscarás.', 7], ['Reúne diez prospectos.', 10]]],
    ['Abre conversación con cinco prospectos', 'Una observación concreta facilita una primera respuesta.', 50,
      'cómo conseguir tu primera reunión', IDS.fuenteHallazgo,
      [['Elige cinco prospectos de tu lista.', 8], ['Escribe un mensaje para cada prospecto.', 10], ['Envía los cinco mensajes.', 10], ['Anota el tema que quieres explorar en la reunión.', 3]]],
    ['Prepara tu reunión de diagnóstico', 'Una guía corta deja más tiempo para escuchar.', 40,
      'reunión de diagnóstico', 'cl-105', [['Escribe tres preguntas sobre el proceso actual.', 10], ['Prepara una pregunta para acordar el siguiente paso.', 5]]],
  ],
  3: [
    ['Redacta tu propuesta', 'Una propuesta escrita permite revisar el alcance y tomar una decisión.', 60,
      'qué incluir en una propuesta de automatización', 'p-106', [['Resume la necesidad que escuchaste.', 7], ['Fija el alcance y el plazo.', 10], ['Escribe un criterio de aceptación.', 8]]],
    ['Define el alcance del piloto', 'Un piloto acotado te permite validar un resultado en poco tiempo.', 45,
      'alcance de tu primer piloto', 'p-117', [['Elige un proceso y una salida.', 8], ['Acuerda quién revisará el resultado.', 8]]],
    ['Presenta la propuesta', 'La conversación de presentación permite despejar dudas antes de empezar.', 45,
      'presentar una propuesta en 15 minutos', 'cl-127', [['Ensaya la presentación.', 10], ['Acuerda cuándo se revisará la propuesta.', 5]]],
  ],
  4: [
    ['Valida el primer hito', 'Una prueba visible ayuda a que el cliente evalúe tu trabajo.', 50,
      'primer hito del piloto', 'v-128', [['Prepara un caso de prueba.', 10], ['Revisa el resultado con la persona encargada.', 10]]],
    ['Entrega una guía breve', 'Una guía facilita que el equipo use y revise el flujo.', 40,
      'entregar una automatización al equipo', 'p-129', [['Documenta cómo se activa el flujo.', 10], ['Explica qué hacer cuando llega un aviso.', 8]]],
    ['Busca dos clientes más', 'Lo aprendido en el piloto afina la búsqueda de clientes parecidos.', 55,
      'traspasa el piloto a un segundo negocio', 'v-140', [['Identifica qué puedes reutilizar.', 8], ['Añade dos oportunidades a tu seguimiento.', 10]]],
  ],
};

const misiones = ([1, 2, 3, 4] as const).flatMap((semana) =>
  semanas[semana].map<Mision>(([titulo, porQue, xp, consultaBenjaBot, fuenteSugerida, pasos], orden) => {
    const id = `mi-${semana}-${orden + 1}`;
    const hecha = semana === 1 || id === 'mi-2-1';
    const enCurso = id === IDS.misionEnCurso;
    return {
      id, semana, titulo, porQue, xp, consultaBenjaBot, fuenteSugerida,
      minutos: pasos.reduce((total, [, minutos]) => total + minutos, 0),
      estado: hecha ? 'hecha' : enCurso ? 'en_curso' : 'pendiente',
      pasos: pasos.map(([texto, minutos], indice) => ({
        id: `${id}-p${indice + 1}`, texto, minutos, hecho: hecha || (enCurso && indice < 3),
      })),
    };
  }),
);

const xpReunion = 120;

const jefeReunion: Jefe = {
  id: IDS.jefe, semana: 2, nombre: 'Primera reunión con un cliente', apodo: 'El Muro del Silencio',
  descripcion: 'Convierte una lista de prospectos en una conversación que termine con un siguiente paso.',
  vidaMax: 100, vida: 60, estado: 'herido',
  golpes: [
    { id: 'g-2-1', titulo: 'Prospectos o recomendación', dano: 20, final: false, estado: 'dado',
      prueba: 'Anota cómo reuniste 20 prospectos (los diez de la semana 1 y diez más) o cómo una recomendación te presentó a alguien. Omite nombres y datos de contacto.',
      evidencia: '20 prospectos. Busqué equipos que reciben solicitudes por mensaje y revisan su agenda a mano.',
      consultaBenjaBot: 'lista de 10 prospectos' },
    { id: 'g-2-2', titulo: 'Cinco mensajes enviados', dano: 20, final: false, estado: 'dado',
      prueba: 'Anota cuántos mensajes enviaste y qué pregunta usaste. Omite destinatarios y capturas.',
      evidencia: 'Envié cinco mensajes. Pregunté cómo organizaban las solicitudes cuando llegaban varias juntas.',
      consultaBenjaBot: 'cinco mensajes personalizados' },
    { id: 'g-2-3', titulo: 'Cita acordada', dano: 20, final: false, estado: 'pendiente',
      prueba: 'Anota el día, la hora y el tema general de la cita confirmada. Omite nombres y enlaces.',
      consultaBenjaBot: 'cita acordada' },
    { id: 'g-2-4', titulo: 'Reunión hecha', dano: 40, final: true, estado: 'pendiente',
      prueba: 'Responde las dos preguntas sobre la reunión. Omite datos que identifiquen al cliente.',
      consultaBenjaBot: 'reunión de diagnóstico' },
  ],
  recompensas: [
    { id: 'mi-3-1', tipo: 'mision', titulo: 'Redacta tu propuesta', ruta: rutas.roadmap({ semana: 3, vista: 'mision' }) },
    { id: IDS.plantillaPropuesta, tipo: 'beneficio', titulo: 'Plantilla de propuesta', ruta: rutas.beneficio(IDS.plantillaPropuesta) },
    { id: IDS.insigniaJefe, tipo: 'insignia', titulo: 'Primera reunión', ruta: rutas.perfil() },
    { id: 'xp-j-2', tipo: 'xp', titulo: xp(xpReunion), cantidad: xpReunion, ruta: rutas.roadmap({ semana: 2, vista: 'historial' }) } satisfies RecompensaXP,
  ],
};

type FichaGolpe = [titulo: string, prueba: string, consultaBenjaBot: string, evidencia?: string];

function jefeDeSemana(semana: 1 | 3 | 4, nombre: string, descripcion: string, fichas: FichaGolpe[]): Jefe {
  const golpes = fichas.map<Golpe>(([titulo, prueba, consultaBenjaBot, evidencia], indice) => {
    const final = indice === fichas.length - 1;
    return {
      id: `g-${semana}-${indice + 1}`, titulo, prueba, consultaBenjaBot, final, dano: final ? 40 : 30,
      estado: semana === 1 ? 'dado' : 'pendiente', ...(evidencia !== undefined && { evidencia }),
    };
  });
  return {
    id: `j-${semana}`, semana, nombre, descripcion, golpes, vidaMax: 100,
    vida: semana === 1 ? 0 : 100, estado: semana === 1 ? 'vencido' : 'bloqueado', recompensas: [],
  };
}

export const plan: Plan = {
  id: IDS.plan, titulo: 'Conseguir mis tres primeros clientes de automatización', clase: 'mercenario', semanaActual: 2,
  inicio: '2026-12-01T00:00:00-03:00', fin: '2026-12-28T23:59:00-03:00', plazoTerminado: false,
  minutosSemana: 600, misiones,
  jefes: [
    jefeDeSemana(1, 'Primera oferta clara', 'Define un problema, un segmento y una oferta que puedas probar.', [
      ['Problema elegido', 'Describe un problema repetitivo y cómo medirías su impacto.', 'problema eliges automatizar primero', 'Las consultas se revisan a mano. Puedo medir cuánto esperan antes de recibir respuesta.'],
      ['Segmento definido', 'Escribe el tipo de equipo y el proceso que observarás.', 'definir tu cliente ideal', 'Equipos pequeños con agenda por mensajes.'],
      ['Oferta en una frase', 'Comparte tu frase de oferta con el público y el resultado esperado.', 'oferta de automatización en una frase', 'Ayudo a equipos pequeños a ordenar las consultas que entran por mensaje y medir cuánto tardan en responder.'],
    ]),
    jefeReunion,
    jefeDeSemana(3, 'Propuesta revisada', 'Llega a una decisión sobre el alcance del piloto.', [
      ['Borrador terminado', 'Resume el resultado y el alcance propuesto.', 'qué incluir en una propuesta de automatización'],
      ['Piloto acotado', 'Anota el proceso, el plazo y el criterio de aceptación.', 'alcance de tu primer piloto'],
      ['Propuesta presentada', 'Resume qué comentario recibiste y cuál será la siguiente decisión.', 'presentar una propuesta en 15 minutos'],
    ]),
    jefeDeSemana(4, 'Piloto validado', 'Demuestra el resultado del piloto y prepara el siguiente caso.', [
      ['Primer hito revisado', 'Anota el resultado observado en el caso de prueba.', 'primer hito del piloto'],
      ['Guía entregada', 'Describe qué instrucciones dejaste para usar y revisar el flujo.', 'entregar una automatización al equipo'],
      ['Siguientes oportunidades', 'Anota cuántos negocios validaste y qué parte del piloto puedes reutilizar.', 'traspasa el piloto a un segundo negocio'],
    ]),
  ],
};
