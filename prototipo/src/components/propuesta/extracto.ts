/**
 * Saca del código fuente la declaración exportada `nombre` (con su comentario JSDoc de arriba), para mostrar
 * extractos reales de los contratos en la ficha técnica sin copiarlos a mano. Dueño: Opus · propuesta.
 */
export function extraerDeclaracion(fuente: string, nombre: string): string {
  const lineas = fuente.split('\n');
  const inicio = lineas.findIndex((l) =>
    new RegExp(`^export (type|interface|const) ${nombre}\\b`).test(l),
  );
  if (inicio < 0) return `// ${nombre}: no se encontró en contratos.ts`;

  let desde = inicio;
  while (desde > 0 && /^\s*(\/\*\*|\*|\/\/)/.test(lineas[desde - 1] ?? '')) desde--;

  let hasta = inicio;
  const primera = lineas[inicio] ?? '';
  if (primera.includes('{') && !primera.trimEnd().endsWith('};') && !/}\s*;?\s*$/.test(primera)) {
    while (hasta < lineas.length - 1 && !/^}/.test(lineas[hasta] ?? '')) hasta++;
  } else {
    while (hasta < lineas.length - 1 && !(lineas[hasta] ?? '').trimEnd().endsWith(';')) hasta++;
  }
  return lineas.slice(desde, hasta + 1).join('\n');
}
