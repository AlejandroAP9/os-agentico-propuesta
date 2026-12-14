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
