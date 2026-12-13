import { parse as parseAstro } from '@astrojs/compiler-rs';
import { decodeHTML } from 'entities';
import postcss from 'postcss';
import ts from 'typescript';

const crudas = import.meta.glob<string>('../../src/**/*.{astro,css,ts,tsx,js,jsx,svg}', {
  query: '?raw', import: 'default', eager: true,
});
export function leer(ruta: string): string {
  const contenido = crudas['../../' + ruta];
  if (contenido === undefined) throw new Error('No se encontró ' + ruta);
  return contenido;
}

export const imagenes = Object.keys(import.meta.glob(
  ['../../src/**/*.{png,jpg,jpeg,webp,avif,gif,ico,svg}', '../../public/**/*.{png,jpg,jpeg,webp,avif,gif,ico,svg}'],
  { query: '?url', import: 'default' },
)).map((ruta) => ruta.slice(6)).sort();

export interface NodoAstro {
  type: string;
  name?: string | NodoAstro;
  value?: string | NodoAstro | { cooked: string };
  start?: number;
  end?: number;
  children?: NodoAstro[];
  attributes?: NodoAstro[];
  expression?: NodoAstro;
  openingElement?: NodoAstro;
}

export function* nodos(valor: unknown): Generator<NodoAstro> {
  if (!valor || typeof valor !== 'object') return;
  if ('type' in valor && typeof valor.type === 'string') yield valor as NodoAstro;
  for (const hijo of Object.values(valor)) yield* nodos(hijo);
}

export const nombre = (nodo: NodoAstro | undefined) => {
  const nombreNodo = nodo?.name;
  return typeof nombreNodo === 'string' ? nombreNodo : nombreNodo?.name;
};
export const etiqueta = (nodo: NodoAstro) => nombre(nodo.openingElement?.name as NodoAstro | undefined);
export const atributo = (nodo: NodoAstro, clave: string) =>
  nodo.openingElement?.attributes?.find((a) => nombre(a) === clave)?.value as NodoAstro | undefined;

export const textoNodo = (nodo: NodoAstro): string[] => {
  if (['Literal', 'JSXText'].includes(nodo.type) && typeof nodo.value === 'string') return [decodeHTML(nodo.value)];
  if (nodo.type === 'TemplateElement' && typeof nodo.value === 'object' && 'cooked' in nodo.value) return [nodo.value.cooked];
  return [];
};

export const clasesElemento = (el: NodoAstro) =>
  ['class', 'class:list'].flatMap((clave) => [...nodos(atributo(el, clave))].flatMap(textoNodo))
    .flatMap((valor) => valor.trim().split(/\s+/))
    .filter((clase) => /^[a-z_][\w-]*$/i.test(clase));

export function literalesTS(ruta: string, fuente: string): string[] {
  const valores: string[] = [];
  function visitar(nodo: ts.Node) {
    if (ts.isStringLiteralLike(nodo) || ts.isTemplateLiteralToken(nodo)) valores.push(nodo.text);
    ts.forEachChild(nodo, visitar);
  }
  visitar(ts.createSourceFile(ruta, fuente, ts.ScriptTarget.Latest, true));
  return valores;
}

export const fuentes = Object.keys(crudas).map((ruta) => ruta.slice(6)).sort().map((ruta) => {
  const contenido = leer(ruta);
  const astro = ruta.endsWith('.astro') ? parseAstro(contenido).ast : undefined;
  const elementos = [...nodos(astro?.body)].filter((nodo) => nodo.type === 'JSXElement');
  const bloques = ruta.endsWith('.css') ? [contenido] : [];
  const fragmentos = contenido.match(/<style\b[^>]*>[\s\S]*?<\/style>/g) ?? [];
  bloques.push(...fragmentos.map((bloque) => bloque.replace(/^<style\b[^>]*>|<\/style>$/g, '')));
  for (const elemento of elementos) {
    const estilo = atributo(elemento, 'style');
    const expresion = estilo?.expression ?? estilo;
    const valor = [...nodos(expresion)].filter((n) => n.type === 'TemplateElement').flatMap(textoNodo).join('0');
    const css = valor || (estilo?.type === 'Literal' ? textoNodo(estilo).join('') : '');
    if (css) {
      const selector = [etiqueta(elemento), ...clasesElemento(elemento).map((clase) => '.' + clase)].join('');
      bloques.push(`${selector}[style] { ${css} }`);
    }
  }

  const textos: string[] = [];
  if (astro) {
    const ignorar = elementos.filter((nodo) => ['style', 'script'].includes(String(etiqueta(nodo))));
    for (const nodo of nodos(astro.body)) {
      if (ignorar.some((el) => (nodo.start ?? -1) >= el.start! && (nodo.end ?? -1) <= el.end!)) continue;
      textos.push(...textoNodo(nodo));
    }
    const frontmatter = contenido.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    textos.push(...literalesTS(ruta + '.ts', frontmatter));
    for (const [, codigo] of contenido.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
      textos.push(...literalesTS(ruta + '.ts', codigo!));
    }
  } else if (/\.[jt]sx?$/.test(ruta)) {
    textos.push(...literalesTS(ruta, contenido));
  }

  return { ruta, contenido, elementos, textos, bloques: bloques.map((bloque) => postcss.parse(bloque, { from: ruta })) };
});

export const declaraciones = fuentes.flatMap(({ ruta, bloques }) => bloques.flatMap((bloque) => {
  const resultado: { ruta: string; selector: string; propiedad: string; valor: string; medios?: string }[] = [];
  bloque.walkDecls((d) => {
    const medios = d.parent?.parent;
    resultado.push({
      ruta, selector: d.parent?.type === 'rule' ? d.parent.selector : '',
      propiedad: d.prop.toLowerCase(), valor: d.value,
      ...(medios?.type === 'atrule' && medios.name === 'media' ? { medios: medios.params } : {}),
    });
  });
  return resultado;
}));

export const archivoTokens = 'src/styles/tokens.css';
export const tokens = new Map(declaraciones
  .filter(({ ruta, selector, propiedad }) => (ruta === archivoTokens || ruta === 'src/styles/base.css')
    && selector === ':root' && propiedad.startsWith('--'))
  .reverse().map(({ propiedad, valor }) => [propiedad, valor]));
