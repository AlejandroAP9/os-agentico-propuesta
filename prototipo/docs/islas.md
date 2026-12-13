# Contratos de las islas

Monta cada raíz `[data-isla]` con la función indicada de `src/interactions/<nombre>.ts` y pásale `adaptador` de `adaptador.ts`. Las clases y el HTML inicial son de Opus. Las islas conservan las clases y rellenan texto, enlaces y atributos. Los botones fuera de un envío usan `type="button"`.

## Buscar, Radar y Ranking

Las tres raíces llevan `data-region="resultados" aria-busy="false" data-estado="lleno"` **en un descendiente**. Dentro van `data-region="cargando" hidden` (esqueleto), `data-region="vacio" hidden` (mensaje y acciones), `data-region="error" hidden` (incluye `data-region="mensaje-error"` y botón `data-action="reintentar"`), `data-region="lleno"` y `data-region="aviso" role="status"`. Al cargar, la isla reserva la altura anterior. En las plantillas usa `<template data-region="fila">` con un único elemento raíz.

- **buscar** (`montarBuscar`). `data-isla="buscar"`, `<form data-action="buscar">`, `<input data-action="consulta" name="q" type="search"` con etiqueta, y controles `data-action="tipo" data-tipo="todos|post|comentario|clase|video" aria-pressed="true|false"`. Antes de los resultados va `<a data-action="preguntar" hidden>`. En «vacío» incluye botón `data-action="quitar-filtro"` y `data-region="mensaje-vacio"`. En «lleno», `data-region="lista"` y, después de la lista, `<button type="button" data-action="ver-mas" hidden>Ver más</button>`. La plantilla de fila contiene `<a data-region="enlace">` (nombre del resultado), `data-region="extracto"` y opcionalmente `data-region="tipo-fuente"`. Los contadores opcionales llevan `data-faceta="<tipo>"`. La fila clonada recibe `data-tipo`. Escribir reemplaza la URL, Enter y los filtros crean una entrada en el historial. La primera fila abre un hilo local nuevo y deja la pregunta pendiente en sessionStorage por identidad e hilo. El aviso anuncia la cantidad cargada y el total, por ejemplo «10 de 33 resultados». «Ver más» agrega la página siguiente al final de la lista.
- **radar** (`montarRadar`). `data-isla="radar"`, `<form data-action="filtrar">` con `<input data-action="consulta" name="q" type="search"` etiquetado. `data-region="lista"` dentro de «lleno». La plantilla contiene `<a data-region="enlace">` (nombre) y opcionalmente `data-region="rol"`, `data-region="ofrece"`, `data-region="busca"`. Botones `data-action="anterior"` (inicialmente disabled) y `data-action="siguiente"`, `<form data-action="ir-pagina">` con `<input data-action="pagina" type="number" min="1" required` etiquetado y botón de envío «Ir a la página». `data-region="paginacion" role="status"`. Actualiza página, filtro, lista y posición al volver.
- **ranking** (`montarRanking`). `data-isla="ranking"`, `role="tablist" aria-label="Periodo"` con botones `role="tab" data-action="periodo" data-periodo="7d|30d|historico"`, `aria-selected="true"` y `tabindex="0"` en 30d, los otros en false y -1. Cada tab tiene ID y `aria-controls` del panel común (`role="tabpanel"` con `aria-labelledby` de la pestaña activa). En «lleno», `<tbody data-region="lista">` y fila propia `data-region="tu-fila"`. La plantilla `<tr>` trae `data-region="puesto"`, `<a data-region="enlace">` y `data-region="puntos"`. La fila propia tiene las mismas regiones. Los enlaces usan los nombres del catálogo local y el perfil del manifiesto. La isla admite flechas, Inicio y Fin. Para Tomás el adaptador solicita `miembro=m-otra` en Ranking.

## Conversación

`montarConversacion` en `data-isla="conversacion" data-conversacion="<id|nueva>"`. Incluye:

- `<form data-action="enviar">` con `<textarea data-action="pregunta" name="pregunta" required>` etiquetado y botón de envío `data-action="enviar-pregunta"`. La ruta nueva lee y envía la pregunta que viene de Buscar.
- `data-region="conversacion"` rodea el historial y el turno en curso. Si tiene desplazamiento propio, añade `data-region="desplazamiento" tabindex="0" aria-label="Historial de la conversación"` a un contenedor que lo envuelva. De lo contrario se usa la ventana.
- Dentro del historial, `<template data-region="turno">` con un único elemento raíz y descendientes `data-region="pregunta"`, `data-region="respuesta"` (texto con saltos de línea preservados por CSS) y `<ul data-region="fuentes">`. Para estilizar cada fuente, incluye `<template data-region="fuente"><li><a data-region="enlace"></a></li></template>` en la isla.
- `data-region="espera" hidden` con `data-region="tiempo"` (0:00) y `data-region="duracion"` (unos 6 s), `data-region="aviso" role="status"` y `data-region="error" role="alert" hidden`. Botones `data-action="detener"`, `data-action="ir-final"`, `data-action="reintentar"` y enlace `data-action="ejemplo"`, todos inicialmente `hidden`.

