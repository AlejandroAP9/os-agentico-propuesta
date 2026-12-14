/**
 * Los 38 problemas del informe y los 19 hallazgos propios, con evidencia y alcance.
 * La clasificación indica cuánto puede comprobarse en la demo:
 * - demostrado: el cambio descrito cuenta con prueba automática.
 * - parte: demostrado en parte; `queda` dice qué sigue como diseño.
 * - disenado: propuesta o cambio visible sin una prueba automática que lo demuestre.
 * La página «Qué resolví» lee de aquí el alcance de cada cambio.
 */
import { IDS, rutas } from '../../domain/manifiesto';
import { conEscenario } from './enlaces';

export type Tema = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type Gravedad = 'Alta' | 'Media' | 'Baja';
export type Clasificacion = 'demostrado' | 'parte' | 'disenado';

export interface PruebaAutomatica {
  archivo: string;
  titulo: string;
}

export interface Problema {
  id: string; // P01…P38
  nombre: string; // nombre corto del informe
  tema: Tema;
  gravedad: Gravedad;
  clase: Clasificacion;
  cambio: string;
  prueba: string;
  pruebas: PruebaAutomatica[];
  enlace: { ruta: string; texto: string };
  /** Qué falta implementar o comprobar. */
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
  demostrado: {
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
    descripcion: 'Puedes revisar el diseño o el cambio visible en la demo. Falta una prueba automática que lo demuestre.',
  },
};

const fuente = rutas.fuente(IDS.fuenteHallazgo);
/** Consulta comprobada contra el catálogo: devuelve fuentes, video incluido (A3-03). */
const preguntaEjemplo = 'primera reunión';

export const evidencia = {
  direccionYAtras: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'La semana 2 abre igual desde su dirección en otra pestaña y Atrás vuelve a ella',
  },
  perfilAjeno: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'Desde el Ranking, el perfil de otro miembro abre dentro del mismo OS',
  },
  avatarYMarca: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'El avatar de la cabecera abre Mi perfil y la marca vuelve a Hoy',
  },
  franjaEnVivo: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'La franja En vivo acompaña a las demás secciones y lleva a la sesión',
  },
  barraCelular: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'En celular la barra inferior tiene cinco destinos con zonas táctiles de 44 px',
  },
  sinDesborde: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'En celular ninguna sección se desplaza de lado y los controles miden al menos 24 px',
  },
  sinDesborde320: {
    archivo: 'tests/e2e/aceptacion.spec.ts',
    titulo: 'La demo y la propuesta no se desplazan de lado a 320 px',
  },
  misionPrimeraPantalla: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'En celular Hoy y el Roadmap muestran la misión en la primera pantalla',
  },
  entradaYMuestra: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'La entrada nombra el OS, explica para qué sirve y entra con la cuenta de muestra',
  },
  salidaOtraPestana: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'Después de cerrar sesión, otra pestaña y Atrás llevan a la entrada',
  },
  regenerarDialogo: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'Regenerar plan abre un diálogo que se puede cancelar sin perder la semana',
  },
  lateralSinSesiones: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'En compu el menú lateral no repite la lista de sesiones',
  },
  sinMovimiento: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'Con «reducir movimiento» no queda ninguna animación corriendo en Hoy ni en el jefe',
  },
  primerosPasos: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'En una cuenta nueva los primeros pasos se marcan solos al hacerlos',
  },
  avisoWrapped: {
    archivo: 'tests/e2e/casos.spec.ts',
    titulo: 'El aviso del Wrapped se cierra y no vuelve al navegar',
  },
  unaPantalla: {
    archivo: 'tests/e2e/una-pantalla.spec.ts',
    titulo: 'la demo cabe en una pantalla a 1280 × 650',
  },
  glosarioYTitulos: {
    archivo: 'tests/contratos/textos-de-la-casa.test.ts',
    titulo: 'P18 concilia los nombres del glosario, menú y títulos de la demo',
  },
  coloresConTokens: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'P19 usa tokens para los colores de componentes y páginas demo revisados',
  },
  tipografiaEIconos: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'P20 usa tres fuentes web locales y un solo set de íconos',
  },
  contrasteTokens: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'P21 cumple el contraste WCAG de los tokens y mantiene el texto XS en 13 px o más',
  },
  vocabularioActual: {
    archivo: 'tests/contratos/textos-de-la-casa.test.ts',
    titulo: 'P22 retira de la interfaz el vocabulario antiguo señalado en el informe',
  },
  coloresDeAccion: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N02 usa verde en botones principales y evita fondos dorados en controles revisados',
  },
  degradados: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N03 mantiene los degradados azul violeta dentro del arte del Wrapped y de las clases',
  },
  estiloEtiquetas: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N05 mantiene las etiquetas en caja natural y con espaciado de hasta 0,05 em',
  },
  fuenteDelJefe: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N09 reserva la tipografía pixel y su respaldo monoespaciado para el jefe',
  },
  puntuacion: {
    archivo: 'tests/contratos/textos-de-la-casa.test.ts',
    titulo: 'N10 evita raya larga, punto medio separador y flecha pegada en los textos revisados',
  },
  coronaUnica: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N13 la corona de marca sale de un solo archivo a través de Corona',
  },
  anchoDeLectura: {
    archivo: 'tests/contratos/reglas-de-la-casa.test.ts',
    titulo: 'N19 limita a 75 ch el ancho de los párrafos de propuesta y detalle',
  },
  buscarYVolver: {
    archivo: 'tests/e2e/recorridos.spec.ts',
    titulo: 'Buscar, preguntar a BenjaBot, guardar una fuente y volver desde Mis cosas',
  },
  enVivo: {
    archivo: 'tests/e2e/recorridos.spec.ts',
    titulo: 'Hoy en vivo abre la sesión, muestra su horario y permite entrar a la sala',
  },
  retomarMision: {
    archivo: 'tests/e2e/recorridos.spec.ts',
    titulo: 'Hoy retoma el paso, permite vencer al jefe y muestra en Hoy la misión desbloqueada',
  },
  cerrarConEsc: {
    archivo: 'tests/e2e/teclado.spec.ts',
    titulo: 'el menú da acceso al diálogo de sesión y Esc devuelve el foco',
  },
  buscarConEnter: {
    archivo: 'tests/e2e/teclado.spec.ts',
    titulo: 'Buscar confirma con Enter la consulta escrita con teclado',
  },
  primerTab: {
    archivo: 'tests/e2e/teclado.spec.ts',
    titulo: 'el primer Tab permite saltar al contenido y deja el foco allí',
  },
  focoJefe: {
    archivo: 'tests/e2e/teclado.spec.ts',
    titulo: 'el diálogo del golpe final encierra el foco en ambos sentidos',
  },
  focoDialogos: {
    archivo: 'tests/e2e/aceptacion.spec.ts',
    titulo: 'Los diálogos de Regenerar plan, Probar estados y el golpe final encierran y devuelven el foco',
  },
  reintentarApi: {
    archivo: 'tests/e2e/teclado.spec.ts',
    titulo: 'si la API está bloqueada, Buscar y Hoy ofrecen reintentar sin errores no capturados',
  },
  reintentarSinConexion: {
    archivo: 'tests/e2e/pwa.spec.ts',
    titulo: 'la PWA conserva Hoy y muestra una salida para rutas sin guardar',
  },
  falloGuardado: {
    archivo: 'tests/e2e/fallos.spec.ts',
    titulo: 'Guardar conserva el estado ante un fallo y confirma el segundo intento',
  },
  falloHallazgo: {
    archivo: 'tests/e2e/fallos.spec.ts',
    titulo: 'Hoy aísla el error del hallazgo y permite abrir la sesión en vivo',
  },
  buscarVacio: {
    archivo: 'tests/e2e/fallos.spec.ts',
    titulo: 'Buscar presenta una búsqueda vacía sin mostrar un error',
  },
  falloConversacion: {
    archivo: 'tests/e2e/fallos.spec.ts',
    titulo: 'BenjaBot conserva el texto parcial cuando se corta la respuesta y ofrece reintentar',
  },
  alturaEscritorio: {
    archivo: 'tests/e2e/una-pantalla.spec.ts',
    titulo: 'la demo cabe en una pantalla a 1440 × 900',
  },
  axeBuscar: {
    archivo: 'tests/e2e/accesibilidad.spec.ts',
    titulo: 'sin problemas graves de accesibilidad en /demo/buscar/',
  },
  datosLegibles: {
    archivo: 'tests/contratos/datos.test.ts',
    titulo: 'mantiene fuentes legibles con autores, fechas y citas válidas',
  },
  periodoResumen: {
    archivo: 'tests/contratos/datos.test.ts',
    titulo: 'atribuye las cifras y los destacados al periodo correcto',
  },
  sinRayas: {
    archivo: 'tests/contratos/datos.test.ts',
    titulo: 'mantiene el catálogo sin rayas largas',
  },
  formatoCifras: {
    archivo: 'tests/contratos/formato.test.ts',
    titulo: 'agrupa cifras de cuatro dígitos y conserva las unidades',
  },
  duracion: {
    archivo: 'tests/contratos/formato.test.ts',
    titulo: 'muestra los minutos sólo cuando corresponden',
  },
  zonaHoraria: {
    archivo: 'tests/contratos/formato.test.ts',
    titulo: 'convierte instantes según la zona y acepta fechas de calendario',
  },
  tiempoRelativo: {
    archivo: 'tests/contratos/formato.test.ts',
    titulo: 'redondea hacia abajo y usa la fecha desde las 24 horas',
  },
  borrarCuenta: {
    archivo: 'tests/contratos/islas-estado.test.ts',
    titulo: 'borra toda la cuenta activa y conserva los datos propios de la otra identidad',
  },
  progresoYWrapped: {
    archivo: 'tests/contratos/islas-estado.test.ts',
    titulo: 'inicia Camila con el Roadmap que ve Hoy y avisa a las islas al guardar, incluso desde otra pestaña',
  },
  montaje: {
    archivo: 'tests/contratos/islas-montaje.test.ts',
    titulo: 'cada isla de las plantillas tiene un montaje que señala cuándo quedan listos sus controles',
  },
  esperaIslas: {
    archivo: 'tests/contratos/islas-montaje.test.ts',
    titulo: 'anuncia la espera y ejecuta el primer toque una sola vez',
  },
  lecturaLenta: {
    archivo: 'tests/contratos/api-catalogo.test.ts',
    titulo: 'sólo demora las lecturas cuando el escenario es lento',
  },
  resultadosBuscar: {
    archivo: 'tests/contratos/api-catalogo.test.ts',
    titulo: 'conserva las facetas de todos los tipos al filtrar por video',
  },
  paginarRadar: {
    archivo: 'tests/contratos/api-catalogo.test.ts',
    titulo: 'recorre los 500 miembros ordenados y permite abrir directamente la página 20',
  },
  alturaRoadmap: {
    archivo: 'tests/e2e/mediciones.spec.ts',
    titulo: 'Roadmap mide menos de su tope en celular y en compu',
  },
  alturaRadar: {
    archivo: 'tests/e2e/mediciones.spec.ts',
    titulo: 'Radar mide menos de su tope en celular y en compu',
  },
  flujo40: {
    archivo: 'tests/contratos/islas-http.test.ts',
    titulo: 'completa la demo de 40 segundos incluso con el guion de dos fragmentos',
  },
  detenerFlujo: {
    archivo: 'tests/contratos/puerto-datos.test.ts',
    titulo: 'emite un solo evento detenido con el texto recibido y cierra el turno',
  },
  filaPropia: {
    archivo: 'tests/contratos/puerto-datos.test.ts',
    titulo: 'entrega los datos de presentación de la fila propia y del hallazgo',
  },
  filaOtraIdentidad: {
    archivo: 'tests/contratos/islas-http.test.ts',
    titulo: 'pide la fila propia del Ranking con la identidad alternativa',
  },
} satisfies Record<string, PruebaAutomatica>;

