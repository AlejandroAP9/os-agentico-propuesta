# Contratos de las islas

Las páginas y los componentes Astro generan el marcado inicial. Los módulos de `src/interactions/` montan
cada isla sobre su raíz `[data-isla]`. Las islas que consultan o escriben datos reciben el adaptador de
`src/interactions/adaptador.ts`. Los selectores `data-action` y `data-region` enlazan el marcado con los
módulos, que conservan las clases y actualizan texto, enlaces y atributos. Los botones que no envían
formularios usan `type="button"`. La raíz queda marcada con `data-montado="true"` tras inicializarse.

## Datos de la demo en el cliente

Buscar, Radar, Ranking, conversación, guardados y el hallazgo de Hoy leen o escriben mediante `DatosOS`.
Ranking recibe la identidad visible de cada fila, incluidas las iniciales. Las citas incluyen título, tipo, autor
y, si existe, duración. El servidor obtiene esos datos de los catálogos de muestra. El HTML inicial de páginas
prerenderizadas puede usar el mismo contenido de muestra desde el frontmatter de Astro.

Importaciones directas de `src/data` en los módulos TypeScript de las islas y componentes:

| Módulo | Importa | Uso en la demo |
|---|---|---|
| `interactions/estado-demo.ts` | `data/progreso-demo` | Inicializa y migra las partidas ficticias de `localStorage`. |
| `interactions/jefe.ts` | `data/roadmap` | Aplica las reglas del jefe de muestra a la partida local. |
| `interactions/progreso-marco.ts` | `data/miembros`, `data/roadmap` | Actualiza el progreso local y alterna las dos identidades de muestra precompiladas en el marco. |
| `components/hoy/hoy.ts` | `data/roadmap` | Proyecta la próxima acción del plan de muestra según los pasos guardados localmente. |

En el OS real, la identidad autenticada y el plan de cada cuenta se cargarían desde el servidor. Aquí el plan
de muestra es fijo y las islas pueden actualizar el progreso de inmediato con el estado local compartido.

## App instalable (PWA)

- **instalar** (`montarInstalar`). La raíz `data-isla="instalar"` empieza oculta en el Menú del celular.
  `beforeinstallprompt` habilita el botón `data-action="instalar"`. Safari en iPhone o iPad muestra
  `data-region="instrucciones"` con el paso de instalación manual. En modo autónomo o tras instalar, se oculta la fila.
- **aviso-instalar** (`montarAvisoInstalar`). Importa `AvisoInstalar.astro` en `Demo.astro` y monta
  `<AvisoInstalar />` antes de `<nav class="barra">`. Comparte la detección y el evento de instalación con la fila
  del Menú. A partir de los 4 segundos, el diálogo aparece sobre la barra móvil sin mover el foco. «Cerrar» y Escape
  guardan en `localStorage` la fecha de cierre durante 30 días. Se oculta en modo autónomo, al instalar, mientras
  haya otro diálogo o popover abierto, con un campo de texto enfocado, durante una respuesta de BenjaBot
  y a partir de 900 px. Al enfocar un campo, se oculta sin iniciar la pausa de 30 días. Queda fuera de
  `/demo/buscar/conversacion/`, de `/sin-conexion/` y de las pruebas automáticas salvo que se active
  con `navigator.webdriver = false` mediante `addInitScript`.
- **service worker** (`registrarServiceWorker`). `npm run build` versiona el worker en
  `.vercel/output/static/sw.js`, que usa `vercel deploy --prebuilt`. Cada versión separa los recursos y
  la reserva «Sin conexión» de las navegaciones públicas visitadas. Sólo el HTML de rutas permitidas sin consulta
  se guarda como navegación, con un límite de 30 entradas. Se respetan `Cache-Control: private` y `no-store`.
  `limpiarCacheNavegacion()` borra las páginas visitadas y el caché mixto de la versión anterior si existe.
- **reintentar** (`montarReintentar`). El formulario `data-isla="reintentar"` de «Sin conexión» recarga
  la URL solicitada. Si falta el módulo, el envío GET del formulario vuelve a pedir la página.

## Buscar, Radar y Ranking

Las tres raíces llevan `data-region="resultados" aria-busy="false" data-estado="lleno"` **en un descendiente**. Dentro van `data-region="cargando" hidden` (esqueleto), `data-region="vacio" hidden` (mensaje y acciones), `data-region="error" hidden` (incluye `data-region="mensaje-error"` y botón `data-action="reintentar"`), `data-region="lleno"` y `data-region="aviso" role="status"`. Al cargar, la isla reserva la altura anterior. Las plantillas usan `<template data-region="fila">` con un único elemento raíz.

