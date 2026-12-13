import type { Id, TipoFuente } from '../domain/contratos';
import { rutas } from '../domain/manifiesto';

export function filtroBusqueda(valor: string | null): TipoFuente | 'todos' {
  switch (valor) {
    case 'post':
    case 'comentario':
    case 'clase':
    case 'video': return valor;
    default: return 'todos';
  }
}

export function leerHilo(valor: string | null) {
  return valor && /^h-[a-f0-9]{12}$/.test(valor) ? valor : null;
}

export function crearHilo() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'h-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function rutaConversacion(id: Id, hilo: string | null = null) {
  const base = rutas.conversacion(id);
  return id === 'nueva' && hilo ? `${base}?hilo=${hilo}` : base;
}

export function fuenteDesdeBusqueda(id: Id, q: string, tipo: TipoFuente | 'todos') {
  const params = new URLSearchParams({ q, tipo });
  return `${rutas.fuente(id)}?${params}`;
}

export function fuenteDesdeConversacion(id: Id, conversacion: Id, hilo: string | null) {
  const base = rutas.fuente(id, { conversacion });
  return conversacion === 'nueva' && hilo ? `${base}&hilo=${hilo}` : base;
}

export function regresoDeFuente(params: URLSearchParams, conversaciones: readonly string[]) {
  const desde = params.get('desde');
  if (desde && conversaciones.includes(desde)) {
    return { ruta: rutaConversacion(desde, leerHilo(params.get('hilo'))), texto: 'Volver a la conversación' };
  }
  if (params.has('q') || params.has('tipo')) {
    const q = params.get('q') ?? '';
    const tipo = filtroBusqueda(params.get('tipo'));
    return { ruta: rutas.buscar({ q, tipo }), texto: 'Volver a los resultados' };
  }
  return undefined;
}
