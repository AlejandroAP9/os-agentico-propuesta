/** Región de Hoy [data-hoy-hallazgo], con los estados de Region y un botón reintentar. */
import { tipoYDuracion } from '../components/buscar/fuentes';
import type { DatosOS } from '../domain/datos';
import { rutas } from '../domain/manifiesto';
import { accion, region, regiones, texto } from './regiones';

export function montarHallazgo(raiz: HTMLElement, datos: Pick<DatosOS, 'hallazgo'>) {
  const mostrar = regiones(raiz);
  const titulo = region(raiz, 'titulo');
  const enlaceFuente = region<HTMLAnchorElement>(raiz, 'fuente');
  const enlaceConversacion = region<HTMLAnchorElement>(raiz, 'conversacion');
  const iconos = raiz.querySelectorAll<HTMLElement>('[data-icono-fuente]');
  const avisoError = 'No pudimos traer lo que encontró BenjaBot. Tu misión y tus sesiones siguen funcionando.';

  async function cargar(reintento = false) {
    if (reintento) mostrar('cargando', 'Cargando lo que encontró BenjaBot…');
    try {
      const resultado = await datos.hallazgo();
      if (!resultado.ok) {
        mostrar('error', avisoError);
        return;
      }
      const { fuente, conversacionId, motivo } = resultado.dato;
      texto(raiz, 'titulo', fuente.titulo);
      texto(raiz, 'meta', `${tipoYDuracion(fuente)} de ${fuente.autorNombre}`);
      texto(raiz, 'motivo', motivo);
      for (const icono of iconos) icono.hidden = icono.dataset['iconoFuente'] !== fuente.tipo;
      if (enlaceFuente) enlaceFuente.href = rutas.fuente(fuente.id, { conversacion: conversacionId });
      if (enlaceConversacion) enlaceConversacion.href = rutas.conversacion(conversacionId);
      mostrar('lleno', reintento ? 'Listo: se cargó lo que encontró BenjaBot.' : '');
      if (reintento) titulo?.focus();
    } catch {
      mostrar('error', avisoError);
    }
  }

  accion(raiz, 'reintentar')?.addEventListener('click', () => {
    if (raiz.dataset['estado'] === 'error') void cargar(true);
  });
  raiz.dataset['montado'] = 'true';
  void cargar();
}
