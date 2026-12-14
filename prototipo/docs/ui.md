# Marco y componentes base

`src/layouts/Demo.astro` concentra la navegación y el marco de la demo. Los componentes de
`src/components/ui/` comparten los tokens de `src/styles/tokens.css`. Las vistas componen estas piezas
con sus propios datos. Los atributos que conectan el marcado con la lógica del navegador se describen
en [Contratos de las islas](islas.md).

Los títulos usan Outfit Variable (`--fuente-titulo`). `--peso-titulo-grande` (250) se usa en titulares y
cifras grandes, y `--peso-titulo` (300) en los demás títulos. El énfasis de los títulos se muestra en
redonda con un acento dorado champaña. Manrope Variable se usa en la interfaz y las cifras tabulares.

## Marco de la demo

```astro
<Demo titulo="Buscar" destino="buscar" volver={{ ruta: rutas.hoy(), texto: 'Hoy' }} sinFranjaEnVivo={false}>
  ...contenido de la página (la página pone su propio <h1>)...
</Demo>
```

| Prop | Tipo | Qué hace |
|---|---|---|
| `titulo` | `string` | `<title>`: «<titulo> · OS Agéntico» |
| `destino` | `'hoy' \| 'buscar' \| 'roadmap' \| 'comunidad' \| 'menu' \| 'wrapped' \| null` | Identifica la sección para marcar el acceso activo (`aria-current="page"`), incluido Wrapped 2026 en la barra del celular y la cabecera de escritorio |
| `volver?` | `{ ruta: string; texto: string }` | En celular, la cabecera muestra «‹ texto» en vez de la corona (subpáginas: fuente, conversación, sesión, perfil ajeno) |
| `sinFranjaEnVivo?` | `boolean` | Oculta la franja «En vivo» (Hoy la usa, porque ahí la sesión ya está en la primera fila) |
| `descripcion?` | `string` | Descripción de la página en los metadatos |
| `ancho?` | `'normal' \| 'ancho' \| 'lectura'` | Ancho del contenido: normal (1120 px), ancho (sin límite, para tableros), lectura (65ch) |

El script del `<head>` aplica el escenario antes de pintar. El marco contiene la cabecera con la corona, «Sesiones»
y «Mi perfil», la franja «En vivo» durante la sesión y el enlace «Saltar al contenido» que apunta a
`<main id="contenido">`. Desde 900 px, el menú lateral usa `GRUPOS_MENU` y la cabecera muestra el acceso
dorado a Wrapped 2026 junto a la fecha. Por debajo de ese ancho, la barra inferior usa `DESTINOS_PRINCIPALES`
y respeta el área segura del dispositivo. Su orden es Hoy, Roadmap, Wrapped, Buscar y Menú. El botón
dorado del centro muestra «Wrapped» y su nombre accesible es «Wrapped 2026». Comunidad (Resumen,
Ranking, Radar y Sesiones) está en Menú en el celular y en el menú lateral en escritorio.

Wrapped 2026 resume lo ganado en el año. Su acceso es la única excepción para controles con fondo dorado,
acotada en el contrato N02 de `tests/contratos/reglas-de-la-casa.test.ts`.

Hoy usa el nombre de la cuenta activa en su título, «Hola, Camila» en la cuenta de muestra. La cabecera de
todas las pantallas de la demo incluye un botón con la llama y los días de racha. El botón abre el detalle
de los últimos siete días y lo que falta para el próximo nivel. El anillo del avatar muestra el avance de nivel.

En compu, las 16 vistas principales de la demo caben enteras en una sola vista, de 1280 × 650 a 1920 × 1080, sin desplazar la página. Lo verifica `tests/e2e/una-pantalla.spec.ts`.

## Componentes de interfaz

