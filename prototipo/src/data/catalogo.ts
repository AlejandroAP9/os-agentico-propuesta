/** Catálogo ficticio de la demo. Los nombres exportados forman parte del contrato de las pantallas. */
import type { Beneficio, Conversacion, Hallazgo, Id, Nota, Resumen, Sesion, Turno } from '../domain/contratos';
import { IDS, rutas } from '../domain/manifiesto';
import { citarFuente, fuente, fuentes } from './fuentes';

export { miembro, miembros, otraIdentidad, ranking, yo } from './miembros';
export { citarFuente, fuente, fuentes } from './fuentes';
export { plan } from './roadmap';

const conRespuesta = (
  id: Id, titulo: string, fechaPregunta: string, actualizada: string, pregunta: string,
  respuesta: string, citas: Id[], fijada = false,
): Conversacion => ({
  id, titulo, actualizada, fijada,
  turnos: [
    { id: `${id}-1`, rol: 'persona', texto: pregunta, fuentes: [], fecha: fechaPregunta },
    { id: `${id}-2`, rol: 'benjabot', texto: respuesta, fuentes: citas.map((idFuente) => {
      const citada = fuente(idFuente);
      if (!citada) throw new Error(`La conversación ${id} cita una fuente inexistente.`);
      return citarFuente(citada);
    }), fecha: actualizada },
  ] satisfies Turno[],
});

export const conversaciones: Conversacion[] = [
  conRespuesta(IDS.conversacion, 'Cómo abrir conversación con un prospecto',
    '2026-12-13T22:39:00-03:00', '2026-12-13T22:40:00-03:00',
    '¿Cómo abro una conversación con un prospecto sin sonar a vendedor? Quiero ofrecer automatizaciones a negocios que agendan por mensaje.',
    'Empieza por algo concreto que hayas visto y haz una pregunta fácil de contestar. Por ejemplo: «Vi que reciben solicitudes de hora por mensajes. ¿Cómo hacen para confirmar cuáles quedaron agendadas?».\n\nAntes de escribir, revisa que el prospecto tenga una señal pública de ese proceso. Anota esa señal y adapta el mensaje para cada persona. Usa las cinco primeras conversaciones para escuchar cómo describen el problema.\n\nSi alguien te cuenta que le toma tiempo revisar las solicitudes, comparte una idea breve. Cuando muestre interés, ofrece revisar el proceso en una llamada de 20 minutos.',
    [IDS.fuenteHallazgo, 'p-102', 'c-103'], true),
  conRespuesta('c2', 'Formulario de consultas con n8n',
    '2026-12-11T10:10:00-03:00', '2026-12-11T10:11:00-03:00',
    '¿Cómo compruebo que mi flujo de n8n no repite consultas?',
    'Guarda una clave estable para cada envío antes de escribir en la planilla. Ejecuta el mismo ejemplo dos veces y comprueba que el flujo conserve una sola fila. Deja los envíos incompletos en una bandeja de revisión.',
    ['cl-108', 'c-134']),
  conRespuesta('c3', 'Pruebas para un agente de voz',
    '2026-12-09T16:00:00-03:00', '2026-12-09T16:01:00-03:00',
    '¿Qué debo probar antes de mostrar un agente de voz que toma citas?',
    'Prueba dos llamadas que piden la misma hora y una donde no se entiende bien la fecha. Comprueba que el agente pregunte de nuevo si tiene dudas y consulte la agenda antes de confirmar.',
    ['v-107', 'v-132']),
  conRespuesta('c4', 'Alcance de un piloto',
    '2026-12-06T12:15:00-03:00', '2026-12-06T12:16:00-03:00',
    '¿Qué debería dejar escrito para que podamos evaluar un piloto?',
    'Define qué proceso vas a probar, quién revisará el resultado y en qué fecha. Incluye un caso de muestra y describe qué resultado aceptarán al final del piloto.',
    ['p-117', 'v-128']),
];

export const conversacion = (id: Id) => conversaciones.find((c) => c.id === id);

