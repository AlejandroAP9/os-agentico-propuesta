/** Si el módulo está disponible, recarga sin perder los parámetros de la URL. */
export function montarReintentar(raiz: HTMLFormElement) {
  raiz.addEventListener('submit', (evento) => {
    evento.preventDefault();
    location.reload();
  });
  raiz.dataset['montado'] = 'true';
}
