/** Tono estable por persona para su avatar (sin fotos reales). Lo usan el componente Avatar y las islas que pintan filas. */
const TONOS = [152, 172, 40, 12, 198, 192, 95, 340] as const;

export function tonoDe(nombre: string): number {
  let suma = 0;
  for (const letra of nombre) suma = (suma * 31 + letra.charCodeAt(0)) >>> 0;
  return TONOS[suma % TONOS.length]!;
}
