# Arquitectura

El objetivo técnico es que el diseño se pueda **probar** y no sólo mirar, y que cada pieza se pueda llevar al OS real sin rehacerla. Para eso se separan cuatro capas y la frontera entre ellas está escrita en tipos.

```
 Páginas Astro (HTML precompilado)          Islas (JS del navegador)              Servidor (funciones de Vercel)
 ─────────────────────────────────          ─────────────────────────             ──────────────────────────────
 src/pages/**  +  src/components/**   ──▶   src/interactions/*         ──HTTP──▶  src/pages/api/*  ──▶  src/servidor/*
        │                                         │                                       │
        └────────────── todo usa ────────── src/domain/* (contratos, rutas, escenarios, reglas) ◀──┘
                                                                                          └──▶  src/data/* (ficticio)
```

## Decisiones

### 1. HTML precompilado y sólo seis rutas de servidor
Las páginas de la propuesta y de la demo se generan en la compilación. Sólo `src/pages/api/*` (y una redirección) declaran `prerender = false`.
- **Por qué:** los cinco entregables tienen que verse aunque falle lo dinámico; además el HTML llega rápido al celular.
- **Costo:** el estado del miembro no viene en el HTML. Lo pintan las islas al montar, con un esqueleto mientras tanto.
- **Descartado:** una SPA. Rompe la URL por sección (P01) y envía mucho más JavaScript.

### 2. Islas de JavaScript nativo detrás de un puerto (`DatosOS`)
Cada interacción es un módulo pequeño que se monta sobre un marcado con `data-isla`, `data-action` y `data-region`. Las islas no llaman a `fetch`. Reciben un `DatosOS` (src/domain/datos.ts), cuya implementación es `adaptadorHttp`.
- **Por qué:** el aspecto (componentes) y la lógica (islas) se cambian por separado, y el OS real reemplaza el adaptador sin tocar las islas.
- **Descartado:** un framework de componentes en el cliente. Para estas interacciones no compensa su peso.

### 3. `Resultado<T>` discriminado en vez de excepciones
Toda operación devuelve `{ ok: true, dato }` o `{ ok: false, fallo }`. `fallo` dice si es reintentable.
- **Por qué:** «no hay resultados», «falló» y «cargando» son tres estados distintos en la interfaz (P23 a P25). Con excepciones se confunden.

### 4. BenjaBot por SSE sobre `fetch` (POST)
La pregunta va en el cuerpo de un POST y la respuesta llega por eventos: `en_cola`, `en_curso`, `texto`, `fuente`, `fin`, `detenido` y `fallo`, cada uno con número de secuencia.
- El servidor manda un latido cada 5 s. El cliente corta con un fallo reintentable si pasan 22 s sin un evento útil (los latidos no cuentan) o 60 s en total.
- «Detener» aborta la señal: el texto parcial se conserva y puedes seguir preguntando. «Reintentar» aparece sólo tras un fallo reintentable y repite el mismo intento (`intentoId`), así que no duplica el turno.
- **Descartado:** `EventSource`. Sólo permite GET y no se puede cancelar con un `AbortSignal`.

### 5. Escenarios deterministas
`?escenario=` fuerza estados difíciles: sesión en vivo o antes de ella, IA lenta, cortada o caída, fallo al guardar, una tarjeta caída, sin resultados, todo lento y cuenta nueva. El escenario se guarda en la pestaña. Los fallos de una sola vez fallan una vez y luego el reintento funciona.
- **Por qué:** el jurado (y las pruebas) reproducen cada estado sin depender de la red.
- En la demo, el botón «Probar» de la cabecera los expone en lenguaje simple.

### 6. Una dirección por pantalla
`src/domain/manifiesto.ts` es la única fuente de las rutas. Las pestañas son enlaces, los filtros y la página van en la URL, y el botón Atrás funciona (P01).

## Estado en el navegador
El progreso de la demo (pasos, golpes al jefe, guardados) vive en `localStorage` por identidad (`osa:demo:<id>`). Se sincroniza entre pestañas con el evento `storage` y dentro de la página con un evento propio. Las reglas de progreso (`src/domain/progreso.ts`) son funciones puras y se prueban sin DOM.

## Lo que se deja fuera a propósito
No hay autenticación real, base de datos ni proveedor de IA. Las interfaces para conectarlos existen y se describen en [integracion-os-real.md](integracion-os-real.md).