- **buscar** (`montarBuscar`). `data-isla="buscar"`, `<form data-action="buscar">`, `<input data-action="consulta" name="q" type="search"` con etiqueta, y controles `data-action="tipo" data-tipo="todos|post|comentario|clase|video" aria-pressed="true|false"`. Antes de los resultados va `<a data-action="preguntar" hidden>`. En «vacío» incluye botón `data-action="quitar-filtro"` y `data-region="mensaje-vacio"`. En «lleno», `data-region="lista"` y, después de la lista, `<button type="button" data-action="ver-mas" hidden>Ver más</button>`. La plantilla de fila contiene `<a data-region="enlace">` (nombre del resultado), `data-region="extracto"` y opcionalmente `data-region="tipo-fuente"`. Los contadores opcionales llevan `data-faceta="<tipo>"`. La fila clonada recibe `data-tipo`. Escribir reemplaza la URL, Enter y los filtros crean una entrada en el historial. «Preguntarle a BenjaBot» abre un hilo local nuevo y deja la pregunta pendiente en `sessionStorage` por identidad e hilo. El aviso anuncia la cantidad cargada y el total, por ejemplo «10 de 33 resultados». «Ver más» agrega la página siguiente al final de la lista.
- **radar** (`montarRadar`). `data-isla="radar"`, `<form data-action="filtrar">` con `<input data-action="consulta" name="q" type="search"` etiquetado. `data-region="lista"` dentro de «lleno». La plantilla contiene `<a data-region="enlace">` (nombre) y opcionalmente `data-region="rol"`, `data-region="ofrece"`, `data-region="busca"`. Botones `data-action="anterior"` (inicialmente disabled) y `data-action="siguiente"`, `<form data-action="ir-pagina">` con `<input data-action="pagina" type="number" min="1" required` etiquetado y botón de envío «Ir a la página». `data-region="paginacion" role="status"`. Actualiza página, filtro, lista y posición al volver.
- **ranking** (`montarRanking`). `data-isla="ranking"`, `role="tablist" aria-label="Periodo"` con botones `role="tab" data-action="periodo" data-periodo="7d|30d|historico"`, `aria-selected="true"` y `tabindex="0"` en 30d, los otros en false y -1. Cada tab tiene ID y `aria-controls` del panel común (`role="tabpanel"` con `aria-labelledby` de la pestaña activa). En «lleno», `<tbody data-region="lista">` y fila propia `data-region="tu-fila"`. La plantilla `<tr>` trae `data-region="puesto"`, `<a data-region="enlace">` y `data-region="puntos"`. La fila propia tiene las mismas regiones. La respuesta aporta los identificadores, nombres e iniciales. La isla muestra el nombre recibido y construye los enlaces con el manifiesto. La isla admite flechas, Inicio y Fin. Para Tomás el adaptador solicita `miembro=m-otra` en Ranking.

## Conversación

`montarConversacion` en `data-isla="conversacion" data-conversacion="<id|nueva>"`. Incluye:

- `<form data-action="enviar">` con `<textarea data-action="pregunta" name="pregunta" required>` etiquetado y botón de envío `data-action="enviar-pregunta"`. La ruta nueva lee y envía la pregunta que viene de Buscar.
- `data-region="conversacion"` rodea el historial y el turno en curso. La isla lee la posición de la ventana o del contenedor `data-region="desplazamiento"` cuando existe. Ese contenedor debe poder recibir el foco y tener un nombre accesible.
- Dentro del historial, `<template data-region="turno">` con un único elemento raíz y descendientes `data-region="pregunta"`, `data-region="respuesta"` (texto con saltos de línea preservados por CSS) y `<ul data-region="fuentes">`. El marcado de cada fuente se toma de `<template data-region="fuente"><li><a data-region="enlace"></a></li></template>` en la isla.
- `data-region="espera" hidden` con `data-region="tiempo"` (0:00) y `data-region="duracion"` (unos 6 s), `data-region="aviso" role="status"` y `data-region="error" role="alert" hidden`. Botones `data-action="detener"`, `data-action="ir-final"`, `data-action="reintentar"` y enlace `data-action="ejemplo"`, todos inicialmente `hidden`.

