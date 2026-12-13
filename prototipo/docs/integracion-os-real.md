# Cómo llevar esto al OS real

El prototipo está armado para que cada pieza simulada se cambie por la real sin tocar la interfaz. Lo que se reemplaza vive detrás de dos fronteras: las **rutas HTTP** (`src/pages/api/*`, con su lógica en `src/servidor/*`) y el **puerto de datos** de las islas (`DatosOS`, en `src/domain/datos.ts`).

| Función | Hoy en el prototipo | En el OS real | Qué no cambia |
|---|---|---|---|
| Buscar | Índice en memoria sobre `src/data/fuentes.ts`, 10 por página con cursor `p<N>` | Servicio de búsqueda con permisos y cursor opaco | `GET /api/contenidos/` y `ResultadoBusqueda` |
| BenjaBot | Generador de eventos desde un catálogo ficticio (`src/servidor/conversacion.ts`) | Proveedor de IA con citas, cancelación e idempotencia por intento | Los eventos SSE de `EventoIA` y la isla de conversación |
| Guardar | Confirmación del servidor y copia local en el navegador | Persistencia por miembro y fuente | `PUT /api/yo/guardados/:id/` y `EstadoGuardado` |
| Radar | 500 miembros ficticios, 25 por página | Consulta paginada al directorio autorizado | `GET /api/miembros/` y `Pagina<Miembro>` |
| Ranking | Población simulada con tu fila siempre presente | Clasificación calculada por periodo | `GET /api/ranking/` y `Ranking` |
| Roadmap | Plan de ejemplo y progreso en `localStorage` | Progreso persistente con operaciones atómicas | Las reglas puras de `src/domain/progreso.ts` |
| Identidad | Selector de dos cuentas de muestra | Sesión validada por el servidor | Las islas leen la identidad desde un único punto |

## Orden sugerido
1. **Identidad y sesión.** Sustituir la identidad de muestra por la sesión real en las rutas que escriben. Con eso se agregan protección CSRF (cabecera de origen o token) y permisos por miembro.
2. **Guardar y Roadmap.** Mover la persistencia al servidor. Las islas ya trabajan con el estado confirmado por el servidor, no con el optimista.
3. **Buscar y Radar.** Conectar el índice real detrás de las mismas rutas. Buscar ya trata el cursor como opaco. El Radar no: su «Ir a la página N» arma `p<N>` en el cliente (`src/interactions/radar.ts`). Con cursores opacos reales hay que elegir entre conservar el salto por número (la API acepta `pagina=N`) o dejar sólo «Anterior» y «Siguiente».
4. **BenjaBot.** Conectar el proveedor de IA detrás de la misma ruta de turnos y conservar el formato de eventos.

## Cómo comprobar que un reemplazo respeta el contrato
Las pruebas de `tests/contratos/` describen el comportamiento esperado de cada ruta y de cada isla (`api-catalogo`, `api-conversacion`, `islas-http`). Un adaptador nuevo tiene que pasarlas igual que el actual. Los recorridos de `tests/e2e/` se pueden correr contra cualquier despliegue con `PW_BASE_URL`.