export const sesiones: Sesion[] = [
  { id: IDS.sesionEnVivo, titulo: 'Soporte en vivo', anfitrion: 'Equipo Imperio',
    descripcion: 'Trae un bloqueo de tu automatización y revisa el siguiente paso con el equipo.',
    inicio: '2026-12-14T19:00:00-03:00', fin: '2026-12-14T20:00:00-03:00', accesoDemo: 'Sala de muestra' },
  { id: IDS.sesionProxima, titulo: 'Masterclass: agentes que venden', anfitrion: 'Equipo de ventas',
    descripcion: 'Practica cómo convertir una primera reunión en un piloto que tu cliente pueda evaluar.',
    inicio: '2026-12-16T19:00:00-03:00', fin: '2026-12-16T20:30:00-03:00', accesoDemo: 'Sala de muestra' },
  { id: 's3', titulo: 'Clínica de flujos con n8n', anfitrion: 'Equipo de automatización',
    descripcion: 'Revisa cómo detectar duplicados y avisar cuando falla un paso del flujo.',
    inicio: '2026-12-18T18:00:00-03:00', fin: '2026-12-18T19:00:00-03:00', accesoDemo: 'Sala de muestra' },
  { id: 's4', titulo: 'Taller de agentes de voz', anfitrion: 'Equipo de voz',
    descripcion: 'Ensaya un agente que toma citas y pide confirmación cuando la fecha es ambigua.',
    inicio: '2026-12-21T19:00:00-03:00', fin: '2026-12-21T20:15:00-03:00', accesoDemo: 'Sala de muestra' },
  { id: 's5', titulo: 'Cómo conseguir tu primera reunión sin parecer vendedor', anfitrion: 'Equipo de ventas',
    descripcion: 'Prueba un guion de tres mensajes para abrir una conversación y proponer una llamada.',
    inicio: '2026-12-10T19:00:00-03:00', fin: '2026-12-10T20:00:00-03:00', accesoDemo: 'Sala de muestra',
    grabacion: rutas.fuente(IDS.fuenteHallazgo) },
];

export const sesion = (id: Id) => sesiones.find((s) => s.id === id);

export const notas: Nota[] = [
  { id: 'n-01', tipo: 'nota', titulo: 'Preguntas para la primera reunión', actualizada: '2026-12-14T12:00:00-03:00',
    texto: '¿Cómo se organizan cuando llegan varias consultas juntas? ¿Qué dato suele faltar antes de confirmar una cita?' },
  { id: 'n-02', tipo: 'idea', titulo: 'Demo de agenda para un equipo pequeño', actualizada: '2026-12-13T18:00:00-03:00',
    texto: 'Grabar una llamada de muestra que reprograma una cita y deja un registro visible en la planilla.' },
  { id: 'n-03', tipo: 'nota', titulo: 'Señales públicas para elegir prospectos', actualizada: '2026-12-12T13:00:00-03:00',
    texto: 'Buscar equipos que reciben citas por mensajes y publican instrucciones sobre cuánto tardan en responder.' },
  { id: 'n-04', tipo: 'idea', titulo: 'Una serie de consejos sobre consultas duplicadas', actualizada: '2026-12-10T17:00:00-03:00',
    texto: 'Contar en tres publicaciones cómo identificar, prevenir y revisar los duplicados con un formulario ficticio.' },
  { id: 'n-05', tipo: 'nota', titulo: 'Cómo medir un piloto de agenda', actualizada: '2026-12-08T09:00:00-03:00',
    texto: 'Comparar el tiempo entre recibir una solicitud y confirmar una cita antes y después del piloto.' },
];