«Detener» conserva el texto recibido. El adaptador HTTP limita el turno a 60 s en total y 22 s sin progreso.
Los comentarios SSE mantienen abierta la conexión sin reiniciar el plazo de inactividad. Ante un fallo,
la isla conserva el parcial y ofrece «Reintentar» si el fallo lo permite. El reintento mantiene el texto
hasta recibir un fragmento nuevo. La isla anuncia el fin, guarda el turno al salir y restaura la posición al
volver de Fuente. Tanto el evento `fuente` como el turno final traen las citas listas para presentar. Para
sesiones anteriores que sólo guardaron IDs, la isla conserva sus enlaces con el texto «Fuente N». Las citas
estáticas incluyen la conversación de origen en la ruta de la fuente.

## Progreso, guardados y sesión

- **estado-demo** es un módulo compartido. `estadoDemo()`, `suscribirEstado(fn)` (emite el estado inicial), `identidadActual()`, `marcarPaso(id, hecho)`, `marcarMision(id, xp)`, `darGolpe(jefe, id, evidencia)`, `progresoJefe(jefe, estado?)`, `marcarGuardado(id, activo)`, `cerrarWrapped()`. Las suscripciones devuelven una función para desuscribirse. Cada vista proyecta sus datos sobre el HTML inicial. `progresoJefe` devuelve el jefe con el progreso de la cuenta activa.
- **guardar** (`montarGuardar`). `data-isla="guardar"`, botón `data-action="guardar" data-fuente="<id>" aria-pressed="false"` y `data-region="aviso" role="status"`. Actualiza la estrella tras confirmación del servidor y emite `osa:guardado`. Mis cosas lee `estadoDemo().guardados` y se suscribe a cambios.
- **pasos** (`montarPasos`). Opera sobre el estado local compartido. El montaje de ListaMisiones aún le pasa el adaptador. `data-isla="pasos" data-mision="<id>" data-xp="<n>"`. Casillas etiquetadas `<input type="checkbox" data-action="paso" data-paso="<id>">`, con `checked` para los pasos iniciales hechos. Incluye `data-region="aviso" role="status"`. Al completar todos los pasos se registra la misión y su XP y las casillas pasan a ser de consulta. Hoy lee `pasosHechos` con `suscribirEstado`; la cuenta inicial ya incluye sus pasos de partida.
- **jefe** (`montarJefe`). `data-isla="jefe" data-jefe="j-2"`. Marcado inicial `data-region="vida" role="progressbar" aria-label="Vida del jefe" aria-valuemin="0" aria-valuemax="<vidaMax>" aria-valuenow="<vida>"`; dentro, opcionalmente `<progress data-region="nivel-vida" aria-hidden="true" max="<vidaMax>" value="<vida>">`. `data-region="estado"`, `data-region="aviso" role="status"` y `data-region="recompensas" hidden` con los enlaces del catálogo. Cada golpe tiene botón `data-action="golpear" data-golpe="<id>" aria-pressed="false" aria-haspopup="dialog"`; el final parte disabled si faltan previos. Diálogo `<dialog data-region="evidencia" aria-labelledby="<título>" aria-describedby="<instrucción>">`, cuyo texto de instrucción lleva `data-region="prueba"`. Contiene `<form data-action="confirmar-golpe">` con los dos grupos descritos en «Evidencia del jefe» y botones de envío y cancelar. La raíz recibe `data-estado` y `data-movimiento="reducido|normal"`. Las recompensas se muestran al vencer.
- **sesion** (`montarSesion`). `data-isla="sesion"`, botón `data-action="cerrar-sesion" aria-haspopup="dialog"`, `<dialog data-region="confirmacion" aria-labelledby="<título>" aria-describedby="<aviso>">`, botones `data-action="cancelar" autofocus` y `data-action="confirmar-salida"`. Botones `data-action="identidad" data-miembro="m-yo|m-otra" aria-pressed="false"` (al montar se confirma quién está activo). Al cerrar borra los datos de la cuenta activa y abre Ingresar. Cambiar de cuenta abre Hoy. Los formularios y enlaces de entrada usan `montarEntrar`. El marco de la demo también vigila el cierre al volver con Atrás o desde otra pestaña.
- **aviso-wrapped** (`montarAvisoWrapped`). `data-isla="aviso-wrapped"`, botón `data-action="cerrar-wrapped" aria-label="Cerrar aviso de Wrapped"`. La fila que se oculta lleva `data-region="aviso-wrapped"` dentro de la raíz. Opcionalmente, `data-region="aviso" role="status"` fuera de la fila. Se recuerda el cierre por identidad. Si la fila contiene el foco al cerrarse, se mueve a la raíz.
- **wrapped** (`montarWrapped`). `data-isla="wrapped"` conserva las cinco tarjetas en el HTML inicial. Al montar expone el carrusel, los tramos visuales, los botones y el indicador de tarjeta con `aria-live="polite"` para cambios manuales. Las primeras cuatro tarjetas avanzan a los 6 s y el recorrido se detiene en el resumen. El reloj se pausa al ocultar o desenfocar la pestaña. Con movimiento reducido sólo hay navegación manual. `cifrasWrapped` usa el mismo estado que el marcador y el Roadmap tanto en el HTML inicial como en las actualizaciones de `suscribirEstado`.
  - Cada `[data-region="tarjeta"]` tiene `data-tarjeta="imperio|personaje|personalidad|ano|resumen"`. La carta de personaje expone `data-clase` con la clase registrada o `sin-clase`, y `data-region="detalle-clase"` se oculta cuando la cuenta carece de clase. La carta de personalidad y el resumen exponen `data-personalidad="inicial|prospectora|referente|explorador"`. Las dos cartas coleccionables exponen `data-rareza="legendaria|epica|rara|comun"`. Si falta clase, su rareza queda vacía.
  - `data-cifra` enlaza nodos de texto a `cifrasWrapped(estado).textos`. `data-region="anuncio"` anuncia los cambios manuales de tarjeta. Las barras `data-region="tramo"` reciben `--avance-tarjeta` entre 0 y 1 y usan `tramo-actual` para indicar el tramo visible.
  - `data-action="compartir"` envía el enlace limpio del Wrapped al sistema con la personalidad activa. Una cancelación del usuario termina el intento. Si falla o el navegador carece de Web Share, copia la URL y anuncia «Enlace copiado» en `data-region="estado-compartir"`. Si el portapapeles también falla, muestra el campo de sólo lectura `data-region="enlace-compartir"`.
  - La muestra incluye el catálogo `miembros` más las dos identidades que aparecen en el ranking. Las cifras de comunidad cuentan perfiles, suman `puntos` acumulados y cuentan ciudades distintas registradas. La frecuencia de clase cuenta registros confirmados dentro de esa muestra. El plan de Camila es el único registro de clase disponible. Las frecuencias de personalidad usan puntos, búsquedas declaradas y el progreso de prospección disponible en la muestra inicial. «Cuenta nueva» es un escenario de prueba fuera de la muestra.
