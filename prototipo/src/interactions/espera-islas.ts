/** Se instala antes del HTML de las islas, sin esperar la descarga de sus módulos. */
export const SCRIPT_ESPERA_ISLAS = `(() => {
  let pendiente;
  let ocultarAviso;
  function esperar(evento, control, repetir) {
    const isla = control?.closest('[data-isla]');
    if (!isla || isla.dataset.montado === 'true') return;
    evento.preventDefault();
    if (pendiente) return;

    clearTimeout(ocultarAviso);
    const aviso = document.querySelector('[data-espera-islas]');
    const ocupado = !control.hasAttribute('aria-busy');
    if (ocupado) control.setAttribute('aria-busy', 'true');
    const liberar = () => {
      if (ocupado) control.removeAttribute('aria-busy');
      observador.disconnect();
      pendiente = undefined;
    };
    if (aviso) aviso.textContent = 'Cargando el control…';
    const observador = new MutationObserver(() => {
      if (isla.dataset.montado !== 'true') return;
      clearTimeout(pendiente);
      liberar();
      if (aviso) aviso.textContent = '';
      if (control.isConnected && !control.closest('[hidden]')) repetir();
    });
    observador.observe(isla, { attributes: true, attributeFilter: ['data-montado'] });
    pendiente = setTimeout(() => {
      liberar();
      if (aviso) {
        aviso.textContent = 'El control aún está cargando. Vuelve a intentarlo.';
        ocultarAviso = setTimeout(() => { aviso.textContent = ''; }, 4000);
      }
    }, 5000);
  }

  document.addEventListener('click', (evento) => {
    if (evento.defaultPrevented) return;
    const boton = evento.target.closest?.('button[type="button"][data-action], input[type="checkbox"][data-action]');
    esperar(evento, boton, () => boton.click());
  }, true);

  document.addEventListener('submit', (evento) => {
    if (evento.defaultPrevented) return;
    const formulario = evento.target;
    const boton = evento.submitter;
    const control = boton?.matches('[data-action]') ? boton : formulario.closest('form[data-action]');
    esperar(evento, control, () => formulario.requestSubmit(boton || undefined));
  }, true);
})();`;
