import { IDS, rutas } from '../../domain/manifiesto';
import { conEscenario } from './enlaces';
import { evidencia, type PruebaAutomatica } from './problemas';

interface Enlace {
  texto: string;
  ruta: string;
}

interface Principio {
  titulo: string;
  porQue: string;
  fuente: { texto: string; ruta?: string };
  demo: Enlace;
  casos: string[];
  pruebas: PruebaAutomatica[];
}

export const PRINCIPIOS = [
  {
    titulo: 'La pantalla abre con lo que viniste a hacer',
    porQue: 'En las capturas auditadas, los avisos y otros bloques aparecían antes de la tarea. Buscar abre con el campo. Hoy te saluda por tu nombre, «Hola, Camila» en la cuenta de muestra, y pone arriba la sesión cuando está en vivo.',
    fuente: { texto: 'Hallmark, hallazgo M16 y regla 10' },
    demo: { texto: 'Abre Hoy con la sesión en vivo', ruta: conEscenario(rutas.hoy(), 'en-vivo') },
    casos: ['P09', 'N16'],
    pruebas: [evidencia.enVivo, evidencia.alturaEscritorio],
  },
  {
    titulo: 'Diez minutos alcanzan para avanzar un paso',
    porQue: 'Hoy te lleva al punto exacto donde quedaste. En la misión de muestra, el paso pendiente está estimado en tres minutos. La regla de una pantalla deja a la vista la misión y su acceso en los tamaños que mide la prueba.',
    fuente: { texto: 'Caso P12 del informe y regla de primera pantalla de Impeccable' },
    demo: { texto: 'Retoma la misión desde Hoy', ruta: conEscenario(rutas.hoy(), 'normal') },
    casos: ['P12', 'N15'],
    pruebas: [evidencia.misionPrimeraPantalla, evidencia.retomarMision, evidencia.duracion],
  },
  {
    titulo: 'Verde para actuar, dorado para lo ganado',
    porQue: 'Cuando ambos colores se usaban en botones, la acción principal perdía jerarquía. El botón principal usa verde. En el Roadmap, el dorado señala recompensas como la XP y hace reconocible lo que ganaste.',
    fuente: { texto: 'Taste Skill, regla 1' },
    demo: { texto: 'Mira la acción y la XP en el Roadmap', ruta: conEscenario(rutas.roadmap(), 'normal') },
    casos: ['N02', 'P19'],
    pruebas: [evidencia.coloresDeAccion, evidencia.coloresConTokens],
  },
  {
    titulo: 'Si BenjaBot cita una fuente, puedes abrirla',
    porQue: 'Puedes comprobar de dónde sale una respuesta y guardar la clase para volver a ella. La fuente tiene su propia pantalla dentro del OS, con espacio para leerla y decidir si te sirve.',
    fuente: { texto: 'Informe de usabilidad, caso P06', ruta: `${rutas.queResolvi()}#p06` },
    demo: { texto: 'Abre una conversación con fuentes', ruta: conEscenario(rutas.conversacion(IDS.conversacion), 'normal') },
    casos: ['P06', 'P29'],
    pruebas: [evidencia.buscarYVolver],
  },
  {
    titulo: 'El error dice qué pasó y ofrece una salida',
    porQue: 'Una consulta sin coincidencias y una consulta que falló piden acciones distintas. Si falla el hallazgo de BenjaBot en Hoy, esa fila ofrece «Reintentar» y puedes seguir abriendo la sesión.',
    fuente: { texto: 'Hallmark, regla 7 sobre estados por región' },
    demo: { texto: 'Prueba Hoy con el hallazgo de BenjaBot fallando', ruta: conEscenario(rutas.hoy(), 'error-region') },
    casos: ['P23', 'P24', 'P27'],
    pruebas: [evidencia.buscarVacio, evidencia.falloHallazgo, evidencia.reintentarApi],
  },
  {
    titulo: 'Un nombre por concepto',
    porQue: 'Puedes reconocer «Roadmap» cada vez que aparece, desde el menú hasta el título de la vista. El glosario recoge ese mismo nombre y el de los demás destinos.',
    fuente: { texto: 'Informe de usabilidad, caso P18', ruta: `${rutas.queResolvi()}#p18` },
    demo: { texto: 'Compara los nombres en el Menú', ruta: rutas.menu() },
    casos: ['P18', 'P22'],
    pruebas: [evidencia.glosarioYTitulos, evidencia.vocabularioActual],
  },
  {
    titulo: 'El juego deja algo útil',
    porQue: 'Cada golpe del jefe corresponde a trabajo con un prospecto. El golpe final registra el problema que descubriste y el siguiente paso que acordaron. Esas notas te sirven para la misión que se desbloquea, «Redacta tu propuesta».',
    fuente: { texto: 'Auditoría consolidada, lo que conviene conservar del Roadmap' },
    demo: { texto: 'Enfrenta al jefe de la semana 2', ruta: conEscenario(rutas.jefe(), 'normal') },
    casos: ['P12'],
    pruebas: [evidencia.retomarMision],
  },
  {
    titulo: 'Puedes volver a la misma vista',
    porQue: 'La dirección conserva la semana del Roadmap. Puedes abrirla en otra pestaña o compartirla. Si cambias de semana, Atrás te devuelve a la que estabas viendo.',
    fuente: { texto: 'Informe de usabilidad, caso P01', ruta: `${rutas.queResolvi()}#p01` },
    demo: { texto: 'Abre el Roadmap en la semana 2', ruta: rutas.roadmap({ semana: 2 }) },
    casos: ['P01'],
    pruebas: [evidencia.direccionYAtras],
  },
  {
    titulo: 'Accesible desde el primer Tab',
    porQue: 'Puedes saltar al contenido con Tab y cerrar un diálogo con Esc para recuperar el foco. Los colores de texto se comprueban por contraste y Hoy y el jefe respetan la preferencia de reducir movimiento.',
    fuente: { texto: 'Informe, casos P21, P37 y P38. Impeccable, regla 1 de contraste' },
    demo: { texto: 'Recorre el Menú con el teclado', ruta: rutas.menu() },
    casos: ['P21', 'P37', 'P38'],
    pruebas: [evidencia.contrasteTokens, evidencia.primerTab, evidencia.cerrarConEsc, evidencia.sinMovimiento],
  },
] satisfies Principio[];