Detener conserva los fragmentos. Los comentarios SSE mantienen la conexión activa. Después de 15 s sin datos se muestra un fallo con el texto parcial y se ofrecen «Reintentar» y un ejemplo. El reintento conserva el parcial hasta recibir texto nuevo. Se anuncia el fin sin leer cada fragmento. Guarda el turno al salir y restaura su posición al volver de Fuente. Las fuentes estáticas también deben enlazar con `rutas.fuente(id, { conversacion })`.

## Progreso, guardados y sesión

- **estado-demo** es un módulo compartido. `estadoDemo()`, `suscribirEstado(fn)` (emite el estado inicial), `identidadActual()`, `marcarPaso(id, hecho)`, `marcarMision(id, xp)`, `darGolpe(jefe, id, evidencia)`, `progresoJefe(jefe, estado?)`, `marcarGuardado(id, activo)`, `cerrarWrapped()`. Las suscripciones devuelven una función para desuscribirse. Cada vista proyecta sus datos sobre el HTML inicial. Usa `progresoJefe` para mostrar recompensas.
- **guardar** (`montarGuardar`). `data-isla="guardar"`, botón `data-action="guardar" data-fuente="<id>" aria-pressed="false"` y `data-region="aviso" role="status"`. Actualiza la estrella tras confirmación del servidor y emite `osa:guardado`. Mis cosas lee `estadoDemo().guardados` y se suscribe a cambios.
- **pasos** (`montarPasos`). `data-isla="pasos" data-mision="<id>" data-xp="<n>"`. Casillas etiquetadas `<input type="checkbox" data-action="paso" data-paso="<id>">`, con `checked` para los pasos iniciales hechos. Incluye `data-region="aviso" role="status"`. Al completar todos los pasos se registra la misión y su XP y las casillas pasan a ser de consulta. Hoy lee `pasosHechos` con `suscribirEstado`; la cuenta inicial ya incluye sus pasos de partida.
- **jefe** (`montarJefe`). `data-isla="jefe" data-jefe="j-2"`. Marcado inicial `data-region="vida" role="progressbar" aria-label="Vida del jefe" aria-valuemin="0" aria-valuemax="<vidaMax>" aria-valuenow="<vida>"`; dentro, opcionalmente `<progress data-region="nivel-vida" aria-hidden="true" max="<vidaMax>" value="<vida>">`. `data-region="estado"`, `data-region="aviso" role="status"` y `data-region="recompensas" hidden` con los enlaces del catálogo. Cada golpe tiene botón `data-action="golpear" data-golpe="<id>" aria-pressed="false" aria-haspopup="dialog"`; el final parte disabled si faltan previos. Diálogo `<dialog data-region="evidencia" aria-labelledby="<título>" aria-describedby="<instrucción>">`, cuyo texto de instrucción lleva `data-region="prueba"`. Contiene `<form data-action="confirmar-golpe">` con los dos grupos de evidencia detallados en la ronda 2 y botones de envío y cancelar. La raíz recibe `data-estado` y `data-movimiento="reducido|normal"`. Las recompensas se muestran al vencer.
- **sesion** (`montarSesion`). `data-isla="sesion"`, botón `data-action="cerrar-sesion" aria-haspopup="dialog"`, `<dialog data-region="confirmacion" aria-labelledby="<título>" aria-describedby="<aviso>">`, botones `data-action="cancelar" autofocus` y `data-action="confirmar-salida"`. Botones `data-action="identidad" data-miembro="m-yo|m-otra" aria-pressed="false"` (al montar se confirma quién está activo). Al cerrar borra los datos de la cuenta activa y abre Ingresar. Cambiar de cuenta abre Hoy. Los formularios y enlaces de entrada usan `montarEntrar`. Monta esta isla en el marco de toda la demo para aplicar el cierre al volver con Atrás o desde otra pestaña.
- **aviso-wrapped** (`montarAvisoWrapped`). `data-isla="aviso-wrapped"`, botón `data-action="cerrar-wrapped" aria-label="Cerrar aviso de Wrapped"`. Añade `data-region="aviso-wrapped"` a la fila que se oculta dentro de la raíz. Opcionalmente, `data-region="aviso" role="status"` fuera de la fila. Se recuerda el cierre por identidad. Si la fila contiene el foco al cerrarse, se mueve a la raíz.
- **dialogo** (`montarDialogo`). Utilidad para `<dialog>` con nombre accesible, un control `autofocus` y botón `data-action="cancelar"`. Devuelve `abrir(control)` y `cerrar()`. El modal atrapa el foco, cierra con Esc y lo devuelve al control que lo abrió.