- **dialogo** (`montarDialogo`). Utilidad para `<dialog>` con nombre accesible, un control `autofocus` y botón `data-action="cancelar"`. Devuelve `abrir(control)` y `cerrar()`. El modal atrapa el foco, cierra con Esc y lo devuelve al control que lo abrió.

En Hoy, los enlaces de la sesión y la misión se identifican con `data-action="abrir-sesion"` y
`data-action="continuar-mision"`. El enlace de la misión incluye el ancla del paso. La ficha de sesión
identifica el horario con `data-region="horario"` y el acceso con `data-action="acceso-demo"`.

### Saludo, racha y nivel

El título de Hoy usa `data-marcador="nombre"` para saludar a la cuenta activa, con «Hola, Camila» en
la cuenta de muestra. La cabecera de todas las pantallas de la demo ofrece un botón con la llama y los
días de racha que abre el detalle de los últimos siete días y lo que falta para el próximo nivel.
El avatar muestra el avance de nivel con un anillo.

`marcador(estado)` proyecta los datos iniciales y `resumenMarcador(m)` compone el texto de racha, nivel
y meta para el renderizado del servidor. `montarMarcador(raiz)` se suscribe al estado y actualiza todas
las copias de cada `data-marcador`. Cada `data-marcador="anillo"` recibe `--avance` como entero de 0 a
100 sin `%`, y cada `data-marcador="resumen"` recibe el mismo texto en `aria-label` y `title`.
Cada `data-marcador-raiz` recibe `data-hoy-suma`. Los elementos `data-marcador-dia` se actualizan por
índice dentro de su contenedor `data-marcador-dias` más cercano.

### Progreso y XP

