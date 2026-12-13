/**
 * Los 38 problemas del informe del 4 de diciembre y qué hizo la propuesta con cada uno.
 * La clasificación indica cuánto puede comprobarse en la demo:
 * - entero: el cambio se puede demostrar completo.
 * - parte: demostrado en parte; `queda` dice qué sigue como diseño.
 * - disenado: diseñado y explicado, sin interacción.
 * La página «Qué resolví» lee de aquí el alcance de cada cambio.
 */
import { IDS, rutas } from '../../domain/manifiesto';
import { conEscenario } from './enlaces';

export type Tema = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type Gravedad = 'Alta' | 'Media' | 'Baja';
export type Clasificacion = 'entero' | 'parte' | 'disenado';

export interface Problema {
  id: string; // P01…P38
  nombre: string; // nombre corto del informe
  tema: Tema;
  gravedad: Gravedad;
  clase: Clasificacion;
  cambio: string;
  prueba: string;
  enlace: { ruta: string; texto: string };
  /** Sólo en «parte» y «disenado»: lo que no se puede probar en la demo. */
  queda?: string;
}

export const TEMAS: Record<Tema, string> = {
  A: 'Navegación y arquitectura',
  B: 'Celular',
  C: 'Entrada y cuenta',
  D: 'Consistencia y sistema visual',
  E: 'Estados, avisos y errores',
  F: 'Por sección',
  G: 'Accesibilidad',
};

export const CLASES: Record<Clasificacion, { nombre: string; corto: string; descripcion: string }> = {
  entero: {
    nombre: 'Demostrado entero',
    corto: 'Entero',
    descripcion: 'Lo puedes comprobar en la demo de punta a punta.',
  },
  parte: {
    nombre: 'Demostrado en parte',
    corto: 'En parte',
    descripcion: 'Una parte se prueba en la demo y la fila dice qué queda como diseño.',
  },
  disenado: {
    nombre: 'Diseñado',
    corto: 'Diseñado',
    descripcion: 'Está diseñado y explicado, pero no tiene interacción real en la demo.',
  },
};

const fuente = rutas.fuente(IDS.fuenteHallazgo);
/** Consulta comprobada contra el catálogo: devuelve fuentes, video incluido (A3-03). */
const preguntaEjemplo = 'primera reunión';

