/** Devuelve false al cancelar y libera el temporizador en ese mismo momento. */
export function esperar(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const temporizador = setTimeout(() => {
      signal.removeEventListener('abort', cancelar);
      resolve(true);
    }, ms);
    function cancelar() {
      clearTimeout(temporizador);
      resolve(false);
    }
    signal.addEventListener('abort', cancelar, { once: true });
  });
}