export const beneficios: Beneficio[] = [
  { id: 'b-voz', tipo: 'convenio', titulo: 'Voz de prueba', descripcion: 'Ensaya llamadas de muestra sin usar el número de un cliente.',
    oferta: '120 minutos de llamadas de prueba durante 30 días', actualizado: '2026-12-12' },
  { id: 'b-flujos', tipo: 'convenio', titulo: 'Alojamiento para flujos', descripcion: 'Publica automatizaciones de práctica en un entorno separado.',
    oferta: '30 % de descuento en los primeros 3 meses', actualizado: '2026-12-11' },
  { id: 'b-consultoria', tipo: 'convenio', titulo: 'Revisión de tu oferta', descripcion: 'Revisa con otra persona el alcance y el precio de tu propuesta.',
    oferta: 'Una sesión individual de 30 minutos', requiere: 'anual', actualizado: '2026-12-10' },
  { id: 'b-transcripcion', tipo: 'convenio', titulo: 'Transcripción de entrevistas', descripcion: 'Convierte audios de práctica en notas consultables.',
    oferta: '60 minutos de transcripción al mes durante 2 meses', actualizado: '2026-12-08' },
  { id: 'b-app-crm', tipo: 'app', titulo: 'Seguimiento comercial', descripcion: 'Organiza prospectos por estado y fecha del siguiente paso.',
    oferta: 'Un espacio con capacidad para 50 oportunidades', actualizado: '2026-12-12' },
  { id: 'b-app-medidor', tipo: 'app', titulo: 'Medidor de procesos', descripcion: 'Compara tiempos de trabajo antes y después de automatizar.',
    oferta: 'Compara hasta 3 procesos por proyecto', actualizado: '2026-12-09' },
  { id: 'b-app-guiones', tipo: 'app', titulo: 'Ensayo de guiones', descripcion: 'Practica una reunión de diagnóstico con casos de muestra.',
    oferta: '8 escenarios de práctica con preguntas de cierre', actualizado: '2026-12-07' },
  { id: 'b-app-audio', tipo: 'app', titulo: 'Pruebas de audio', descripcion: 'Prueba un agente de voz con cambios de pronunciación y ruido.',
    oferta: '20 grabaciones de prueba en español', actualizado: '2026-12-05' },
  { id: IDS.plantillaPropuesta, tipo: 'plantilla', titulo: 'Plantilla de propuesta',
    descripcion: 'Convierte la necesidad de tu primera reunión en una propuesta con alcance, plazos y criterio de aceptación.',
    oferta: 'Un documento editable de 2 páginas con un ejemplo completo', requiere: 'jefe-vencido', actualizado: '2026-12-12' },
  { id: 'b-plantilla-entrevista', tipo: 'plantilla', titulo: 'Guía de reunión de diagnóstico',
    descripcion: 'Determina qué proceso revisar y cómo acordar el siguiente paso.',
    oferta: '12 preguntas agrupadas en 4 etapas', actualizado: '2026-12-09' },
  { id: 'b-plantilla-prospectos', tipo: 'plantilla', titulo: 'Lista de prospectos',
    descripcion: 'Guarda las señales públicas que respaldan tu selección de prospectos.',
    oferta: 'Una planilla con 10 filas de ejemplo y 3 filtros', actualizado: '2026-12-06' },
  { id: 'b-plantilla-entrega', tipo: 'plantilla', titulo: 'Lista de entrega de un flujo',
    descripcion: 'Valida que el equipo pueda usar y mantener el flujo antes de cerrar la entrega.',
    oferta: '15 verificaciones de uso y soporte', actualizado: '2026-12-04' },
];

const periodosResumen = [
  { semana: '2026-W50', lunes: '2026-12-07', domingo: '2026-12-13', miembrosNuevos: 18, destacados: [IDS.fuenteHallazgo, 'p-102', 'cl-105'] },
  { semana: '2026-W49', lunes: '2026-11-30', domingo: '2026-12-06', miembrosNuevos: 13, destacados: ['cl-115', 'p-117', 'v-124'] },
  { semana: '2026-W48', lunes: '2026-11-23', domingo: '2026-11-29', miembrosNuevos: 11, destacados: ['v-128', 'cl-131', 'p-137'] },
];

export const resumenes: Resumen[] = periodosResumen.map(({ semana, lunes, domingo, miembrosNuevos, destacados }) => ({
  semana, miembrosNuevos, destacados,
  desde: `${lunes}T00:00:00-03:00`, hasta: `${domingo}T23:59:59.999-03:00`,
  posts: fuentes.filter(({ tipo, fecha }) => tipo === 'post' && fecha.slice(0, 10) >= lunes && fecha.slice(0, 10) <= domingo).length,
}));

export const resumen = (semana?: string) => (semana ? resumenes.find((r) => r.semana === semana) : resumenes[0]);

export const hallazgo: Hallazgo = {
  fuenteId: IDS.fuenteHallazgo, conversacionId: IDS.conversacion,
  motivo: 'Le preguntaste a BenjaBot cómo abrir conversación con un prospecto.',
  fecha: '2026-12-13T22:40:00-03:00',
};