Para Playwright, en Hoy usa `data-action="abrir-sesion"` y `data-action="continuar-mision" href="…#<id-del-paso>"`, y en la ficha de sesión `data-region="horario"` y `data-action="acceso-demo"`. En Mis cosas, los enlaces de Guardados usan la ruta de cada fuente. Los destinos de recompensas se verifican con los enlaces del jefe.

## Ronda 2: qué cambió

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
Para las recompensas XP, muestra `xp(cantidad)` de `src/domain/formato.ts` si `cantidad` está definida.
El tipo nuevo `RecompensaXP` exige `cantidad: number`. En `Recompensa` el campo es opcional para preservar
el contrato existente.

### Evidencia del jefe y notas para la propuesta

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

En el formulario `data-action="confirmar-golpe"` del diálogo conserva los botones de envío y cancelar y usa
estos dos grupos. La isla alterna `hidden` y `disabled` en cada `fieldset` y enfoca el primer campo visible.

```html
<fieldset data-region="nota-golpe">
  <label>
    Nota de evidencia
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

En cada pantalla, monta `montarEntrar` sobre `[data-isla="entrar"]`. La raíz puede ser el propio formulario o
enlace, o contener varios controles con `data-action="entrar-demo" data-identidad="m-yo"`. La isla activa la
identidad, limpia la marca de salida y deja que el enlace siga su `href` o navega al `action` del formulario.
Pon la consulta de destino en el propio `action`. Los valores de los campos se quedan en el formulario.

- **Ingresar.** El `action` lleva a Hoy. Pasa a `montarEntrar` un callback que valide con `validarFormulario`,
  devuelva `false` si hay errores o devuelva `m-otra` para el correo de prueba de Tomás y `m-yo` para el resto.
- **Primera vez.** El `action` lleva a Vincular con `data-identidad="m-yo"` en el formulario. El callback valida
  el alta y devuelve la identidad recibida o `false`.
- **Vincular.** El `action` lleva a Hoy con `?escenario=primera-vez`. El callback valida el código y, si es
  válido, puede limpiar `claveSesion(identidad, 'vinculo-pendiente')` de sessionStorage antes de devolver la
  identidad. El enlace «Seguir sin vincular por ahora» lleva el mismo marcado de entrada con
  `href="…?escenario=primera-vez&vinculo=pendiente"`.

Quita de esos formularios los listeners anteriores de envío y navegación al montar la isla. Se pueden
conservar `limpiarAlCorregir` y los listeners que formatean el código. `activarIdentidad(id)` delega en
`entrarDemo(id)` para los consumidores existentes.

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
y `no-sesion-en-vivo` para las variantes previas. En la variante previa, pasa el reloj a `relativo` para
mostrar cuándo empieza la próxima sesión. `abreSala` devuelve una fecha ISO diez minutos anterior al inicio.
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

- En `/evaluar/`, monta `montarReiniciar(raiz)` de `src/interactions/reiniciar.ts`. Usa `<div data-isla="reiniciar"><button type="button" data-action="reiniciar-demo">Reiniciar demostración</button></div>`. Limpia las claves `osa:*` de ambos almacenamientos y recarga la página. Cada enlace del jurado lleva `?escenario=` explícito, incluso cuando es `normal`. Los enlaces internos de la demo heredan el escenario de la pestaña.
- En Hoy, monta `montarHallazgo(raiz)` de `src/interactions/hallazgo.ts` sobre la región `[data-hoy-hallazgo]`. Usa el botón `data-action="reintentar"` y las regiones de estado existentes. Sustituye el script de error en línea y el listener de reintento de Hoy. `error-region` falla una vez por entrada explícita al escenario. Los fallos de guardado y BenjaBot se consumen al enviar la primera operación correspondiente.
- En Buscar, añade «Ver más» al estado lleno con el marcado indicado arriba. «Nueva conversación» siempre lleva a `rutas.conversacion('nueva')` sin `hilo`. Sólo el envío del primer turno o el enlace «Preguntarle a BenjaBot» asignan `?hilo=h-…`. Los hilos de la demo se guardan en la pestaña y los ejemplos c1 a c4 mantienen sus rutas.
- En Fuente, el regreso en línea admite `hilo` y `tipo`. Para reutilizar la misma validación que cubren las pruebas, se puede montar `montarRegresoFuente(enlace)` de `src/interactions/fuente.ts`. Conserva `<a data-regreso data-conversaciones="c1 c2 c3 c4 nueva" hidden>…<span data-regreso-texto>Volver</span></a>`. La isla transmite `q` y `tipo` al regresar a Buscar, y `hilo` al regresar a la conversación. Si el marco usa un segundo regreso, aplica el mismo destino contextual.
- En Mis cosas, añade `data-isla="guardados-origen"` a `[data-guardados]` y monta `montarOrigenGuardados(raiz)` de `src/interactions/fuente.ts`. La isla usa el primer enlace de cada fila `[data-guardado="<id>"]` para conservar el hilo desde el que se guardó la fuente.