export const PROBLEMAS: Problema[] = [
  /* A · Navegación y arquitectura */
  {
    id: 'P01', nombre: 'Sin URLs ni historial', tema: 'A', gravedad: 'Alta', clase: 'entero',
    cambio:
      'Cada sección, pestaña, periodo, semana y conversación tiene su dirección. Cambiar de sección es seguir un enlace de verdad, así que Atrás vuelve a donde estabas y dos pestañas ya no se pisan.',
    prueba:
      'Compartir: abre la semana 2 del Roadmap, copia la dirección y pégala en otra pestaña: llegas a la misma semana. Atrás: en una misma pestaña, ve de Hoy al Roadmap y toca Atrás: vuelves a Hoy, sin salir del OS.',
    enlace: { ruta: rutas.roadmap({ semana: 2 }), texto: 'Roadmap, semana 2' },
  },
  {
    id: 'P02', nombre: 'Dos interfaces conviviendo', tema: 'A', gravedad: 'Alta', clase: 'entero',
    cambio:
      'El perfil de otro miembro se abre dentro del mismo marco, desde Ranking, Radar y Resumen. La página vieja /members/[id] se retira con una redirección a la nueva.',
    prueba:
      'En Ranking, toca un nombre: su perfil tiene la misma cabecera y la misma barra, y Atrás te devuelve al Ranking.',
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
  },
  {
    id: 'P03', nombre: 'Funciones que sólo existen en páginas escondidas', tema: 'A', gravedad: 'Alta', clase: 'disenado',
    cambio:
      'Ajustes vive en Mi perfil (nombre, contraseña y descargar tus datos) y la agenda completa (próximas, en vivo y grabaciones) vive en Sesiones. Las dos quedan dentro del OS y enlazadas desde el Menú.',
    prueba: 'Abre Ajustes desde Mi perfil y Sesiones desde la cabecera: los dos lugares existen y se ven.',
    enlace: { ruta: rutas.ajustes(), texto: 'Ajustes' },
    queda: 'Cambiar la contraseña, cambiar el nombre y descargar los datos no hacen nada en la demo.',
  },
  {
    id: 'P04', nombre: 'Menú plano y saturado', tema: 'A', gravedad: 'Media', clase: 'entero',
    cambio:
      'El menú tiene tres grupos con separador: Hoy, Buscar y Roadmap; Comunidad (Resumen, Ranking, Radar y Sesiones); Tuyo (Mis cosas y Beneficios). Se van los «Nuevo» que no vencen y Wrapped deja el primer lugar. El grupo del equipo va aparte.',
    prueba: 'Abre Menú en el celular o mira el menú lateral en una pantalla ancha.',
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },
  {
    id: 'P05', nombre: 'El perfil propio se encuentra por accidente', tema: 'A', gravedad: 'Media', clase: 'entero',
    cambio:
      'Tu avatar, con el nombre accesible «Mi perfil», está arriba a la derecha en todas las pantallas. La corona del OS ya no se reemplaza por tu foto.',
    prueba: 'En cualquier pantalla de la demo, toca el avatar de arriba a la derecha.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
  {
    id: 'P06', nombre: 'El OS es un índice, no un lugar', tema: 'A', gravedad: 'Media', clase: 'entero',
    cambio:
      'Una página Fuente dentro del OS para clases, videos y posts, con su texto, su duración y «Guardar». Abrir en Skool o en YouTube queda como acción secundaria.',
    prueba: 'En Hoy, toca «Abrir fuente» en lo que BenjaBot encontró: la clase se abre dentro del OS.',
    enlace: { ruta: fuente, texto: 'Fuente de la clase' },
  },
  {
    id: 'P07', nombre: 'Atajos y pantallas de paso sin diseño', tema: 'A', gravedad: 'Baja', clase: 'disenado',
    cambio:
      'Los atajos pasan a ser rutas reales y no necesitan redirigir. Cada página llega con su estructura en el primer HTML, y la carga inicial lleva la corona en vez de «Cargando…».',
    prueba: 'Abre cualquier dirección de la demo directo, en una pestaña nueva: la página llega armada, sin texto de paso.',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'La pantalla de carga con la corona y las redirecciones de /roadmap, /radar y /chat del OS real.',
  },

  /* B · Celular */
  {
    id: 'P08', nombre: 'Menú en tira horizontal', tema: 'B', gravedad: 'Alta', clase: 'entero',
    cambio:
      'Barra inferior con cinco destinos fijos (Hoy, Buscar, Roadmap, Comunidad y Menú) y zonas de 44 px. Todo lo demás está en Menú con su nombre completo. «Cerrar sesión» va al final del Menú y pide confirmación.',
    prueba: 'Abre la demo en tu teléfono, toca Menú y luego «Cerrar sesión»: te pregunta antes de salir.',
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },
  {
    id: 'P09', nombre: 'Las sesiones en vivo desaparecen', tema: 'B', gravedad: 'Alta', clase: 'entero',
    cambio:
      '«Sesiones» está en la cabecera de todas las pantallas, también en el celular. Cuando una sesión está en vivo, Hoy la pone primera y las demás secciones muestran una franja de una línea con «Entrar».',
    prueba: 'Abre Hoy con una sesión en vivo, toca la primera fila y llegas a la ficha de la sesión con su horario.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'en-vivo'), texto: 'Hoy con sesión en vivo' },
  },
  {
    id: 'P10', nombre: 'La barra superior sólo muestra un código de versión', tema: 'B', gravedad: 'Alta', clase: 'entero',
    cambio:
      'La cabecera del celular muestra la corona, «OS Agéntico», «Sesiones» y tu avatar. El código del deploy sale de la vista del miembro.',
    prueba: 'Mira la cabecera de cualquier pantalla de la demo desde el teléfono.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
  {
    id: 'P11', nombre: 'Zonas táctiles chicas y contenido que pide mouse', tema: 'B', gravedad: 'Media', clase: 'parte',
    cambio:
      'Todo control mide 44 px o más. El Roadmap es una lista vertical: sin tablero de 720 px y sin acciones que sólo aparecen al pasar el mouse.',
    prueba: 'Abre el Roadmap en el teléfono: la semana se lee de arriba abajo, sin desplazar de lado, y cada acción tiene su nombre a la vista.',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'El radar animado y sus puntos, que hoy sólo informan con hover.',
  },
  {
    id: 'P12', nombre: 'Páginas larguísimas sin jerarquía', tema: 'B', gravedad: 'Media', clase: 'entero',
    cambio:
      'Cada pantalla abre con su objeto principal. El Roadmap empieza con la misión actual, su arte y un botón; debajo va la semana en filas y el jefe al final. La ficha se edita desde el encabezado y el Radar se pagina de 25 en 25.',
    prueba: 'Abre el Roadmap: la misión de hoy y su «Continuar» están en la primera pantalla, en compu y en un celular desde 360 × 740 px (en uno más bajo, como el iPhone SE, hay que bajar un poco).',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
  },

  /* C · Entrada y cuenta */
  {
    id: 'P13', nombre: 'La puerta de entrada es buscarse por nombre', tema: 'C', gravedad: 'Alta', clase: 'entero',
    cambio:
      'La entrada dice qué es el OS y ofrece dos caminos visibles: «Iniciar sesión» con correo y «Primera vez aquí». Nadie se busca por nombre ni ve perfiles ajenos antes de entrar.',
    prueba: 'Abre la entrada e inicia sesión con la cuenta de muestra.',
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
  },
  {
    id: 'P14', nombre: 'Muro de vinculación que tapa todo', tema: 'C', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Vincular con Skool es un paso con código de un uso, reenvío, vencimiento visible y salida a ayuda. Mientras está pendiente, sigues usando lo que no exige la membresía.',
    prueba: 'Abre la pantalla de vinculación: el código y el reenvío son de muestra.',
    enlace: { ruta: rutas.vincular(), texto: 'Vincular con Skool' },
    queda: 'El envío real del código, su vencimiento y la revisión de conflictos entre cuentas.',
  },
  {
    id: 'P15', nombre: 'Formularios de acceso inconsistentes', tema: 'C', gravedad: 'Media', clase: 'disenado',
    cambio:
      'El mismo mínimo de contraseña al entrar y al crear cuenta, etiquetas unidas a sus campos, autocompletado para los gestores de contraseñas, un ojo que funciona con teclado y la aceptación de términos al crear la cuenta.',
    prueba: 'En «Iniciar sesión», recorre el formulario con Tab y usa el ojo con Enter.',
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
    queda: 'La validación en el servidor y la creación real de cuentas.',
  },
  {
    id: 'P16', nombre: 'Tours que interrumpen y dicen cosas falsas', tema: 'C', gravedad: 'Media', clase: 'disenado',
    cambio: 'Sin tour modal. La primera vez, Hoy muestra tres primeros pasos que se marcan solos cuando los haces.',
    prueba: 'Abre Hoy como cuenta nueva: ves los tres primeros pasos en vez de un tour.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'primera-vez'), texto: 'Hoy, primera vez' },
    queda: 'Que cada paso se marque solo al hacerlo en su sección.',
  },
  {
    id: 'P17', nombre: 'Cerrar sesión deja rastros', tema: 'C', gravedad: 'Baja', clase: 'parte',
    cambio:
      '«Cerrar sesión» pide confirmación y borra todo lo que la demo guardó en ese navegador para tu cuenta. La otra cuenta de muestra empieza con sus propios datos.',
    prueba: 'Guarda una fuente, cierra sesión desde Menú y entra con la otra cuenta de muestra: no ves nada de la anterior.',
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
    queda: 'Lo que pasa en otra pestaña abierta y con el botón Atrás después de salir.',
  },

  /* D · Consistencia y sistema visual */
  {
    id: 'P18', nombre: 'Lo mismo con varios nombres', tema: 'D', gravedad: 'Alta', clase: 'entero',
    cambio:
      'Un glosario fija un nombre por concepto: Roadmap, Buscar con BenjaBot y sus conversaciones, Resumen, Ranking, Mis cosas y Wrapped 2026. Menú, títulos y barra dicen lo mismo.',
    prueba: 'Compara el glosario con el Menú y con los títulos de cada pantalla.',
    enlace: { ruta: `${rutas.mapa()}#glosario`, texto: 'Glosario' },
  },
  {
    id: 'P19', nombre: 'No hay sistema de diseño', tema: 'D', gravedad: 'Alta', clase: 'entero',
    cambio:
      'Las pantallas comparten tokens de color, espacio, radios y cristal líquido. La tipografía también se define en tokens: Outfit Variable en pesos 250 y 300 para títulos y Manrope Variable para la interfaz. Se reutilizan los componentes de región, espera de IA, pestañas, fila, tarjeta y diálogo.',
    prueba: 'Abre el sistema de diseño y compara cada componente con cualquier pantalla de la demo.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    id: 'P20', nombre: 'Tipografía e iconografía rotas', tema: 'D', gravedad: 'Media', clase: 'entero',
    cambio:
      'Outfit Variable da forma a los títulos con pesos 250 y 300 y un acento dorado champaña en redonda. Manrope Variable se usa en la interfaz y alinea las cifras con numerales tabulares. Press Start 2P queda reservada para el juego. Las tres familias se sirven desde el mismo dominio y la interfaz usa un solo set de íconos de línea.',
    prueba: 'En el sistema de diseño puedes ver la escala tipográfica, las muestras de las tres familias y el set completo de íconos.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    id: 'P21', nombre: 'Contraste bajo y letra muy chica', tema: 'D', gravedad: 'Media', clase: 'entero',
    cambio:
      'El texto secundario nunca baja de #8F9996 (4,9:1 sobre la superficie más clara) y no hay etiquetas en mayúsculas monoespaciadas. El texto funcional mide 13 px o más; la única excepción son los nombres de la barra inferior, que bajan a 12 px sólo en pantallas de menos de 375 px de ancho para no partirse.',
    prueba: 'En el sistema de diseño, cada color de texto muestra su contraste medido.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    id: 'P22', nombre: 'Inglés y spanglish sueltos', tema: 'D', gravedad: 'Baja', clase: 'entero',
    cambio: 'Ranking en vez de Leaderboard, puestos como «1.º», Plantillas en vez de templates y «aquí» en todas partes.',
    prueba: 'Abre Ranking y Beneficios: todo está en español.',
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
  },

  /* E · Estados, avisos y errores */
  {
    id: 'P23', nombre: 'Errores que parecen «no hay nada»', tema: 'E', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Cada lectura distingue dato, vacío y fallo. Guardar sólo queda marcado cuando el servidor confirma; si falla, vuelve a su estado anterior y te dice qué pasó.',
    prueba: 'Abre la fuente con el guardado fallando y toca «Guardar»: el botón vuelve atrás y aparece el aviso.',
    enlace: { ruta: conEscenario(fuente, 'error-guardado'), texto: 'Fuente con guardado fallido' },
    queda: 'La diferencia entre una lectura vacía y una fallida en el resto de las secciones.',
  },
  {
    id: 'P24', nombre: 'Error global pensado para programadores', tema: 'E', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Cada región tiene su propio límite de error: si una tarjeta falla, las vecinas siguen funcionando y sólo ella dice qué pasó, en lenguaje de persona, con «Reintentar».',
    prueba: 'Abre Hoy con una región fallando: sólo «Lo que BenjaBot encontró» muestra el error; la misión y la sesión siguen ahí.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'error-region'), texto: 'Hoy con una región fallando' },
    queda: 'El mismo comportamiento en el resto de las secciones.',
  },
  {
    id: 'P25', nombre: 'Pantallas en blanco al cambiar de sección', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'Cada página llega con su estructura en el HTML y las regiones que esperan datos muestran un esqueleto común, nunca una pantalla vacía.',
    prueba: 'Abre Buscar con la red lenta y escribe una consulta: ves el esqueleto mientras llegan los resultados.',
    enlace: { ruta: conEscenario(rutas.buscar(), 'lento'), texto: 'Buscar con red lenta' },
    queda: 'Radar y Beneficios con la red lenta.',
  },
  {
    id: 'P26', nombre: 'Esperas con IA sin estimación', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'El patrón de la forja, que ya funcionaba bien, pasa a toda espera de IA: reloj transcurrido y «suele tardar…».',
    prueba: 'Pregúntale a BenjaBot con la respuesta lenta: ves el reloj y la duración típica, y puedes detenerla.',
    enlace: { ruta: conEscenario(rutas.buscar({ q: preguntaEjemplo }), 'ia-40s'), texto: 'Buscar con respuesta de 40 s' },
    queda: 'El check-in, el escaneo del Radar y el borrador de la ficha.',
  },
  {
    id: 'P27', nombre: 'Salidas de error pobres e inconsistentes', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'Todo error dice qué pasó y ofrece «Reintentar». Lo que se borra ofrece «Deshacer» y los diálogos son del OS, no del navegador.',
    prueba: 'En Hoy, con la región fallando, toca «Reintentar» en la tarjeta que falló.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'error-region'), texto: 'Hoy con una región fallando' },
    queda: 'El borrado de conversaciones y la salida del Radar.',
  },
  {
    id: 'P28', nombre: 'El chat no acompaña la respuesta', tema: 'E', gravedad: 'Media', clase: 'entero',
    cambio:
      'La conversación sigue el texto sólo si estás al final. Si subes, aparece «Ir al final». «Detener» corta la respuesta y conserva lo que ya llegó.',
    prueba: 'Pregúntale algo a BenjaBot, sube mientras responde y toca «Detener».',
    enlace: { ruta: conEscenario(rutas.buscar({ q: preguntaEjemplo }), 'ia-40s'), texto: 'Buscar con respuesta de 40 s' },
  },

  /* F · Por sección */
  {
    id: 'P29', nombre: 'Buscar', tema: 'F', gravedad: 'Media', clase: 'entero',
    cambio:
      'Cualquier texto devuelve coincidencias, también si termina en signo de pregunta, en los cuatro tipos y con video incluido. La primera fila es «Preguntarle a BenjaBot: tu texto», una acción explícita que conserva lo que escribiste. El modelo se elige dentro de la conversación.',
    prueba: 'Busca «primera reunión?», con signo de pregunta: hay resultados y no te desvía a una pregunta. Filtra por video: aparece la clase en video. Luego pregúntale a BenjaBot desde la primera fila.',
    enlace: { ruta: rutas.buscar({ q: 'primera reunión?', tipo: 'video' }), texto: 'Buscar «primera reunión?» en video' },
  },
  {
    id: 'P30', nombre: 'Qué me perdí', tema: 'F', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Se llama Resumen. La semana va en la dirección, con anterior y siguiente, y las cifras muestran el periodo que devolvió el servidor. «Ocultar equipo» oculta a todo el equipo.',
    prueba: 'Abre Resumen: la semana está en la dirección y en el título.',
    enlace: { ruta: rutas.resumen(), texto: 'Resumen' },
    queda: 'Cambiar de semana con datos de otra semana y el filtro por rol.',
  },
  {
    id: 'P31', nombre: 'Leaderboard y Mi perfil', tema: 'F', gravedad: 'Baja', clase: 'parte',
    cambio:
      'El ranking siempre devuelve tu fila, aunque estés fuera del top, y el Ranking la fija al pie. La respuesta trae el periodo que pediste.',
    prueba: 'Abre Ranking: tu fila aparece al pie con tu puesto. El JSON de /api/ranking/ también la trae.',
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
    queda: 'El mismo puesto en Mi perfil, las filas del simulador y abrir los comentarios de la actividad.',
  },
  {
    id: 'P32', nombre: 'Roadmap', tema: 'F', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Una sola forma de cambiar de semana. «Regenerar» va aparte, con confirmación y diciendo qué se pierde. El alta pide tres preguntas y el resto es opcional en «Afinar mi ficha», sin porcentajes técnicos.',
    prueba: 'Cambia de semana en el Roadmap y toca «Regenerar»: te pide confirmar y te dice qué pierdes.',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'El formulario de 21 campos, que va como pantalla diseñada.',
  },
  {
    id: 'P33', nombre: 'Radar', tema: 'F', gravedad: 'Media', clase: 'parte',
    cambio:
      'El Radar abre con la búsqueda y se pagina de 25 en 25 con cursor. Cada página tiene su dirección, así que la página 20 se abre directo.',
    prueba: 'Abre la página 20 del Radar: trae los últimos 25 miembros, sin repetidos.',
    enlace: { ruta: rutas.radar({ pagina: 20 }), texto: 'Radar, página 20' },
    queda: 'La explicación de la señal y el radar animado.',
  },
  {
    id: 'P34', nombre: 'Beneficios', tema: 'F', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Convenios primero, dos niveles de navegación como máximo, candados que de verdad bloquean y la fecha de los datos a la vista.',
    prueba: 'Abre Beneficios: los convenios están arriba y cada uno dice a qué fecha corresponden sus datos.',
    enlace: { ruta: rutas.beneficios(), texto: 'Beneficios' },
    queda: 'Los filtros y el catálogo completo de plantillas y fondos.',
  },
  {
    id: 'P35', nombre: 'Wrapped', tema: 'F', gravedad: 'Media', clase: 'parte',
    cambio:
      'El aviso de Wrapped es una fila cerrable dentro de Hoy, con los colores del sistema. Ya no tapa la parte de arriba de cada sección.',
    prueba: 'Cierra el aviso en Hoy y recorre las secciones: no vuelve a aparecer.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
    queda: 'Saltar al final de las historias y abrir la tarjeta exacta que se compartió.',
  },
  {
    id: 'P36', nombre: 'Upsell permanente en el menú', tema: 'F', gravedad: 'Baja', clase: 'disenado',
    cambio:
      'La oferta anual sale del menú. Sólo la ve quien no es anual, en Beneficios, y es un enlace, no un desplegable dentro de otro control.',
    prueba: 'Abre el Menú: no hay tarjeta de oferta.',
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
    queda: 'Mostrar u ocultar la oferta según el plan de cada cuenta.',
  },

  /* G · Accesibilidad */
  {
    id: 'P37', nombre: 'Accesibilidad básica ausente', tema: 'G', gravedad: 'Media', clase: 'entero',
    cambio:
      'Un h1 por página y encabezados en orden, el destino activo anunciado, foco visible, y diálogos que atrapan el foco, se cierran con Esc y lo devuelven al control que los abrió.',
    prueba: 'Recorre una pantalla con Tab: el foco se ve siempre. Abre «Cerrar sesión» en el Menú y ciérralo con Esc.',
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },
  {
    id: 'P38', nombre: 'Movimiento y sonido sin control', tema: 'G', gravedad: 'Baja', clase: 'parte',
    cambio:
      'El movimiento sólo acompaña cambios de estado y se queda quieto con «reducir movimiento». El audio empieza apagado.',
    prueba: 'Activa «reducir movimiento» en tu sistema y da un golpe al jefe: el cambio se marca sin animación.',
    enlace: { ruta: rutas.jefe(), texto: 'Jefe de la semana 2' },
    queda: 'El sonido del Wrapped.',
  },
];

/**
 * Las cinco decisiones que más pesan (A3-05): responden a los cinco problemas que el informe pide leer primero
 * («Si sólo lees cinco cosas»). `prueba` es lo que hace el jurado en el enlace, en una frase.
 */
export const LOS_CINCO = [
  {
    titulo: 'No hay URLs ni historial',
    decision: 'Cada vista tiene su dirección',
    prueba: 'Copia la dirección de la semana 2 y pégala en otra pestaña: abre la misma semana.',
    ids: ['P01'],
    antes: 'Atrás saca a la persona del OS y nada se puede compartir por enlace.',
    ahora: 'Cada sección, pestaña, semana, periodo y conversación tiene su dirección, y Atrás vuelve.',
    enlace: { ruta: rutas.roadmap({ semana: 2 }), texto: 'Roadmap, semana 2' },
  },
  {
    titulo: 'Conviven dos interfaces',
    decision: 'Un solo marco para todo el OS',
    prueba: 'Abre el perfil de otro miembro desde el Ranking: sigues dentro del OS, y Atrás vuelve al Ranking.',
    ids: ['P02', 'P03'],
    antes: 'Tocar a una persona abre el diseño viejo, que además esconde la cuenta y los eventos.',
    ahora: 'El perfil ajeno se abre en el mismo marco. Ajustes y Sesiones viven dentro del OS (Ajustes, diseñado).',
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
  },
  {
    titulo: 'El celular es de segunda',
    decision: 'El celular primero: barra de cinco destinos',
    prueba: 'En el teléfono, abre Hoy con la sesión en vivo: está en la primera fila y en la franja de cada sección.',
    ids: ['P08', 'P09', 'P10'],
    antes: 'Menú en tira, sin sesiones en vivo y una cabecera con un código de versión.',
    ahora: 'Barra inferior de cinco destinos, Sesiones en la cabecera y la corona arriba.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'en-vivo'), texto: 'Hoy con sesión en vivo' },
  },
  {
    titulo: 'No hay sistema de diseño',
    decision: 'Tokens y un juego corto de componentes',
    prueba: 'Recorre el sistema de diseño: cada pantalla de la demo usa esas mismas piezas y estados.',
    ids: ['P19', 'P20'],
    antes: 'Cada sección inventa sus pestañas, tarjetas y estados, y las fuentes no cargan.',
    ahora: 'Tokens como única fuente, un juego corto de componentes y fuentes servidas desde el mismo dominio.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    titulo: 'Varios nombres y errores disfrazados',
    decision: 'Un nombre por concepto y el error dicho como error',
    prueba: 'Toca «Guardar» con el guardado fallando: el botón vuelve atrás y te dice qué pasó.',
    ids: ['P18', 'P23'],
    antes: 'Lo mismo se llama distinto según dónde mires, y un fallo se muestra como «no hay nada».',
    ahora: 'Un nombre por concepto, y dato, vacío y fallo son tres estados distintos (P23 en parte).',
    enlace: { ruta: conEscenario(fuente, 'error-guardado'), texto: 'Fuente con guardado fallido' },
  },
] as const;

/** Hallazgos de la auditoría que no están en el informe (N1, N2, N3, N4, N5, N7 de consolidada.md). */
export const NUEVOS = [
  {
    id: 'N1',
    titulo: 'Markdown crudo e IDs internos en los extractos',
    visto: 'Buscar y Qué me perdí muestran corchetes, barras invertidas e IDs de usuario tal cual llegan de Skool.',
    resuelto: 'El extracto llega limpio desde el contrato: texto plano, menciones como nombre y enlaces como dominio. La pantalla nunca recibe marcado interno.',
    enlace: { ruta: rutas.buscar({ q: preguntaEjemplo }), texto: 'Buscar «primera reunión»' },
  },
  {
    id: 'N2',
    titulo: 'Dos colores de acción compitiendo',
    visto: 'Verde y dorado se turnan como botón principal; Beneficios llega a cuatro botones rellenos a la vez.',
    resuelto: 'Un solo color de acción, el verde, y un solo botón relleno por vista. El dorado queda para logros, nivel y XP.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    id: 'N3',
    titulo: 'El degradado violeta del Wrapped',
    visto: 'Un banner con degradado y halo, fuera de la paleta, encima de cada sección.',
    resuelto: 'Sin violeta, sin degradados y sin halos. Wrapped es una fila cerrable en Hoy con los colores del sistema.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
  {
    id: 'N4',
    titulo: 'Cifras que parecen contradecirse',
    visto: '«Temporada completada» con 0 de 4 jefes; dos conteos de posts distintos en el mismo perfil.',
    resuelto: '«Terminó el plazo» y «Completaste» son dos estados distintos en el contrato del plan, y cada cifra lleva su periodo pegado. La definición de cada conteo queda como pregunta para el equipo.',
    enlace: { ruta: rutas.fichaTecnica() + '#preguntas', texto: 'Preguntas abiertas' },
  },
  {
    id: 'N5',
    titulo: 'Eyebrows y mayúsculas espaciadas en las nueve secciones',
    visto: 'Etiquetas como «TUS CHATS» o «EMAIL» encima de cada título.',
    resuelto: 'Cero eyebrows: el dato que llevaban pasa al título, y las etiquetas van en minúscula de oración, a 13 px como mínimo.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
  },
  {
    id: 'N7',
    titulo: 'Sesiones sin fecha y duplicadas',
    visto: '«En 71 horas» al lado de «en 3 días», y las mismas sesiones arriba y en el menú lateral de la misma pantalla.',
    resuelto: 'Fechas como «lun 14 dic, 19:00» y tiempo relativo sólo bajo 24 horas. Las sesiones viven en un lugar: «Sesiones» en la cabecera, y la franja sólo cuando hay una en vivo.',
    enlace: { ruta: rutas.sesiones(), texto: 'Sesiones' },
  },
] as const;

/** Qué adoptaría primero el equipo del OS (A3-05): decisiones que no exigen aceptar el rediseño completo. */
export const ADOPTAR_PRIMERO = [
  {
    decision: 'Navegación móvil y agenda común',
    ids: ['P08', 'P09', 'P10'],
    beneficio: 'Recuperar las sesiones en vivo desde el teléfono y llegar a cada sección sin deslizar una tira.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'en-vivo'), texto: 'Hoy con sesión en vivo' },
  },
  {
    decision: 'Direcciones propias y regreso contextual',
    ids: ['P01', 'P02'],
    beneficio: 'Retomar el trabajo: Atrás vuelve, un enlace se comparte y el perfil ajeno no saca del OS.',
    enlace: { ruta: rutas.roadmap({ semana: 2 }), texto: 'Roadmap, semana 2' },
  },
  {
    decision: 'Componentes compartidos de estado',
    ids: ['P19', 'P23', 'P24', 'P25'],
    beneficio: 'Evitar errores engañosos: un fallo deja de parecer «no hay nada» y no tumba la pantalla entera.',
    enlace: { ruta: conEscenario(rutas.hoy(), 'error-region'), texto: 'Hoy con una región fallando' },
  },
  {
    decision: 'Hoy y la continuidad del Roadmap',
    ids: ['P12', 'P16', 'P32'],
    beneficio: 'Saber qué hacer al volver: la misión a medias, su paso exacto y un solo botón.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
] as const;
