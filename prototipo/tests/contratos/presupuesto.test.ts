/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { parse } from '@astrojs/compiler-rs';
import { decodeHTML } from 'entities';
import ts from 'typescript';
import { expect, test } from 'vitest';

const rutas = ['/', '/demo/hoy/', '/demo/buscar/', '/demo/roadmap/plan/r1/semana/2/'];
const limite = 300_000;
const origen = 'https://presupuesto.test';
const compilacion = new URL('../../.vercel/output/static/', import.meta.url);
const compilada = existsSync(new URL('index.html', compilacion));
const obligatoria = process.env['OS_AGENTICO_EXIGIR_PRESUPUESTO'] === '1';

interface NodoHtml {
  openingElement?: {
    name: { name: string };
    attributes: { name: { name: string }; value?: { value?: string } }[];
    end: number;
  };
  closingElement?: { start: number };
  children?: NodoHtml[];
}

function atributos(nodo: NodoHtml) {
  return Object.fromEntries((nodo.openingElement?.attributes ?? []).map(({ name, value }) =>
    [name.name.toLowerCase(), decodeHTML(value?.value ?? '')]));
}

function urlsSrcset(srcset = '') {
  return Array.from(srcset.matchAll(/(?:^|,)\s*(data:\S+|[^,\s]+)(?:\s+[^,]+)?/gi), (coincidencia) => coincidencia[1]);
}

function medir(ruta: string, carpeta: URL) {
  const pagina = new URL(ruta, origen);
  const recursos = new Map<string, number>();
  const modulos = new Set<string>();
  const leer = (url: URL) => {
    if (url.origin !== origen) throw new Error(`No se puede medir el recurso externo ${url.href}`);
    return readFileSync(new URL(`.${url.pathname}`, carpeta));
  };
  const cargar = (url: URL) => {
    url.hash = '';
    if (recursos.has(url.href)) return;
    const contenido = leer(url);
    recursos.set(url.href, gzipSync(contenido).length);
    return contenido;
  };
  const importar = (codigo: string, desde: URL) => {
    const modulo = ts.createSourceFile(desde.pathname, codigo, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    for (const nodo of modulo.statements) {
      if (!ts.isImportDeclaration(nodo) && !ts.isExportDeclaration(nodo)) continue;
      const referencia = nodo.moduleSpecifier;
      if (referencia && ts.isStringLiteralLike(referencia)) cargarModulo(new URL(referencia.text, desde));
    }
  };
  const cargarModulo = (url: URL) => {
    if (modulos.has(url.href)) return;
    modulos.add(url.href);
    importar((cargar(url) ?? leer(url)).toString(), url);
  };

  const imagen = (img: NodoHtml, fuentes: NodoHtml[] = []) => {
    const { loading, src, srcset } = atributos(img);
    if (loading?.toLowerCase() === 'lazy') return;
    const candidatos = [src, ...urlsSrcset(srcset), ...fuentes.flatMap((nodo) => urlsSrcset(atributos(nodo)['srcset']))];
    // El navegador elige una variante por imagen. Se presupuesta la más pesada sin fijar pantalla ni DPR.
    const variantes = candidatos
      .filter((url): url is string => Boolean(url && !url.startsWith('data:')))
      .map((url) => new URL(url, pagina))
      .map((url) => ({ url, bytes: gzipSync(leer(url)).length }))
      .sort((a, b) => b.bytes - a.bytes);
    const mayor = variantes[0];
    if (mayor) recursos.set(mayor.url.href, mayor.bytes);
  };

  const html = cargar(new URL('index.html', pagina))!.toString();
  const { ast, diagnostics } = parse(html);
  expect(diagnostics, `HTML compilado de ${ruta}`).toEqual([]);
  const visitar = (nodo: NodoHtml) => {
    const etiqueta = nodo.openingElement?.name.name.toLowerCase();
    const { as, href, rel, src, type } = atributos(nodo);
    const relaciones = rel?.toLowerCase().split(/\s+/) ?? [];
    if (etiqueta === 'link' && href) {
      if (relaciones.includes('stylesheet') || (relaciones.includes('preload') && as === 'font')) {
        cargar(new URL(href, pagina));
      }
      if (relaciones.includes('modulepreload')) cargarModulo(new URL(href, pagina));
    }
    if (etiqueta === 'script' && type === 'module') {
      if (src) cargarModulo(new URL(src, pagina));
      else importar(html.slice(nodo.openingElement?.end, nodo.closingElement?.start), pagina);
    }
    if (etiqueta === 'img') imagen(nodo);
    if (etiqueta === 'picture') {
      const img = nodo.children?.find((hijo) => hijo.openingElement?.name.name === 'img');
      if (img) imagen(img, nodo.children?.filter((hijo) => hijo.openingElement?.name.name === 'source'));
      return;
    }
    nodo.children?.forEach(visitar);
  };
  (ast['body'] as NodoHtml[]).forEach(visitar);
  return [...recursos.values()].reduce((total, bytes) => total + bytes, 0);
}

test.skipIf(!compilada && !obligatoria)('Cada ruta inicial pesa hasta 300 KB con gzip', () => {
  if (!compilada) throw new Error('Falta la compilación de Vercel. Ejecuta npm run build antes de medir.');
  const excedidas: string[] = [];
  for (const ruta of rutas) {
    const bytes = medir(ruta, compilacion);
    const resultado = `${ruta} ${(bytes / 1000).toFixed(2)} KB gzip (${bytes} bytes)`;
    console.info(resultado);
    if (bytes > limite) excedidas.push(resultado);
  }
  expect(excedidas, 'Rutas que superan los 300 KB gzip').toEqual([]);
});

if (!compilada && !obligatoria) console.info('Presupuesto omitido: no hay compilación. Usa npm run presupuesto para medirla.');