export const PROBLEMAS: Problema[] = [
  /* A · Navegación y arquitectura */
  {
    id: 'P01', nombre: 'Sin URLs ni historial', tema: 'A', gravedad: 'Alta', clase: 'demostrado',
    cambio:
      'Cada sección, pestaña, periodo, semana y conversación tiene su dirección. Cambiar de sección es seguir un enlace de verdad, así que Atrás vuelve a donde estabas y dos pestañas ya no se pisan.',
    prueba:
      'Compartir: abre la semana 2 del Roadmap, copia la dirección y pégala en otra pestaña: llegas a la misma semana. Atrás: en una misma pestaña, ve de Hoy al Roadmap y toca Atrás: vuelves a Hoy, sin salir del OS.',
    pruebas: [evidencia.buscarYVolver, evidencia.buscarConEnter, evidencia.direccionYAtras],
    enlace: { ruta: rutas.roadmap({ semana: 2 }), texto: 'Roadmap, semana 2' },
  },
  {
    id: 'P02', nombre: 'Dos interfaces conviviendo', tema: 'A', gravedad: 'Alta', clase: 'parte',
    cambio:
      'El perfil de otro miembro se abre dentro del mismo marco, desde Ranking, Radar y Resumen. La propuesta prevé redirigir la página vieja /members/[id] a la nueva.',
    prueba:
      'En Ranking, toca un nombre: su perfil tiene la misma cabecera y la misma barra, y Atrás te devuelve al Ranking.',
    pruebas: [evidencia.perfilAjeno],
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
    queda: 'La redirección de las direcciones viejas /members/[id] del OS real hacia el perfil nuevo.',
  },
  {
    id: 'P03', nombre: 'Funciones que sólo existen en páginas escondidas', tema: 'A', gravedad: 'Alta', clase: 'disenado',
    cambio:
      'Ajustes vive en Mi perfil (nombre, contraseña y descargar tus datos) y la agenda completa (próximas, en vivo y grabaciones) vive en Sesiones. Las dos quedan dentro del OS y enlazadas desde el Menú.',
    prueba: 'Abre Ajustes desde Mi perfil y Sesiones desde la cabecera: los dos lugares existen y se ven.',
    pruebas: [],
    enlace: { ruta: rutas.ajustes(), texto: 'Ajustes' },
    queda: 'Cambiar la contraseña, cambiar el nombre y descargar los datos no hacen nada en la demo.',
  },
  {
    id: 'P04', nombre: 'Menú plano y saturado', tema: 'A', gravedad: 'Media', clase: 'parte',
    cambio:
      'El menú tiene tres grupos con separador: Hoy, Buscar y Roadmap; Comunidad (Resumen, Ranking, Radar, Sesiones y el Glosario Imperial, que se abre en otra pestaña); Tuyo (Mis cosas, Beneficios y Wrapped 2026). Se van los «Nuevo» que no vencen. Wrapped 2026 tiene su propio acceso en la barra del celular y en la cabecera de escritorio. El grupo del equipo va aparte.',
    prueba: 'Abre Menú en el celular o mira el menú lateral en una pantalla ancha.',
    pruebas: [evidencia.buscarYVolver],
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
    queda: 'El recorrido comprueba cómo llegar a Mis cosas en ambos dispositivos. Falta verificar la agrupación y las etiquetas del menú.',
  },
  {
    id: 'P05', nombre: 'El perfil propio se encuentra por accidente', tema: 'A', gravedad: 'Media', clase: 'demostrado',
    cambio:
      'Tu avatar, con el nombre accesible «Mi perfil», está arriba a la derecha en todas las pantallas y lleva un anillo con tu avance de nivel. La corona del OS conserva su lugar en la cabecera. El botón con la llama y los días de racha abre el detalle de los últimos siete días y lo que falta para el próximo nivel.',
    prueba: 'En cualquier pantalla de la demo, toca el avatar de arriba a la derecha.',
    pruebas: [evidencia.avatarYMarca],
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
  {
    id: 'P06', nombre: 'El OS es un índice, no un lugar', tema: 'A', gravedad: 'Media', clase: 'demostrado',
    cambio:
      'Una página Fuente dentro del OS para clases, videos y posts, con su texto, su duración y «Guardar». En la demo, la fuente muestra su transcripción o su texto de muestra; en el OS real, abrir el original en Skool o en YouTube quedaría como acción secundaria.',
    prueba: 'En Hoy, toca «Abrir fuente» en lo que BenjaBot encontró: la clase se abre dentro del OS.',
    pruebas: [evidencia.buscarYVolver],
    enlace: { ruta: fuente, texto: 'Fuente de la clase' },
  },
  {
    id: 'P07', nombre: 'Atajos y pantallas de paso sin diseño', tema: 'A', gravedad: 'Baja', clase: 'disenado',
    cambio:
      'Los atajos pasan a ser rutas reales y no necesitan redirigir. Cada página llega con su estructura en el primer HTML, y la carga inicial lleva la corona en vez de «Cargando…».',
    prueba: 'Abre cualquier dirección de la demo directo, en una pestaña nueva: la página llega armada, sin texto de paso.',
    pruebas: [],
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'La pantalla de carga con la corona y las redirecciones de /roadmap, /radar y /chat del OS real.',
  },

  /* B · Celular */
  {
    id: 'P08', nombre: 'Menú en tira horizontal', tema: 'B', gravedad: 'Alta', clase: 'demostrado',
    cambio:
      'La barra inferior tiene cinco destinos fijos con zonas táctiles de 44 px: Hoy, Roadmap, Wrapped, Buscar y Menú. El botón central dorado se llama «Wrapped 2026» y muestra «Wrapped». Comunidad (Resumen, Ranking, Radar y Sesiones) está en Menú. «Cerrar sesión» va al final del Menú y pide confirmación.',
    prueba: 'Abre la demo en tu teléfono, toca Menú y luego «Cerrar sesión»: te pregunta antes de salir.',
    pruebas: [evidencia.cerrarConEsc, evidencia.barraCelular],
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },
  {
    id: 'P09', nombre: 'Las sesiones en vivo desaparecen', tema: 'B', gravedad: 'Alta', clase: 'demostrado',
    cambio:
      '«Sesiones» está en la cabecera de todas las pantallas, también en el celular. Cuando una sesión está en vivo, Hoy la pone primera y las demás secciones muestran una franja de una línea con «Entrar».',
    prueba: 'Abre Hoy con una sesión en vivo, toca la primera fila y llegas a la ficha de la sesión con su horario.',
    pruebas: [evidencia.enVivo, evidencia.franjaEnVivo],
    enlace: { ruta: conEscenario(rutas.hoy(), 'en-vivo'), texto: 'Hoy con sesión en vivo' },
  },
  {
    id: 'P10', nombre: 'La barra superior sólo muestra un código de versión', tema: 'B', gravedad: 'Alta', clase: 'demostrado',
    cambio:
      'La cabecera del celular muestra «Sesiones» y tu avatar. En las vistas principales, la corona y «OS Agéntico» identifican el producto. El código del deploy sale de la vista del miembro.',
    prueba: 'Mira la cabecera de cualquier pantalla de la demo desde el teléfono.',
    pruebas: [evidencia.enVivo, evidencia.avatarYMarca],
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
  {
    id: 'P11', nombre: 'Zonas táctiles chicas y contenido que pide mouse', tema: 'B', gravedad: 'Media', clase: 'parte',
    cambio:
      'Los botones del sistema tienen un mínimo de 44 px. El Roadmap es una lista vertical: sin tablero de 720 px y sin acciones que sólo aparecen al pasar el mouse.',
    prueba: 'Abre el Roadmap en el teléfono: la semana se lee de arriba abajo, sin desplazar de lado, y cada acción tiene su nombre a la vista.',
    pruebas: [evidencia.retomarMision, evidencia.focoJefe, evidencia.sinDesborde, evidencia.sinDesborde320, evidencia.barraCelular],
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'El radar animado con puntos que hoy sólo informan con hover queda fuera de la demo.',
  },
  {
    id: 'P12', nombre: 'Páginas larguísimas sin jerarquía', tema: 'B', gravedad: 'Media', clase: 'demostrado',
    cambio:
      'Cada pantalla abre con su objeto principal. El Roadmap empieza con la misión actual, su arte y un botón; debajo va la semana en filas y el jefe al final. La ficha se edita desde el encabezado y el Radar se pagina de 25 en 25.',
    prueba: 'Abre el Roadmap: la misión de hoy y su «Continuar» están en la primera pantalla, en compu y en un celular de 390 × 844 px, que es el tamaño que comprueba la prueba (en uno más bajo, como el iPhone SE, hay que bajar un poco).',
    pruebas: [evidencia.alturaEscritorio, evidencia.retomarMision, evidencia.misionPrimeraPantalla, evidencia.unaPantalla, evidencia.alturaRoadmap],
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
  },

  /* C · Entrada y cuenta */
  {
    id: 'P13', nombre: 'La puerta de entrada es buscarse por nombre', tema: 'C', gravedad: 'Alta', clase: 'parte',
    cambio:
      'La entrada dice qué es el OS y ofrece dos caminos visibles: «Iniciar sesión» con correo y «Primera vez aquí». Nadie se busca por nombre ni ve perfiles ajenos antes de entrar.',
    prueba: 'Abre la entrada e inicia sesión con la cuenta de muestra.',
    pruebas: [evidencia.entradaYMuestra],
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
    queda: 'El envío real del formulario y la creación de la cuenta dependen del servidor del OS.',
  },
  {
    id: 'P14', nombre: 'Muro de vinculación que tapa todo', tema: 'C', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Vincular con Skool es un paso con código de un uso, reenvío, vencimiento visible y salida a ayuda. Mientras está pendiente, sigues usando lo que no exige la membresía.',
    prueba: 'Abre la pantalla de vinculación: el código y el reenvío son de muestra.',
    pruebas: [],
    enlace: { ruta: rutas.vincular(), texto: 'Vincular con Skool' },
    queda: 'El envío real del código, su vencimiento y la revisión de conflictos entre cuentas.',
  },
  {
    id: 'P15', nombre: 'Formularios de acceso inconsistentes', tema: 'C', gravedad: 'Media', clase: 'disenado',
    cambio:
      'El mismo mínimo de contraseña al entrar y al crear cuenta, etiquetas unidas a sus campos, autocompletado para los gestores de contraseñas, un ojo que funciona con teclado y la aceptación de términos al crear la cuenta.',
    prueba: 'En «Iniciar sesión», recorre el formulario con Tab y usa el ojo con Enter.',
    pruebas: [],
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
    queda: 'La validación en el servidor y la creación real de cuentas.',
  },
  {
    id: 'P16', nombre: 'Tours que interrumpen y dicen cosas falsas', tema: 'C', gravedad: 'Media', clase: 'demostrado',
    cambio: 'Sin tour modal. La primera vez, Hoy muestra tres primeros pasos que se marcan solos cuando los haces.',
    prueba: 'Abre Hoy como cuenta nueva: ves los tres primeros pasos en vez de un tour.',
    pruebas: [evidencia.primerosPasos],
    enlace: { ruta: conEscenario(rutas.hoy(), 'primera-vez'), texto: 'Hoy, primera vez' },
  },
  {
    id: 'P17', nombre: 'Cerrar sesión deja rastros', tema: 'C', gravedad: 'Baja', clase: 'demostrado',
    cambio:
      '«Cerrar sesión» pide confirmación y borra lo que la demo guardó en ese navegador para tu cuenta: guardados, progreso, conversaciones y las páginas que la app instalable había guardado para abrir sin conexión. La otra cuenta de muestra empieza con sus propios datos.',
    prueba: 'Guarda una fuente, cierra sesión desde Menú y entra con la otra cuenta de muestra: no ves nada de la anterior.',
    pruebas: [evidencia.borrarCuenta, evidencia.salidaOtraPestana],
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },

  /* D · Consistencia y sistema visual */
  {
    id: 'P18', nombre: 'Lo mismo con varios nombres', tema: 'D', gravedad: 'Alta', clase: 'demostrado',
    cambio:
      'El glosario fija un nombre por sección, como Roadmap, Buscar, Resumen, Ranking, Mis cosas y Wrapped 2026. Los títulos conservan esos nombres. En la barra del celular se lee «Wrapped» y el nombre accesible sigue siendo «Wrapped 2026».',
    prueba: 'Compara el glosario con el Menú y con los títulos de cada pantalla.',
    pruebas: [evidencia.buscarYVolver, evidencia.glosarioYTitulos],
    enlace: { ruta: `${rutas.mapa()}#glosario`, texto: 'Glosario' },
  },
  {
    id: 'P19', nombre: 'No hay sistema de diseño', tema: 'D', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Las pantallas comparten tokens de color, espacio, radios y cristal líquido. La tipografía también se define en tokens: Outfit Variable en pesos 250 y 300 para títulos y Manrope Variable para la interfaz. Se reutilizan los componentes de región, espera de IA, pestañas, fila, tarjeta y diálogo.',
    prueba: 'Abre el sistema de diseño y compara cada componente con cualquier pantalla de la demo.',
    pruebas: [evidencia.esperaIslas, evidencia.coloresConTokens],
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
    queda: 'El contrato verifica los colores tokenizados y la prueba de espera cubre las islas. Queda migrar los colores directos de BarraVida, MisionActual, ResumenJefe y VistaJefe, y comprobar la reutilización visual, los espacios y los radios.',
  },
  {
    id: 'P20', nombre: 'Tipografía e iconografía rotas', tema: 'D', gravedad: 'Media', clase: 'parte',
    cambio:
      'Outfit Variable da forma a los títulos con pesos 250 y 300 y un acento dorado champaña en redonda. Manrope Variable se usa en la interfaz y alinea las cifras con numerales tabulares. Press Start 2P queda reservada para el juego. Las tres familias se sirven desde el mismo dominio y la interfaz usa un solo set de íconos de línea.',
    prueba: 'En el sistema de diseño puedes ver la escala tipográfica, las muestras de las tres familias y el set completo de íconos.',
    pruebas: [evidencia.tipografiaEIconos],
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
    queda: 'El contrato comprueba las tres fuentes web locales y el origen de los íconos. Falta retirar el respaldo Segoe UI del token de interfaz y probar en el navegador la carga de fuentes, sus pesos y los numerales tabulares.',
  },
  {
    id: 'P21', nombre: 'Contraste bajo y letra muy chica', tema: 'D', gravedad: 'Media', clase: 'parte',
    cambio:
      'El texto secundario nunca baja de #8F9996 (4,9:1 sobre la superficie más clara) y no hay etiquetas en mayúsculas monoespaciadas. El texto funcional mide 13 px o más; la única excepción son los nombres de la barra inferior, que bajan a 12 px sólo en pantallas de menos de 375 px de ancho para no partirse.',
    prueba: 'En el sistema de diseño, cada color de texto muestra su contraste medido.',
    pruebas: [evidencia.axeBuscar, evidencia.contrasteTokens, evidencia.estiloEtiquetas, evidencia.fuenteDelJefe],
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
    queda: 'Se comprueban los contrastes de los pares de tokens, el mínimo de 13 px de texto XS y la accesibilidad de Buscar. Falta verificar tamaño y contraste efectivos en cada vista, incluidas las capas translúcidas y la barra inferior angosta.',
  },
  {
    id: 'P22', nombre: 'Inglés y spanglish sueltos', tema: 'D', gravedad: 'Baja', clase: 'demostrado',
    cambio: 'Ranking en vez de Leaderboard, puestos como «1.º», Plantillas en vez de templates y «aquí» en los rótulos.',
    prueba: 'Abre Ranking y Beneficios para ver los puestos y la pestaña Plantillas. El contrato busca en la interfaz el vocabulario antiguo que señala el informe.',
    pruebas: [evidencia.formatoCifras, evidencia.vocabularioActual],
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
  },

  /* E · Estados, avisos y errores */
  {
    id: 'P23', nombre: 'Errores que parecen «no hay nada»', tema: 'E', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Cada lectura distingue dato, vacío y fallo. Guardar sólo queda marcado cuando el servidor confirma; si falla, vuelve a su estado anterior y te dice qué pasó.',
    prueba: 'Abre la fuente con el guardado fallando y toca «Guardar»: el botón vuelve atrás y aparece el aviso.',
    pruebas: [evidencia.falloGuardado, evidencia.buscarVacio],
    enlace: { ruta: conEscenario(fuente, 'error-guardado'), texto: 'Fuente con guardado fallido' },
    queda: 'La diferencia entre una lectura vacía y una fallida en el resto de las secciones.',
  },
  {
    id: 'P24', nombre: 'Error global pensado para programadores', tema: 'E', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Cada región tiene su propio límite de error: si una tarjeta falla, las vecinas siguen funcionando y sólo ella dice qué pasó, en lenguaje de persona, con «Reintentar».',
    prueba: 'Abre Hoy con una región fallando: sólo «Lo que BenjaBot encontró» muestra el error; la misión y la sesión siguen ahí.',
    pruebas: [evidencia.falloHallazgo],
    enlace: { ruta: conEscenario(rutas.hoy(), 'error-region'), texto: 'Hoy con una región fallando' },
    queda: 'El mismo comportamiento en el resto de las secciones.',
  },
  {
    id: 'P25', nombre: 'Pantallas en blanco al cambiar de sección', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'Cada página llega con su estructura en el HTML y las regiones que esperan datos muestran un esqueleto común, nunca una pantalla vacía.',
    prueba: 'Abre Buscar con la red lenta y escribe una consulta: ves el esqueleto mientras llegan los resultados.',
    pruebas: [evidencia.lecturaLenta, evidencia.reintentarApi],
    enlace: { ruta: conEscenario(rutas.buscar(), 'lento'), texto: 'Buscar con red lenta' },
    queda: 'La prueba verifica la demora de la lectura y que la estructura sigue visible ante un fallo. Falta comprobar cuándo aparece el esqueleto y los estados de Radar y Beneficios con red lenta.',
  },
  {
    id: 'P26', nombre: 'Esperas con IA sin estimación', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'El patrón de la forja, que ya funcionaba bien, pasa a toda espera de IA: reloj transcurrido y «suele tardar…».',
    prueba: 'Pregúntale a BenjaBot con la respuesta lenta: ves el reloj y la duración típica, y puedes detenerla.',
    pruebas: [evidencia.flujo40, evidencia.detenerFlujo],
    enlace: { ruta: conEscenario(rutas.buscar({ q: preguntaEjemplo }), 'ia-40s'), texto: 'Buscar con respuesta de 40 s' },
    queda: 'Falta comprobar en pantalla el reloj y la estimación. El check-in, el escaneo del Radar y el borrador de la ficha quedan pendientes.',
  },
  {
    id: 'P27', nombre: 'Salidas de error pobres e inconsistentes', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'Todo error dice qué pasó y ofrece «Reintentar». Lo que se borra ofrece «Deshacer» y los diálogos son del OS, no del navegador. Si pierdes conexión al abrir una ruta que la PWA aún no ha guardado, ves «Sin conexión» y puedes reintentar esa misma ruta cuando vuelva la red.',
    prueba: 'En Hoy, con la región fallando, toca «Reintentar» en la tarjeta que falló.',
    pruebas: [evidencia.reintentarApi, evidencia.reintentarSinConexion],
    enlace: { ruta: conEscenario(rutas.hoy(), 'error-region'), texto: 'Hoy con una región fallando' },
    queda: 'La prueba cubre reintentos en Buscar y Hoy. Falta comprobar «Deshacer», el borrado de conversaciones y la salida del Radar.',
  },
  {
    id: 'P28', nombre: 'El chat no acompaña la respuesta', tema: 'E', gravedad: 'Media', clase: 'parte',
    cambio:
      'La conversación sigue el texto sólo si estás al final. Si subes, aparece «Ir al final». «Detener» corta la respuesta y conserva lo que ya llegó.',
    prueba: 'Pregúntale algo a BenjaBot, sube mientras responde y toca «Detener».',
    pruebas: [evidencia.detenerFlujo, evidencia.falloConversacion],
    enlace: { ruta: conEscenario(rutas.buscar({ q: preguntaEjemplo }), 'ia-40s'), texto: 'Buscar con respuesta de 40 s' },
    queda: 'Está probado que se puede detener el flujo conservando el texto. Falta verificar el desplazamiento automático y «Ir al final».',
  },

  /* F · Por sección */
  {
    id: 'P29', nombre: 'Buscar', tema: 'F', gravedad: 'Media', clase: 'parte',
    cambio:
      'Cualquier texto inicia una búsqueda, también si termina en signo de pregunta, en los cuatro tipos y con video incluido; si no hay coincidencias, lo dice y no lo confunde con un error. La primera fila es «Preguntarle a BenjaBot: tu texto», una acción explícita que conserva lo que escribiste. El modelo se elige dentro de la conversación.',
    prueba: 'Busca «primera reunión?», con signo de pregunta: hay resultados y no te desvía a una pregunta. Filtra por video: aparece la clase en video. Luego pregúntale a BenjaBot desde la primera fila.',
    pruebas: [evidencia.resultadosBuscar, evidencia.buscarYVolver],
    enlace: { ruta: rutas.buscar({ q: 'primera reunión?', tipo: 'video' }), texto: 'Buscar «primera reunión?» en video' },
    queda: 'Las pruebas de catálogo comprueban las coincidencias y facetas para una consulta con signo de pregunta, y el recorrido abre la conversación. Falta probar el selector de modelo y todos los filtros en pantalla.',
  },
  {
    id: 'P30', nombre: 'Qué me perdí', tema: 'F', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Se llama Resumen. La semana va en la dirección, con anterior y siguiente, y las cifras muestran el periodo que devolvió el servidor. «Ocultar equipo» oculta a todo el equipo.',
    prueba: 'Abre Resumen: la semana está en la dirección y en el título.',
    pruebas: [evidencia.periodoResumen],
    enlace: { ruta: rutas.resumen(), texto: 'Resumen' },
    queda: 'Cambiar de semana con datos de otra semana y el filtro por rol.',
  },
  {
    id: 'P31', nombre: 'Leaderboard y Mi perfil', tema: 'F', gravedad: 'Baja', clase: 'parte',
    cambio:
      'El ranking siempre devuelve tu fila, aunque estés fuera del top, y el Ranking la fija al pie. La respuesta trae el periodo que pediste.',
    prueba: 'Abre Ranking: tu fila aparece al pie con tu puesto. El JSON de /api/ranking/ también la trae.',
    pruebas: [evidencia.filaPropia, evidencia.filaOtraIdentidad],
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
    queda: 'El mismo puesto en Mi perfil, las filas del simulador y abrir los comentarios de la actividad.',
  },
  {
    id: 'P32', nombre: 'Roadmap', tema: 'F', gravedad: 'Alta', clase: 'parte',
    cambio:
      'Una sola forma de cambiar de semana. «Regenerar» va aparte, con confirmación y diciendo qué se pierde. El alta pide tres preguntas y el resto es opcional en «Afinar mi ficha», sin porcentajes técnicos.',
    prueba: 'Cambia de semana en el Roadmap y toca «Regenerar»: te pide confirmar y te dice qué pierdes.',
    pruebas: [evidencia.montaje, evidencia.regenerarDialogo, evidencia.focoDialogos],
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap' },
    queda: 'El formulario original de 21 campos y regenerar con datos reales.',
  },
  {
    id: 'P33', nombre: 'Radar', tema: 'F', gravedad: 'Media', clase: 'parte',
    cambio:
      'El Radar abre con la búsqueda y se pagina de 25 en 25 con cursor. Cada página tiene su dirección, así que la página 20 se abre directo.',
    prueba: 'Abre la página 20 del Radar: trae los últimos 25 miembros, sin repetidos.',
    pruebas: [evidencia.paginarRadar, evidencia.alturaRadar],
    enlace: { ruta: rutas.radar({ pagina: 20 }), texto: 'Radar, página 20' },
    queda: 'La explicación de la señal y el radar animado.',
  },
  {
    id: 'P34', nombre: 'Beneficios', tema: 'F', gravedad: 'Media', clase: 'disenado',
    cambio:
      'Convenios primero, dos niveles de navegación como máximo, candados que de verdad bloquean y la fecha de los datos a la vista.',
    prueba: 'Abre Beneficios: los convenios están arriba y cada uno dice a qué fecha corresponden sus datos.',
    pruebas: [],
    enlace: { ruta: rutas.beneficios(), texto: 'Beneficios' },
    queda: 'Los filtros y el catálogo completo de plantillas y fondos.',
  },
  {
    id: 'P35', nombre: 'Wrapped', tema: 'F', gravedad: 'Media', clase: 'parte',
    cambio:
      'El aviso de Wrapped es una fila cerrable dentro de Hoy, con los colores del sistema. Wrapped 2026 dejó de tapar la parte de arriba de cada sección y pasó a tener un acceso fijo y visible, con un botón dorado al centro de la barra del celular y junto a la fecha en la cabecera de escritorio. Adentro recorres cinco tarjetas con las cifras de la muestra, tu personaje del Roadmap, tu personalidad imperial, tu progreso y el resumen. Avanzas con los botones, un toque o las flechas, y pausas con la barra espaciadora. Desde el resumen puedes compartir el enlace al Wrapped.',
    prueba: 'Cierra el aviso en Hoy y recorre las secciones. El aviso sigue cerrado y el botón dorado sigue a la vista. Abre Wrapped y comparte desde el resumen. Vence al jefe y vuelve a mirar tus cifras para ver cómo cambian los puntos y los jefes vencidos.',
    pruebas: [
      evidencia.progresoYWrapped,
      evidencia.avisoWrapped,
      { archivo: 'tests/e2e/wrapped.spec.ts', titulo: 'Wrapped comparte la personalidad activa y el enlace limpio con el sistema' },
      { archivo: 'tests/e2e/wrapped.spec.ts', titulo: 'Wrapped copia el enlace y anuncia Enlace copiado como respaldo' },
    ],
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
    queda: 'Exportar una tarjeta individual y reunir el historial anual. La demo muestra puntos acumulados, progreso del plan actual y posición de los últimos 30 días.',
  },
  {
    id: 'P36', nombre: 'Upsell permanente en el menú', tema: 'F', gravedad: 'Baja', clase: 'disenado',
    cambio:
      'La oferta anual sale del menú. Sólo la ve quien no es anual, en Beneficios, y es un enlace, no un desplegable dentro de otro control.',
    prueba: 'Abre el Menú: no hay tarjeta de oferta.',
    pruebas: [],
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
    queda: 'Mostrar u ocultar la oferta según el plan de cada cuenta.',
  },

  /* G · Accesibilidad */
  {
    id: 'P37', nombre: 'Accesibilidad básica ausente', tema: 'G', gravedad: 'Media', clase: 'demostrado',
    cambio:
      'Un h1 por página y encabezados en orden, el destino activo anunciado, foco visible, y diálogos que atrapan el foco, se cierran con Esc y lo devuelven al control que los abrió.',
    prueba: 'Recorre una pantalla con Tab: el foco se ve siempre. Abre «Cerrar sesión» en el Menú y ciérralo con Esc.',
    pruebas: [evidencia.primerTab, evidencia.cerrarConEsc, evidencia.focoJefe, evidencia.focoDialogos, evidencia.axeBuscar],
    enlace: { ruta: rutas.menu(), texto: 'Menú' },
  },
  {
    id: 'P38', nombre: 'Movimiento y sonido sin control', tema: 'G', gravedad: 'Baja', clase: 'parte',
    cambio:
      'El movimiento sólo acompaña cambios de estado y se queda quieto con «reducir movimiento». El audio empieza apagado.',
    prueba: 'Activa «reducir movimiento» en tu sistema y da un golpe al jefe: el cambio se marca sin animación.',
    pruebas: [evidencia.sinMovimiento],
    enlace: { ruta: rutas.jefe(), texto: 'Jefe de la semana 2' },
    queda: 'El sonido del Wrapped: la demo no reproduce audio.',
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
    ahora: 'Hoy, Roadmap, Wrapped, Buscar y Menú en la barra inferior, con Wrapped en dorado al centro. Sesiones y la corona quedan en la cabecera.',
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

interface Hallazgo extends Pick<Problema, 'id' | 'clase' | 'enlace' | 'pruebas' | 'queda'> {
  titulo: string;
  visto: string;
  resuelto: string;
  metodos: 1 | 2 | 3 | '1 a 2';
}

/** Numeración y métodos de la tabla «Lo que el informe oficial NO dice», en notas/auditoria/consolidada.md. */
export const NUEVOS: Hallazgo[] = [
  {
    id: 'N01',
    titulo: 'Markdown crudo e IDs internos en los extractos',
    visto: 'Buscar y Qué me perdí muestran corchetes, barras invertidas e IDs internos (Escritorio/10-buscar.png, 11-buscar-resultados.png y 20-que-me-perdi.png).',
    resuelto: 'Buscar presenta los extractos del catálogo ficticio como texto plano. El contrato comprueba que esos extractos estén libres de marcas e IDs del catálogo.',
    clase: 'parte',
    queda: 'La prueba usa datos ficticios ya limpios. Falta sanear y comprobar los extractos que lleguen del OS real.',
    enlace: { ruta: rutas.buscar({ q: preguntaEjemplo }), texto: 'Buscar «primera reunión»' },
    metodos: 3,
    pruebas: [evidencia.datosLegibles],
  },
  {
    id: 'N02',
    titulo: 'Dos colores de acción compitiendo',
    visto: 'Verde y dorado se turnan como color de acción. Beneficios llega a cuatro botones rellenos y el control para quitar un guardado también es dorado (Escritorio/50-beneficios-catalogo.png y Celular/30-mis-cosas-guardados.png).',
    resuelto: 'El sistema asigna verde al botón principal y usa dorado para logros, nivel y XP. El único control dorado es el acceso a Wrapped 2026, porque muestra lo que ganó la cuenta. Beneficios presenta su catálogo con pestañas y enlaces.',
    clase: 'parte',
    queda: 'El contrato comprueba el verde del botón principal y vigila el dorado en los fondos de controles. Queda retirar el halo dorado del enlace Tuyo y comprobar cuántas acciones principales muestra cada vista.',
    enlace: { ruta: rutas.sistema(), texto: 'Sistema de diseño' },
    metodos: 3,
    pruebas: [evidencia.coloresDeAccion],
  },
  {
    id: 'N03',
    titulo: 'El degradado violeta del Wrapped',
    visto: 'La franja violeta y azul con halo aparece encima de Buscar (Celular/10-buscar.png). En esa captura, el campo empieza al 50 % del alto y el primer resultado al 79 %.',
    resuelto: 'El anuncio pasa a una fila cerrable dentro de la agenda de Hoy, con los colores del sistema. Se comprueba que el estado de cierre se guarde.',
    clase: 'parte',
    queda: 'El contrato vigila los degradados de color y la prueba de estado confirma que se guarda el cierre. Falta comprobar en el navegador que el anuncio aparece como fila en Hoy y no se monta en otras vistas.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy, agenda' },
    metodos: 3,
    pruebas: [evidencia.progresoYWrapped, evidencia.degradados],
  },
  {
    id: 'N04',
    titulo: 'Cifras y estados que parecen contradecirse',
    visto: 'Una temporada figura como completada con 2 de 15 acciones y 0 de 4 jefes, el perfil muestra dos conteos de publicaciones y el resumen mezcla periodos (Escritorio/60-roadmap-plan.png, Escritorio/80-mi-perfil.png y Celular/20-que-me-perdi.png).',
    resuelto: 'El historial distingue «Terminó el plazo» de «Completaste». Resumen muestra las fechas junto a las cifras, y la prueba confirma el periodo de los conteos y los destacados.',
    clase: 'parte',
    queda: 'Falta verificar automáticamente las etiquetas del historial y confirmar con el equipo qué representa cada conteo del perfil original.',
    enlace: { ruta: rutas.roadmap({ vista: 'historial' }), texto: 'Historial del Roadmap' },
    metodos: 3,
    pruebas: [evidencia.periodoResumen],
  },
  {
    id: 'N05',
    titulo: 'Rótulos en mayúsculas espaciadas',
    visto: 'El login rotula «EMAIL» y «CONTRASEÑA» en mayúsculas. Buscar repite ese tratamiento en títulos como «TUS CHATS» (02-login-movil.png y Escritorio/10-buscar.png).',
    resuelto: 'El formulario muestra «Correo» y «Contraseña» con Manrope. Buscar rotula sus conversaciones en frase.',
    clase: 'demostrado',
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
    metodos: 3,
    pruebas: [evidencia.estiloEtiquetas],
  },
  {
    id: 'N06',
    titulo: 'Tarjetas dentro de tarjetas',
    visto: 'El plan apila hasta cuatro niveles de tarjetas y usa una franja lateral gruesa para resaltar contenido (Celular/60-roadmap-plan-completa.png).',
    resuelto: 'Las misiones de la semana son filas de una lista. Al expandir una fila, sus pasos se muestran debajo, dentro de la misma misión.',
    clase: 'disenado',
    queda: 'Falta una prueba que compruebe la estructura visual de la lista y sus niveles.',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap, misiones de la semana' },
    metodos: 3,
    pruebas: [],
  },
  {
    id: 'N07',
    titulo: 'Sesiones duplicadas y sin un horario claro',
    visto: 'La misma pantalla lista sesiones arriba y en el menú de escritorio, con tiempos como «en 71 horas» y «en 3 días» (Escritorio/10-buscar.png).',
    resuelto: 'La agenda vive en Sesiones. La cabecera y el menú enlazan a ella, y la ficha indica día, hora de inicio y hora de fin. Desde las 24 horas, el formato relativo usa la fecha.',
    clase: 'demostrado',
    enlace: { ruta: rutas.sesiones(), texto: 'Sesiones' },
    metodos: 3,
    pruebas: [evidencia.enVivo, evidencia.zonaHoraria, evidencia.tiempoRelativo, evidencia.lateralSinSesiones],
  },
  {
    id: 'N08',
    titulo: 'Botones y pestañas partidos a 390 px',
    visto: '«Hazlo con BenjaBot» cae en tres líneas dentro de una fila de tres botones y las pestañas se apilan (Celular/60-roadmap-plan-completa.png).',
    resuelto: '«Hazlo con BenjaBot» tiene su propio enlace al pie de los pasos. Las pestañas del sistema conservan el rótulo en una línea y permiten desplazarse dentro de la tira.',
    clase: 'demostrado',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap en celular' },
    metodos: 3,
    pruebas: [evidencia.sinDesborde, evidencia.barraCelular],
  },
  {
    id: 'N09',
    titulo: 'Monoespaciada en etiquetas y enlaces',
    visto: 'La tipografía monoespaciada aparece en enlaces y metadatos como «Ir a mi perfil» o una etiqueta que junta «General» con el número de publicaciones (Escritorio/10-buscar.png).',
    resuelto: 'La interfaz y las cifras tabulares usan Manrope. Press Start 2P queda reservada a elementos del juego.',
    clase: 'demostrado',
    enlace: { ruta: rutas.sistema(), texto: 'Tipografía del sistema' },
    metodos: 3,
    pruebas: [evidencia.fuenteDelJefe],
  },
  {
    id: 'N10',
    titulo: 'Puntuación de plantilla',
    visto: 'Se repiten puntos medios, flechas pegadas al texto y rayas largas. Se ven ejemplos en 02-login-movil.png, Escritorio/20-que-me-perdi.png y Celular/60-roadmap-plan-completa.png.',
    resuelto: 'Iniciar sesión usa enlaces con texto propio y las acciones del Roadmap usan íconos separados del rótulo. Los contratos revisan la puntuación del catálogo, los datos de la propuesta y los textos de Astro.',
    clase: 'parte',
    queda: 'El contrato revisa los textos de Astro y los datos de la propuesta. Falta quitar el punto medio del título que el marco de la demo añade a cada pestaña.',
    enlace: { ruta: rutas.ingresar(), texto: 'Iniciar sesión' },
    metodos: 2,
    pruebas: [evidencia.sinRayas, evidencia.puntuacion],
  },
  {
    id: 'N11',
    titulo: 'Halos y brillos como decoración',
    visto: 'El banner, el campo de búsqueda y los botones compiten con brillos de color (Escritorio/10-buscar.png).',
    resuelto: 'El banner se retira de Buscar. El campo y su botón conservan un resplandor verde para señalar la acción principal y el foco.',
    clase: 'disenado',
    queda: 'Todavía hay halos en reposo. Falta verificar visualmente si el énfasis que queda compite con el contenido.',
    enlace: { ruta: rutas.buscar(), texto: 'Buscar con BenjaBot' },
    metodos: 3,
    pruebas: [],
  },
  {
    id: 'N12',
    titulo: 'La entrada no explica qué es el OS',
    visto: 'La bienvenida omite «OS Agéntico» y su propósito, muestra «#1» y «19.583+» sin fuente y deja la mitad inferior negra (00-entrada-buscar-perfil-movil.png).',
    resuelto: 'El marco de entrada muestra la corona y «OS Agéntico», explica que puedes retomar tu misión, encontrar clases y revisar sesiones, y coloca el formulario debajo de la marca en celular.',
    clase: 'demostrado',
    enlace: { ruta: rutas.ingresar(), texto: 'Entrada al OS Agéntico' },
    metodos: 3,
    pruebas: [evidencia.entradaYMuestra],
  },
  {
    id: 'N13',
    titulo: 'Cuatro coronas y lenguajes visuales',
    visto: 'La corona cambia de forma entre pantallas. Conviven una portada con degradado, pixel art, ilustración low-poly y el rojo del perfil antiguo (Escritorio/90-wrapped-portada.png, 91-wrapped-historia.png y 95-perfil-otro-miembro-pagina-vieja.png).',
    resuelto: 'El marco de la demo y el de entrada comparten el componente Corona. Wrapped y el perfil ajeno usan el mismo marco; la ilustración y la tipografía de juego siguen asociadas al Roadmap.',
    clase: 'parte',
    queda: 'El contrato comprueba que los marcos comparten el archivo de corona. Falta revisar la consistencia visual de los marcos de Wrapped y del perfil ajeno y terminar de aplicar tokens al Roadmap.',
    enlace: { ruta: rutas.miembro(IDS.miembroDestacado), texto: 'Perfil de otro miembro' },
    metodos: 2,
    pruebas: [evidencia.coronaUnica, evidencia.coloresConTokens, evidencia.fuenteDelJefe],
  },
  {
    id: 'N14',
    titulo: 'Formatos distintos para puntos y puestos',
    visto: 'Dentro del Ranking conviven «18.734» y «8496», y se usa «#» tanto para puestos como para puntos (Celular/40-leaderboard.png y Escritorio/10-buscar.png).',
    resuelto: 'El Ranking usa las mismas funciones de formato al mostrar la tabla inicial, cambiar de periodo y presentar tu fila. Los puntos llevan separador de miles y «pts», y los puestos usan ordinales como «214.º».',
    clase: 'demostrado',
    enlace: { ruta: rutas.ranking(), texto: 'Ranking' },
    metodos: 2,
    pruebas: [evidencia.formatoCifras],
  },
  {
    id: 'N15',
    titulo: 'Cifras prominentes sin contexto',
    visto: 'El Roadmap repite cifras grandes con etiquetas pequeñas que explican poco sobre el avance de la semana (Celular/60-roadmap-plan.png).',
    resuelto: 'La semana muestra tiempo usado frente al disponible y cada misión lleva su duración y XP. Las pruebas comprueban las unidades de tiempo y de puntos.',
    clase: 'parte',
    queda: 'Falta comprobar cómo se presentan juntas la cifra y su explicación, y revisar las demás pantallas que usan este patrón.',
    enlace: { ruta: rutas.roadmap(), texto: 'Roadmap, presupuesto semanal' },
    metodos: 1,
    pruebas: [evidencia.duracion, evidencia.formatoCifras],
  },
  {
    id: 'N16',
    titulo: 'El objeto principal llega tarde',
    visto: 'El banner y otros bloques preceden a la tarea de la pantalla (Celular/30-mis-cosas-guardados.png y Celular/50-beneficios-catalogo.png).',
    resuelto: 'Buscar abre con su campo y el Roadmap presenta la misión actual al comienzo de la semana. La prueba de altura incluye ambas vistas a 1440 × 900.',
    clase: 'demostrado',
    enlace: { ruta: rutas.buscar(), texto: 'Buscar con BenjaBot' },
    metodos: 2,
    pruebas: [evidencia.alturaEscritorio, evidencia.misionPrimeraPantalla, evidencia.unaPantalla],
  },
  {
    id: 'N17',
    titulo: 'Bordes y anchos dispares entre secciones',
    visto: 'Mis cosas y Beneficios empiezan en líneas distintas a 1440 px (Escritorio/32-mis-cosas-ideas.png frente a 52-beneficios-fondos.png).',
    resuelto: 'Mis cosas y Beneficios usan el mismo marco Demo y su ancho normal, con un margen de pantalla común. El marco también admite variantes de lectura y ancho completo.',
    clase: 'disenado',
    queda: 'Falta medir la alineación de ambas secciones, además de revisar las variantes de ancho.',
    enlace: { ruta: rutas.misCosas('ideas'), texto: 'Mis cosas, Ideas' },
    metodos: 2,
    pruebas: [],
  },
  {
    id: 'N18',
    titulo: 'Posible desborde horizontal del Radar',
    visto: 'Dos métodos señalaron un posible desborde a 390 px (Celular/70-radar-completa.png). La auditoría lo dejó a confirmar.',
    resuelto: 'La demo reemplaza el radar animado por un directorio paginado. Sus fichas pueden encoger y partir texto largo.',
    clase: 'demostrado',
    enlace: { ruta: rutas.radar(), texto: 'Directorio del Radar' },
    metodos: 2,
    pruebas: [evidencia.sinDesborde],
  },
  {
    id: 'N19',
    titulo: 'Detalles de lectura y estados vacíos',
    visto: 'La auditoría reúne líneas largas, huecos en estados vacíos, gris sobre color, texto tapado por la barra, énfasis en titulares y comillas rectas. Hay ejemplos en Escritorio/10-buscar.png, Escritorio/70-radar.png y Celular/52-beneficios-fondos.png.',
    resuelto: 'Buscar muestra un mensaje breve cuando la consulta no devuelve coincidencias. La prueba verifica que ese estado se distinga de un error. La prosa comparte un ancho de lectura de 65 ch, con ajustes de hasta 75 ch.',
    clase: 'parte',
    queda: 'Se comprueba el límite de 75 ch para la prosa y el mensaje sin coincidencias. Falta verificar los huecos, el contraste sobre color, el texto tapado al desplazar, el énfasis de los titulares y las comillas.',
    enlace: { ruta: conEscenario(rutas.buscar({ q: preguntaEjemplo }), 'vacio'), texto: 'Buscar sin coincidencias' },
    metodos: '1 a 2',
    pruebas: [evidencia.buscarVacio, evidencia.anchoDeLectura],
  },
];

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
    beneficio: 'Hoy te saluda por tu nombre, «Hola, Camila» en la cuenta de muestra, y te muestra el paso exacto para retomar tu misión.',
    enlace: { ruta: rutas.hoy(), texto: 'Hoy' },
  },
] as const;
