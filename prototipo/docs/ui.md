# Interfaz congelada del marco y los componentes base

Los implementa **Opus · sistema y marco**. Las pantallas (Opus A, B, C) y la propuesta los usan **con exactamente
estas props**, aunque al empezar todavía no existan: se construyen en paralelo. Si una pantalla necesita algo que no
está aquí, lo hace local en su carpeta (`src/components/<pantalla>/`) y lo anota en su informe. Nadie crea archivos
en `src/components/ui/` salvo su dueño.

## Marco: `src/layouts/Demo.astro`

```astro
<Demo titulo="Buscar" destino="buscar" volver={{ ruta: rutas.hoy(), texto: 'Hoy' }} sinFranjaEnVivo={false}>
  ...contenido de la página (la página pone su propio <h1>)...
</Demo>
```

| Prop | Tipo | Qué hace |
|---|---|---|
| `titulo` | `string` | `<title>`: «<titulo> · OS Agéntico» |
| `destino` | `'hoy' \| 'buscar' \| 'roadmap' \| 'comunidad' \| 'menu' \| null` | Marca el destino activo (`aria-current="page"`) en la barra inferior y el menú lateral |
| `volver?` | `{ ruta: string; texto: string }` | En celular, la cabecera muestra «‹ texto» en vez de la corona (subpáginas: fuente, conversación, sesión, perfil ajeno) |
| `sinFranjaEnVivo?` | `boolean` | Oculta la franja «En vivo» (Hoy la usa, porque ahí la sesión ya está en la primera fila) |
| `ancho?` | `'normal' \| 'ancho' \| 'lectura'` | Ancho del contenido: normal (1120 px), ancho (sin límite, para tableros), lectura (65ch) |

El marco incluye: script de escenario en el `<head>`, cabecera (corona + «OS Agéntico», enlace «Sesiones»,
avatar «Mi perfil» arriba a la derecha), franja «En vivo» (visible con el escenario `en-vivo`), menú lateral en
escritorio (≥ 900 px) con `GRUPOS_MENU`, barra inferior en celular con `DESTINOS_PRINCIPALES`, enlace «Saltar al
contenido», `<main id="contenido">` y área segura inferior. Página 404 con marca.

## Componentes: `src/components/ui/`

| Componente | Props | Notas |
|---|---|---|
| `Icono.astro` | `nombre: NombreIcono; tamano?: 16 \| 20 \| 24; etiqueta?: string` | SVG de línea, un solo set, grosor único. Sin `etiqueta` es decorativo (`aria-hidden`). Nombres mínimos: hoy, buscar, roadmap, comunidad, menu, resumen, ranking, radar, sesiones, mis-cosas, beneficios, perfil, ajustes, salir, volver, siguiente, anterior, cerrar, guardar, guardado, enviar, detener, reloj, en-vivo, video, clase, post, comentario, nota, idea, candado, check, espada, corona, escudo, xp, filtro, abajo, externo, error, reintentar, mas |
| `Corona.astro` | `tamano?: number` | La corona de la marca (`src/assets/corona.png` con `<Image>` de astro:assets). Una sola corona en todo el OS |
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
| `Encabezado.astro` | `titulo: string; descripcion?: string; slot "acciones"` | El `<h1>` de la página con una línea de descripción. Nada encima (sin eyebrows) |
| `Dialogo.astro` | `id: string; titulo: string; slots: default, "acciones"` | `<dialog>` accesible; la lógica de foco es de `src/interactions/dialogo.ts` (Sol) |
| `Aviso.astro` | `tono?: 'info' \| 'exito' \| 'error'; titulo?: string` | Aviso en línea con ícono. Error = borde ámbar + ícono, no rojo |

`src/components/ui/index.ts` reexporta el tipo `NombreIcono`.

## Clases de escenario (en base.css)

`.si-<escenario>` se muestra sólo con ese escenario; `.no-<escenario>` se oculta con ese escenario. Escenarios: los
de `ESCENARIOS` en `src/domain/contratos.ts`.

## Arte

El arte de las clases del Roadmap está en `src/assets/arte/` (wizard, warrior, ninja, dragon, intensity-easy,
intensity-pro). Siempre con `<Image>` o `<Picture>` de `astro:assets` (formatos modernos, anchos responsivos,
`alt` descriptivo). Íconos de la app y favicon en `public/marca/`.
