import ts from 'typescript';
import { expect, test } from 'vitest';
import { PRINCIPIOS } from '../../src/components/propuesta/principios';
import { NUEVOS, PROBLEMAS, type PruebaAutomatica } from '../../src/components/propuesta/problemas';

const fuentes = import.meta.glob<string>(
  ['../e2e/*.spec.ts', './**/*.ts'],
  { query: '?raw', import: 'default', eager: true },
);

const archivos = new Map(Object.entries(fuentes).map(([ruta, texto]) => [
  ruta.startsWith('../e2e/') ? ruta.replace('../', 'tests/') : ruta.replace('./', 'tests/contratos/'),
  texto,
]));

function titulosDePlantilla(plantilla: ts.TemplateExpression, fuente: ts.SourceFile): string[] {
  // Los recorridos de accesibilidad y de altura generan sus títulos con un for…of sobre un catálogo literal.
  let bucle: ts.Node | undefined = plantilla.parent;
  while (bucle && !ts.isForOfStatement(bucle)) bucle = bucle.parent;
  if (!bucle || !ts.isVariableDeclarationList(bucle.initializer) || !ts.isIdentifier(bucle.expression)) return [];
  const variable = bucle.initializer.declarations[0]?.name.getText(fuente);
  const nombreCatalogo = bucle.expression.text;
  const catalogo = fuente.statements
    .filter(ts.isVariableStatement)
    .flatMap((sentencia) => [...sentencia.declarationList.declarations])
    .find(({ name }) => ts.isIdentifier(name) && name.text === nombreCatalogo)?.initializer;
  if (!catalogo || !ts.isArrayLiteralExpression(catalogo)) return [];

  return catalogo.elements.flatMap((elemento) => {
    let titulo = plantilla.head.text;
    for (const tramo of plantilla.templateSpans) {
      const expresion = tramo.expression;
      let valor: ts.Node | undefined;
      if (ts.isIdentifier(expresion) && expresion.text === variable) valor = elemento;
      if (ts.isPropertyAccessExpression(expresion) && expresion.expression.getText(fuente) === variable
        && ts.isObjectLiteralExpression(elemento)) {
        const propiedad = expresion.name.text;
        valor = elemento.properties.filter(ts.isPropertyAssignment)
          .find(({ name }) => ts.isIdentifier(name) && name.text === propiedad)?.initializer;
      }
      if (!valor || (!ts.isStringLiteralLike(valor) && !ts.isNumericLiteral(valor))) return [];
      titulo += valor.text + tramo.literal.text;
    }
    return [titulo];
  });
}

function leerTitulos(archivo: string, texto: string): Set<string> {
  const fuente = ts.createSourceFile(archivo, texto, ts.ScriptTarget.Latest, true);
  const pruebas = new Set<string>();
  for (const sentencia of fuente.statements) {
    if (!ts.isImportDeclaration(sentencia) || !ts.isStringLiteral(sentencia.moduleSpecifier)) continue;
    const paquete = sentencia.moduleSpecifier.text;
    if (paquete !== 'vitest' && paquete !== '@playwright/test') continue;
    const miembros = sentencia.importClause?.namedBindings;
    if (!miembros || !ts.isNamedImports(miembros)) continue;
    for (const { name, propertyName } of miembros.elements) {
      const exportado = (propertyName ?? name).text;
      // «it» es un alias de «test» en Vitest.
      if (exportado === 'test' || (paquete === 'vitest' && exportado === 'it')) pruebas.add(name.text);
    }
  }

  const titulos = new Set<string>();
  function visitar(nodo: ts.Node) {
    if (ts.isCallExpression(nodo)) {
      const llamada = nodo.expression;
      const esPrueba = ts.isIdentifier(llamada) && pruebas.has(llamada.text);
      const titulo = nodo.arguments[0];
      if (esPrueba && titulo) {
        if (ts.isStringLiteralLike(titulo)) titulos.add(titulo.text);
        if (ts.isTemplateExpression(titulo)) {
          for (const generado of titulosDePlantilla(titulo, fuente)) titulos.add(generado);
        }
      }
    }
    ts.forEachChild(nodo, visitar);
  }
  visitar(fuente);
  return titulos;
}

test('extrae títulos de pruebas individuales y omite títulos de suites', () => {
  const fuente = `
    import { describe, it as caso } from 'vitest';
    import { test } from '@playwright/test';
    describe('grupo Vitest', () => { caso('prueba de Vitest', () => {}); });
    test.describe('grupo Playwright', () => { test('prueba de Playwright', () => {}); });
  `;
  expect([...leerTitulos('ejemplo.test.ts', fuente)]).toEqual(['prueba de Vitest', 'prueba de Playwright']);
});

const ids = (prefijo: string, total: number) =>
  Array.from({ length: total }, (_, i) => prefijo + String(i + 1).padStart(2, '0'));

test('conserva los identificadores únicos y correlativos P01–P38 y N01–N19', () => {
  expect(PROBLEMAS.map(({ id }) => id)).toEqual(ids('P', 38));
  expect(NUEVOS.map(({ id }) => id)).toEqual(ids('N', 19));
});

const titulosPorArchivo = new Map<string, Set<string>>();

function comprobarPrueba(origen: string, { archivo, titulo }: PruebaAutomatica) {
  const referencia = `${origen} › ${archivo} › ${titulo}`;
  const texto = archivos.get(archivo);
  if (texto === undefined) throw new Error(`${referencia}. Archivo inexistente`);

  let titulos = titulosPorArchivo.get(archivo);
  if (!titulos) {
    titulos = leerTitulos(archivo, texto);
    titulosPorArchivo.set(archivo, titulos);
  }
  expect.soft(titulos, referencia).toContain(titulo);
}

const casos = [...PROBLEMAS, ...NUEVOS];

test('cada caso demostrado o en parte cita pruebas existentes por su título exacto', () => {
  for (const { id, clase, pruebas } of casos) {
    if (clase !== 'disenado') expect(pruebas, id).not.toHaveLength(0);
    for (const prueba of pruebas) comprobarPrueba(id, prueba);
  }
});

test('cada principio cita casos existentes y sus pruebas por título exacto', () => {
  expect(PRINCIPIOS.length).toBeGreaterThanOrEqual(7);
  expect(PRINCIPIOS.length).toBeLessThanOrEqual(9);
  const casosPorId = new Map(casos.map((caso) => [caso.id, caso]));

  for (const { titulo, casos: ids, pruebas } of PRINCIPIOS) {
    expect(ids, titulo).not.toHaveLength(0);
    expect(pruebas, titulo).not.toHaveLength(0);
    for (const prueba of pruebas) comprobarPrueba(titulo, prueba);
    for (const id of ids) {
      const caso = casosPorId.get(id);
      const referencia = `${titulo} › ${id}`;
      if (!caso) throw new Error(`${referencia}. Caso inexistente`);
      expect(pruebas.some((p) =>
        caso.pruebas.some((c) => c.archivo === p.archivo && c.titulo === p.titulo),
      ), referencia).toBe(true);
    }
  }
});
