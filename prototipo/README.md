# OS Agéntico: propuesta de rediseño

[![Verificación](https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml/badge.svg)](https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml)

Prototipo funcional del rediseño del OS Agéntico, la plataforma de miembros de Imperio Agéntico, para los Juegos Imperiales (diciembre de 2026).

- **Propuesta publicada:** https://os-agentico-propuesta-weld.vercel.app
- **Demo:** https://os-agentico-propuesta-weld.vercel.app/demo/hoy/

Incluye los cinco entregables del concurso como páginas (57 casos en «Qué resolví», 38 del informe y 19 propios), y una demo navegable con tres recorridos completos: Buscar con BenjaBot, el Roadmap con su jefe y Hoy. Todo funciona con datos ficticios.

El título de Hoy te saluda por tu nombre, «Hola, Camila» en la cuenta de muestra. En la cabecera de toda la demo, el botón con la llama y los días de racha abre el detalle de los últimos siete días y lo que falta para el próximo nivel. El avatar lleva un anillo que muestra cuánto has avanzado hacia ese nivel.

La barra inferior del celular muestra Hoy, Roadmap, Wrapped, Buscar y Menú. Wrapped 2026 se abre desde el botón dorado del centro o, en escritorio, desde la cabecera junto a la fecha. El grupo Comunidad (Resumen, Ranking, Radar y Sesiones) está en Menú en el celular y en el menú lateral en escritorio.

Wrapped 2026 es un recorrido de cinco tarjetas sin sonido, con las cifras de la cuenta activa, el plan actual y el Ranking de los últimos 30 días. Se avanza con botones, toques o flechas y se pausa con la barra espaciadora.

## Qué es real y qué se simula

| Funciona de verdad | Se simula |
|---|---|
| Una ruta propia por sección, con Atrás y enlaces que se pueden compartir | La identidad: dos cuentas de muestra, sin contraseña real |
| Seis rutas HTTP con contratos tipados (búsqueda paginada, directorio, ranking, guardado, hallazgo del día y conversación) | La persistencia: el progreso vive en el navegador (localStorage) |
| La conversación con BenjaBot en streaming (SSE), con «Detener», texto parcial conservado y reintento | Las respuestas de BenjaBot salen de un catálogo ficticio, no de un modelo |
| Estados de carga, vacío y error distintos, que se fuerzan con `?escenario=` | Los 500 miembros y las 40 fuentes son inventados |
| Accesibilidad: foco visible, diálogos con Esc y foco atrapado, contraste medido | |

Cómo se cambia cada pieza simulada por la del OS real está en [docs/integracion-os-real.md](docs/integracion-os-real.md).

## Cómo correrlo

Requiere Node 22.23.4 o más nuevo (ver `.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:4331
```

## Cómo comprobarlo

```bash
npm run verify       # tipos (astro check), pruebas de contrato (Vitest) y compilación
npx playwright install chromium webkit
npm run test:e2e     # recorridos de punta a punta; levanta su propio servidor
PW_BASE_URL=https://os-agentico-propuesta-weld.vercel.app npm run test:e2e   # contra el despliegue
```

La integración continua corre lo mismo en cada push: [.github/workflows/ci.yml](../.github/workflows/ci.yml). El detalle de qué cubre cada prueba está en [docs/verificacion.md](docs/verificacion.md).

## App instalable (PWA)

La [ficha técnica de la PWA](https://os-agentico-propuesta-weld.vercel.app/ficha-tecnica/#t-pwa) documenta la instalación, la caché, la seguridad y las pruebas.

El aviso de instalación (`AvisoInstalar.astro`) aparece sobre la barra móvil a partir de los 4 segundos
al montarlo en el marco de la demo. En Chrome, toca **Instalar** cuando aparezca el botón. En Safari para
iPhone o iPad, toca **Compartir** y luego **Agregar a inicio**. Si cierras el aviso, reaparece como mínimo
30 días después. También puedes instalar la app desde **Menú**.

La app abre en Hoy. Tras la primera visita en línea, Hoy y las páginas abiertas bajo el control del
service worker quedan disponibles sin conexión. Para las demás rutas aparece **Sin conexión**.
BenjaBot y la búsqueda requieren internet. El worker se registra en HTTPS o en `localhost`.

Para comprobarlo en el despliegue, ejecuta
`PW_BASE_URL=https://os-agentico-propuesta-weld.vercel.app npm run test:e2e -- tests/e2e/pwa.spec.ts --project=chromium-movil --project=webkit-movil`.

## Cómo está armado

```
src/
  domain/        contratos, manifiesto de rutas, escenarios, reloj y reglas de progreso (TypeScript puro, sin DOM)
  data/          datos ficticios: miembros, fuentes, catálogo de BenjaBot y el plan del Roadmap
  servidor/      lógica de las rutas: búsqueda, conversación SSE, esperas simuladas y respuestas HTTP
  pages/api/     las seis rutas HTTP (funciones de servidor, junto con la redirección de /demo/roadmap/)
  interactions/  islas: el JavaScript de cada interacción, detrás del puerto DatosOS
  components/    componentes Astro (sin lógica de datos)
  pages/         páginas de la propuesta y de la demo, precompiladas
tests/
  contratos/     Vitest: datos, formato, API, conversación, islas y reloj
  e2e/           Playwright: los recorridos en celular (Chromium y WebKit) y escritorio
```

Las decisiones y sus porqués: [docs/arquitectura.md](docs/arquitectura.md). El contrato de las islas: [docs/islas.md](docs/islas.md). La interfaz de los componentes: [docs/ui.md](docs/ui.md).

## Despliegue

Vercel con `@astrojs/vercel`. Las páginas salen como HTML estático y sólo las rutas de `src/pages/api/` y la redirección de `/demo/roadmap/` corren como funciones. Si esas funciones fallan, los cinco entregables se siguen viendo. Después de compilar, `scripts/cabeceras-vercel.mjs` agrega cabeceras de seguridad a todas las respuestas (CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y prohibición de insertar el sitio en marcos).

## Procedencia

El código lo escribió el autor de la propuesta con asistencia de modelos de IA. Las ilustraciones del Roadmap y la corona son de la marca Imperio Agéntico, entregadas en la carpeta del concurso. Los títulos usan Outfit Variable en pesos 250 y 300, con acentos dorados en redonda. La interfaz y las cifras tabulares usan Manrope Variable, y el juego usa Press Start 2P. Las tres familias se sirven desde el mismo dominio y tienen licencia SIL Open Font License. Ver [../LICENSE.md](../LICENSE.md).
