/** Registra la app desde los marcos de página en un contexto seguro. */
export async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  try {
    await navigator.serviceWorker.register('/sw.js');
  } catch {
    // La página sigue disponible aunque el navegador bloquee el worker.
  }
}

/** Borra las páginas visitadas y conserva los recursos y la salida sin conexión. */
export async function limpiarCacheNavegacion() {
  if (!('caches' in globalThis)) return;
  try {
    const nombres = await caches.keys();
    await Promise.all(nombres
      .filter((nombre) => nombre.startsWith('os-agentico-navegacion-') || nombre === 'os-agentico-v1')
      .map((nombre) => caches.delete(nombre)));
  } catch {
    // El cierre y el reinicio siguen disponibles si el navegador bloquea Cache Storage.
  }
}