```ts
// src/domain/progreso.ts
type SiguienteAccion =
  | { tipo: 'paso'; mision: Mision; paso: PasoMision; minutosPaso: number; indice: number; total: number }
  | { tipo: 'jefe'; jefe: Jefe; golpe: Golpe }
  | { tipo: 'recompensa'; mision: Mision }
  | { tipo: 'nada' };

interface TotalesProgreso {
  misionesHechas: number;
  xpMisiones: number;
  xpJefe: number;
  xpTotal: number;
}

function siguienteAccion(plan: Plan, estado: EstadoDemo): SiguienteAccion;
function totales(plan: Plan, estado: EstadoDemo): TotalesProgreso;
function proyectarJefe(jefe: Jefe, estado: EstadoDemo): Jefe;
function xpDeJefe(jefe: Jefe, progreso: Jefe): number;

// src/interactions/estado-demo.ts
function progresoJefe(jefe: Jefe, estado?: EstadoDemo): Jefe;
```

Hoy, Roadmap y Buscar llaman a `siguienteAccion(plan, estado)` desde `suscribirEstado`. Una misión desbloqueada
aparece como `recompensa` hasta empezarla. Después devuelve su siguiente `paso`. El índice empieza en 1.
`PasoMision.minutos?: number` alimenta `minutosPaso`. La misión en curso empieza con el paso 4 de 4 pendiente, de 3 minutos.

Historial y Regenerar leen `totales(plan, estado)` en cada actualización. Camila empieza con 5 misiones y 180 XP.
Al terminar la misión actual tiene 6 misiones y 230 XP. Al vencer a j-2 suma 120 XP de jefe para un total de 350 XP.
La presentación formatea el XP con `xp(cantidad)` de `src/domain/formato.ts` cuando hay una cantidad.
`RecompensaXP` exige ese campo. En el tipo general `Recompensa` es opcional.

### Evidencia del jefe

```ts
// src/domain/contratos.ts
interface NotasReunion { problema: string; acuerdo: string }
// EstadoDemo incluye notasReunion?: NotasReunion.

// src/interactions/estado-demo.ts
type EvidenciaGolpe = string | NotasReunion;
function aplicarGolpe(estado: EstadoDemo, jefe: Jefe, id: Id, evidencia: EvidenciaGolpe): EstadoDemo;
function darGolpe(jefe: Jefe, id: Id, evidencia: EvidenciaGolpe): boolean;
function evidenciaValida(texto: string, minimo: number): boolean;
const MIN_NOTA: 3;
const MIN_RESPUESTA: 10;
```

El formulario `data-action="confirmar-golpe"` contiene los botones de envío y cancelación y estos dos grupos. La isla alterna `hidden` y `disabled` en cada `fieldset` y enfoca el primer campo visible.

```html
<fieldset data-region="nota-golpe">
  <label>
    Tu nota
    <textarea data-action="nota" required minlength="3" maxlength="280" autofocus></textarea>
  </label>
</fieldset>
<fieldset data-region="notas-reunion" hidden disabled>
  <label>
    ¿Qué problema descubriste?
    <textarea data-action="problema" required minlength="10" maxlength="280"></textarea>
  </label>
  <label>
    ¿Qué acordaron hacer después?
    <textarea data-action="acuerdo" required minlength="10" maxlength="280"></textarea>
  </label>
</fieldset>
```

j-2 comienza con dos golpes registrados y 60 de vida. Los tres primeros se pueden dar en cualquier orden y
el cuarto se habilita al terminar los tres. La misión `mi-3-1`, «Redacta tu propuesta», lee
`estado.notasReunion?.problema` y `estado.notasReunion?.acuerdo` desde `suscribirEstado` y los muestra como
punto de partida con `textContent`. Si faltan las notas en una partida anterior, se omite ese bloque.

### Entrada a la demo

```ts
// src/interactions/estado-demo.ts
function entrarDemo(identidadId: Id): boolean;

// src/interactions/entrar.ts
type PrepararEntrada = (formulario: HTMLFormElement, identidad: Id) => Id | false;
function montarEntrar(raiz: HTMLElement, preparar?: PrepararEntrada): void;
```

`montarEntrar` se monta sobre `[data-isla="entrar"]`. La raíz puede ser el propio formulario o
enlace, o contener varios controles con `data-action="entrar-demo" data-identidad="m-yo"`. La isla activa la
identidad, limpia la marca de salida y deja que el enlace siga su `href` o navega al `action` del formulario.
Los parámetros de destino forman parte del `action`. Los valores de los campos se quedan en el formulario.

