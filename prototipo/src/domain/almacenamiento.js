// @ts-check
/**
 * Este módulo usa JavaScript con tipos JSDoc porque escenario.ts importa su fuente con `?raw`
 * y la inserta directamente en SCRIPT_ESCENARIO. layouts/Demo.astro ejecuta ese script en línea
 * en el <head> para aplicar el escenario antes de pintar. La importación en crudo conserva
 * cualquier sintaxis de TypeScript, por lo que el navegador necesita JavaScript válido aquí.
 */
/**
 * @typedef {{
 *   getItem: (clave: string) => string | null,
 *   setItem: (clave: string, valor: string) => void,
 *   removeItem: (clave: string) => void,
 *   limpiar: (coincide: (clave: string) => boolean) => void,
 *   leerJson: <T>(clave: string, validar: (dato: unknown) => dato is T) => T | undefined
 * }} Almacen
 */
/**
 * Almacenamiento de la demo. El arranque en línea y los módulos de la página
 * comparten la misma memoria si el navegador bloquea el acceso o se agota la cuota.
 * @param {'localStorage' | 'sessionStorage'} tipo
 */
export function almacenSeguro(tipo) {
  const claveGlobal = Symbol.for('osa:almacen:' + tipo);
  /** @type {Almacen | undefined} */
  const existente = Reflect.get(globalThis, claveGlobal);
  if (existente) return existente;

  /** @type {Map<string, string>} */
  const memoria = new Map();
  /** @type {Map<string, string | null>} */
  const pendientes = new Map();

  /** @param {string} clave @param {string | null} valor */
  function escribir(clave, valor) {
    if (valor === null) memoria.delete(clave);
    else memoria.set(clave, valor);
    try {
      const nativo = globalThis[tipo];
      if (valor === null) nativo.removeItem(clave);
      else nativo.setItem(clave, valor);
      pendientes.delete(clave);
    } catch {
      pendientes.set(clave, valor);
    }
  }

  /** @type {Almacen} */
  const almacen = {
    /** @param {string} clave */
    getItem(clave) {
      if (pendientes.has(clave)) return pendientes.get(clave) ?? null;
      try {
        const valor = globalThis[tipo].getItem(clave);
        if (valor === null) memoria.delete(clave);
        else memoria.set(clave, valor);
        return valor;
      } catch {
        return memoria.get(clave) ?? null;
      }
    },
    /** @param {string} clave @param {string} valor */
    setItem(clave, valor) { escribir(clave, valor); },
    /** @param {string} clave */
    removeItem(clave) { escribir(clave, null); },
    /** @param {(clave: string) => boolean} coincide */
    limpiar(coincide) {
      const claves = new Set(memoria.keys());
      try {
        const nativo = globalThis[tipo];
        for (let i = 0; i < nativo.length; i++) {
          const clave = nativo.key(i);
          if (clave !== null) claves.add(clave);
        }
      } catch {
        // En memoria siguen disponibles las claves usadas por esta página.
      }
      for (const clave of claves) if (coincide(clave)) escribir(clave, null);
    },
    /**
     * @template T
     * @param {string} clave
     * @param {(dato: unknown) => dato is T} validar
     * @returns {T | undefined}
     */
    leerJson(clave, validar) {
      const texto = almacen.getItem(clave);
      if (texto === null) return undefined;
      try {
        /** @type {unknown} */
        const dato = JSON.parse(texto);
        if (validar(dato)) return dato;
      } catch {
        // Un valor ilegible se recupera desde el estado inicial de la vista.
      }
      return undefined;
    },
  };
  Reflect.set(globalThis, claveGlobal, almacen);
  return almacen;
}