| Componente | Props | Notas |
|---|---|---|
| `Icono.astro` | `nombre: NombreIcono; tamano?: 16 \| 20 \| 24; etiqueta?: string` | SVG de línea, un solo set, grosor único. Sin `etiqueta` es decorativo (`aria-hidden`). Nombres mínimos: hoy, buscar, roadmap, comunidad, menu, resumen, ranking, radar, sesiones, mis-cosas, beneficios, perfil, ajustes, salir, volver, siguiente, anterior, cerrar, guardar, guardado, enviar, detener, reloj, en-vivo, video, clase, post, comentario, nota, idea, candado, check, espada, corona, escudo, xp, filtro, abajo, externo, error, reintentar, mas |
| `Corona.astro` | `tamano?: number` | Renderiza `src/assets/corona.png` con `<Image>` de `astro:assets` |
| `Boton.astro` | `variante?: 'principal' \| 'secundario' \| 'fantasma'; href?: string; tipo?: 'button' \| 'submit'; icono?: NombreIcono; ancho?: 'auto' \| 'completo'; atributos de button/a` | `principal` es el único relleno (verde, texto oscuro). Con `href` renderiza `<a>`. Alto mínimo 44 px, una sola línea |
| `Tarjeta.astro` | `como?: 'section' \| 'article' \| 'div'; titulo?: string; nivel?: 2 \| 3; acciones?: slot "acciones"` | Una capa de contención. Dentro: filas y divisores, nunca otra Tarjeta |
| `Fila.astro` | `href?: string; icono?: NombreIcono; titulo: string; detalle?: string; meta?: string; slot "final"` | Fila de lista tocable (44 px), para resultados, sesiones, misiones, ajustes |
| `Region.astro` | `estado: 'cargando' \| 'vacio' \| 'error' \| 'lleno'; slots: default (lleno), "vacio", "error", "cargando"; data-region` | Contenedor con los cuatro estados. Error con mensaje y «Reintentar» (`data-action="reintentar"`). Para islas, renderiza los cuatro y muestra el del atributo `data-estado` |
| `Esqueleto.astro` | `lineas?: number; alto?: string` | Bloques grises animados (quietos con reducir movimiento) |
| `Pestanas.astro` | `items: { nombre: string; href: string; activo: boolean; cuenta?: number }[]; etiqueta: string` | Pestañas como enlaces (cambian la URL: Atrás funciona). Desplazables en celular con borde desvanecido; nunca dos filas |
| `Chip.astro` | `tono?: 'neutro' \| 'verde' \| 'oro'; icono?: NombreIcono` | Etiqueta en minúscula de oración, 13 px, sin mayúsculas espaciadas |
| `Avatar.astro` | `nombre: string; iniciales: string; tamano?: 32 \| 40 \| 56 \| 80; nivel?: number` | Iniciales sobre superficie (no fotos reales). El nivel va en dorado |
| `Cifra.astro` | `valor: string; etiqueta: string; periodo?: string` | Cifra con su etiqueta y su periodo pegado (regla 8). No es «cifra gigante decorativa» |
| `EsperaIA.astro` | `titulo: string; duracionTipica: string` | Reloj transcurrido + «suele tardar …» (el patrón de la forja, P26). `data-region="espera"` para islas |
| `Encabezado.astro` | `titulo: string; descripcion?: string; slot "acciones"` | El `<h1>` de la página con una descripción opcional |
| `Dialogo.astro` | `id: string; titulo: string; slots: default, "acciones"` | `<dialog>` accesible. `src/interactions/dialogo.ts` gestiona el foco |
| `Aviso.astro` | `tono?: 'info' \| 'exito' \| 'error'; titulo?: string` | Aviso en línea con ícono. El tono de error aplica un borde ámbar |

`src/components/ui/index.ts` reexporta el tipo `NombreIcono`.

## Clases de escenario (en base.css)

`.si-<escenario>` se muestra sólo con ese escenario. `.no-<escenario>` se oculta al activarlo. Los nombres se definen en `ESCENARIOS` en `src/domain/contratos.ts`. Las clases `si-sesion-en-vivo` y `no-sesion-en-vivo`
reflejan el estado de la sesión según el reloj de la demo.

## Arte

El arte de las clases del Roadmap está en `src/assets/arte/` (wizard, warrior, ninja, dragon, intensity-easy,
intensity-pro). Siempre con `<Image>` o `<Picture>` de `astro:assets` (formatos modernos, anchos responsivos,
`alt` descriptivo). Íconos de la app y favicon en `public/marca/`.