- **Ingresar.** El `action` lleva a Hoy. El callback de `montarEntrar` usa `validarFormulario` y devuelve `false` si hay errores,
  `m-otra` para el correo de prueba de Tomás o `m-yo` para el resto.
- **Primera vez.** El `action` lleva a Vincular con `data-identidad="m-yo"` en el formulario. El callback valida
  el alta y devuelve la identidad recibida o `false`.
- **Vincular.** El `action` lleva a Hoy con `?escenario=primera-vez`. El callback valida el código y, si es
  válido, puede limpiar `claveSesion(identidad, 'vinculo-pendiente')` de sessionStorage antes de devolver la
  identidad. El enlace «Seguir sin vincular por ahora» lleva el mismo marcado de entrada con
  `href="…?escenario=primera-vez&vinculo=pendiente"`.

`activarIdentidad(id)` delega en `entrarDemo(id)`.

### Reloj por escenario

```ts
// src/domain/reloj.ts
type MomentoSesion = 'en-vivo' | 'proxima' | 'pasada';
function ahoraDemo(escenario?: Escenario): string;
function momentoSesion(sesion: Sesion, ahora: string): MomentoSesion;
function abreSala(sesion: Sesion): string;
```

El reloj normal es el lunes a las 19:10 en Santiago y «Soporte en vivo» está en curso. `en-vivo` se conserva
como alias de `normal` para enlaces existentes. `antes-del-vivo` fija las 18:40 y deja la sesión como próxima.
Los demás escenarios mantienen el reloj normal. El HTML estático usa `si-sesion-en-vivo` para el estado en curso
y `no-sesion-en-vivo` para las variantes previas. La variante previa usa el reloj `relativo` para mostrar
cuándo empieza la próxima sesión. `abreSala` devuelve una fecha ISO diez minutos anterior al inicio.
La sala puede estar abierta mientras la sesión se sigue mostrando como próxima.

### Probar estados y progreso del marco

La isla `probar` monta un diálogo modal desde la cabecera. Los controles `data-escenario-prueba` indican el estado
seleccionado con `aria-pressed` y recargan la ruta actual tras cambiar sólo `escenario`, conservando los otros
parámetros y el fragmento. Los controles `data-identidad-prueba` usan `entrarDemo` para alternar entre Camila y
Tomás en la misma ruta. El botón de reinicio usa `montarReiniciar`, que llama a `reiniciarDemo` y recarga.
Sin JavaScript, «Probar» lleva a `/evaluar/`.

El pie lateral se suscribe al estado compartido. Cuenta un punto por XP obtenida tras el estado inicial de
cada identidad. El XP de las misiones se acredita al completar todos los pasos y el del jefe al vencerlo.
`--en-vivo` identifica la transmisión en los indicadores del marco y la ficha.

### Escenarios, paginación y regreso a la fuente

- `/evaluar/` monta `montarReiniciar` sobre `[data-isla="reiniciar"]`. «Reiniciar demostración» limpia las claves `osa:*` de ambos almacenamientos y recarga. Los enlaces de evaluación llevan `?escenario=` explícito, incluso para `normal`. La navegación interna hereda el escenario de la pestaña.
- Hoy monta `montarHallazgo` sobre `[data-hoy-hallazgo]` y lee `GET /api/yo/hallazgo/`. Un fallo de red activa sólo esa región. El escenario `error-region` falla una vez por entrada explícita al escenario. `data-action="reintentar"` repite la petición. Los fallos de guardado y BenjaBot se consumen en el primer intento de la operación correspondiente.
- Buscar ofrece «Ver más resultados» en el estado lleno si existe una página siguiente. «Nueva conversación» abre `rutas.conversacion('nueva')` sin `hilo`. El primer envío o «Preguntarle a BenjaBot» asignan `?hilo=h-…`. Los hilos se guardan en la pestaña y los ejemplos c1 a c4 mantienen sus rutas.
- En Fuente, `montarRegresoFuente` resuelve el destino del enlace `[data-regreso]`. Conserva `q` y `tipo` al volver a Buscar y `hilo` al volver a una conversación. `data-conversaciones` contiene los identificadores de conversación admitidos.
- En Mis cosas, `montarOrigenGuardados` actualiza el primer enlace de cada fila `[data-guardado="<id>"]` para conservar el hilo desde el que se guardó la fuente.
