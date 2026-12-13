# Qué se verifica y cómo

Tres niveles, de más rápido a más completo. Los tres corren en la integración continua ([../../.github/workflows/ci.yml](../../.github/workflows/ci.yml)).

## 1. Tipos: `npm run check`
`astro check` con TypeScript en modo estricto (`astro/tsconfigs/strictest`) sobre páginas, componentes, islas, servidor y pruebas.

## 2. Contratos: `npm test`
Vitest, sin navegador, sobre `tests/contratos/`. Cada archivo cubre una frontera:

| Archivo | Qué asegura |
|---|---|
| `datos.test.ts` | Los datos ficticios son coherentes: 500 fichas navegables, nombres largos, fuentes con autor y fecha, el jefe y la sesión en vivo donde deben estar |
| `formato.test.ts` | Cifras, duraciones y fechas en español de Chile, con la zona horaria correcta |
| `api-catalogo.test.ts` | Búsqueda, directorio y guardado: facetas, paginación por cursor, cursores inválidos, 404 y 503 reintentable |
| `api-conversacion.test.ts` | El streaming de BenjaBot: corte con texto parcial, fallo antes del primer fragmento, cancelación y liberación de temporizadores |
| `api-escrituras.test.ts` | Las rutas que escriben rechazan cuerpos inválidos, demasiado grandes o sin JSON |
| `islas-http.test.ts` | El adaptador del navegador: SSE partido en fragmentos y UTF-8, EOF incompleto, latidos e inactividad, errores ilegibles |
| `islas-estado.test.ts` | El estado de la demo: identidades separadas, golpes en cualquier orden, XP una sola vez, sincronía entre pestañas |
| `islas-escenario.test.ts` | Los escenarios: los fallos de una vez, el reinicio de la demo y la URL |
| `islas-montaje.test.ts` | Cada isla avisa cuando está lista y un toque hecho antes no se pierde |
| `islas-probar.test.ts` | El panel «Probar estados» conserva la ruta, los filtros y el hilo al cambiar de escenario |
| `progreso.test.ts` | Las reglas puras del Roadmap: el siguiente paso, el jefe y su recompensa |
| `reloj.test.ts` | La sesión en vivo y la próxima según el reloj de la demo |
| `puerto-datos.test.ts` | El puerto `DatosOS`: un adaptador en memoria y el de HTTP pasan las mismas comprobaciones (vacío distinto de fallo, «Detener» con texto parcial, guardado confirmado). Es la prueba de que el OS real puede cambiar la capa de datos sin tocar las pantallas |

## 3. Recorridos y accesibilidad: `npm run test:e2e`
Playwright en tres perfiles: Chromium en celular (390 × 844) y escritorio (1440 × 900), y WebKit en iPhone.

- `recorridos.spec.ts`: los tres recorridos de la propuesta con los botones reales.
  1. Buscar, preguntar a BenjaBot, guardar la fuente citada y volver desde Mis cosas a la misma conversación.
  2. Hoy en vivo abre la sesión, muestra su horario y entra a la sala.
  3. Retomar el paso desde Hoy, vencer al jefe y ver en Hoy la misión desbloqueada.

  Además prueba el panel «Probar estados».
- `fallos.spec.ts`: los caminos de error con los controles reales. BenjaBot cae y el reintento responde, la respuesta se corta y se conserva el texto, Guardar falla y el segundo intento confirma, una tarjeta de Hoy falla sola y el resto sigue usable, y una búsqueda vacía no se confunde con un error.
- `accesibilidad.spec.ts`: axe-core (WCAG 2.2 A y AA) sobre 22 pantallas de la propuesta y de la demo. Falla con cualquier problema grave o crítico.

Sin `PW_BASE_URL`, Playwright levanta su propio servidor de desarrollo. Con `PW_BASE_URL` prueba un despliegue real, que es como se valida cada publicación:

```bash
PW_BASE_URL=https://os-agentico-propuesta-weld.vercel.app npm run test:e2e
```

## Qué no se verifica automáticamente
- Rendimiento con métricas de campo (no hay usuarios reales). En el despliegue las páginas pesan entre 200 y 440 KB y cargan en menos de 1,1 s desde un Mac (medición manual del 13 dic).
- Lectores de pantalla reales: axe cubre reglas, no la experiencia completa con VoiceOver o TalkBack.
- Autenticación, permisos y persistencia: no existen en el prototipo (ver [integracion-os-real.md](integracion-os-real.md)).
