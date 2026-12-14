import ts from 'typescript';
import { expect, test } from 'vitest';
import { DESTINOS_PRINCIPALES, GRUPOS_MENU, rutas } from '../../src/domain/manifiesto';
import { atributo, etiqueta, fuentes, leer, nodos, textoNodo, type NodoAstro } from './fuentes-de-la-casa';

const layout = 'src/layouts/Demo.astro';

test('N10 evita raya larga, punto medio separador y flecha pegada en los textos revisados', () => {
  const archivos = fuentes.filter(({ ruta }) => ruta.endsWith('.astro')
    || ruta.startsWith('src/data/') || ruta === 'src/domain/manifiesto.ts'
    || /^src\/components\/propuesta\/[^/]+\.ts$/.test(ruta));
  const infracciones = archivos.flatMap(({ ruta, textos }) => textos.filter((texto) => {
    return /—|\s·\s|\S→|→\S/u.test(texto);
  }).map((texto) => `${ruta} | ${texto.trim()}`));
  expect(infracciones).toEqual([]);
});


type Fuente = (typeof fuentes)[number];

function glosario() {
  const frontmatter = leer('src/pages/mapa/index.astro').split('---')[1]!;
  const ast = ts.createSourceFile('glosario.ts', frontmatter, ts.ScriptTarget.Latest, true);
  const filas = ast.statements.filter(ts.isVariableStatement)
    .flatMap((s) => [...s.declarationList.declarations])
    .find((d) => d.name.getText(ast) === 'glosario')?.initializer;
  if (!filas || !ts.isArrayLiteralExpression(filas)) throw new Error('No se encontró el glosario del mapa');
  return filas.elements.map((fila) => {
    if (!ts.isObjectLiteralExpression(fila)) throw new Error('Cada fila del glosario debe declarar sus datos');
    const propiedades = fila.properties.filter(ts.isPropertyAssignment);
    const nombre = propiedades.find((p) => p.name.getText(ast) === 'nombre')?.initializer;
    const destinos = propiedades.find((p) => p.name.getText(ast) === 'rutas')?.initializer;
    if (!nombre || !ts.isStringLiteral(nombre) || !destinos || !ts.isArrayLiteralExpression(destinos)) {
      throw new Error('Una fila del glosario no tiene nombre o rutas');
    }
    const claves = destinos.elements.map((el) => {
      const llamada = ts.isObjectLiteralExpression(el)
        ? el.properties.filter(ts.isPropertyAssignment).find((p) => p.name.getText(ast) === 'ruta')?.initializer : undefined;
      const acceso = llamada && ts.isCallExpression(llamada) ? llamada.expression : undefined;
      if (!acceso || !ts.isPropertyAccessExpression(acceso) || acceso.expression.getText(ast) !== 'rutas') {
        throw new Error('El glosario debe enlazar rutas del manifiesto');
      }
      return acceso.name.text;
    });
    return { nombre: nombre.text.replace(/ \(.*\)$/, ''), claves };
  });
}

function paginaDemo(ruta: string): Fuente {
  const slug = new URL(ruta, 'https://demo.local').pathname.split('/').filter(Boolean).join('/');
  const coincidencias = fuentes.filter((f) => {
    if (!f.ruta.startsWith('src/pages/demo/') || !f.ruta.endsWith('.astro')) return false;
    const patron = f.ruta.slice('src/pages/'.length).replace(/(?:\/index)?\.astro$/, '').split('/')
      .map((parte) => parte.startsWith('[') ? '[^/]+' : parte.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')).join('/');
    return new RegExp(`^${patron}$`).test(slug);
  });
  expect(coincidencias.map((f) => f.ruta), ruta).toHaveLength(1);
  return coincidencias[0]!;
}

function tituloFuente(f: Fuente, el: NodoAstro | undefined): string {
  if (!el) throw new Error(`${f.ruta} no tiene un título`);
  const prop = atributo(el, 'titulo');
  if (prop?.type === 'Literal') return textoNodo(prop).join('').trim();
  if (prop?.expression) return f.contenido.slice(prop.expression.start, prop.expression.end);
  return (el.children ?? []).map((hijo) => {
    if (hijo.expression) return f.contenido.slice(hijo.expression.start, hijo.expression.end);
    return [...nodos(hijo)].filter((nodo) => nodo.type === 'JSXText').flatMap(textoNodo).join('');
  }).join('').trim();
}

test('P18 concilia los nombres del glosario, menú y títulos de la demo', () => {
  const filas = glosario();
  function nombreDe(clave: string) {
    const coincidencias = filas.filter(({ claves }) => claves.includes(clave));
    expect(coincidencias, clave).toHaveLength(1);
    const fila = coincidencias[0]!;
    if (fila.claves.join('/') === 'perfil/ajustes') return fila.nombre.split(' y ')[fila.claves.indexOf(clave)];
    return fila.nombre;
  }

  const estaticas = {
    hoy: rutas.hoy(), buscar: rutas.buscar(), roadmap: rutas.roadmap(), comunidad: rutas.comunidad(),
    resumen: rutas.resumen(), ranking: rutas.ranking(), radar: rutas.radar(), sesiones: rutas.sesiones(),
    misCosas: rutas.misCosas(), beneficios: rutas.beneficios(), perfil: rutas.perfil(), ajustes: rutas.ajustes(),
    wrapped: rutas.wrapped(), menu: rutas.menu(),
  };
  for (const item of [...GRUPOS_MENU.flatMap(({ items }) => [...items]), ...DESTINOS_PRINCIPALES]) {
    if ('externo' in item) continue; // El Glosario Imperial vive fuera de la demo, en el sitio de Imperio.
    const clave = Object.entries(estaticas).find(([, ruta]) => ruta === item.ruta)?.[0];
    expect(clave, item.ruta).toBeDefined();
    expect(item.nombre, item.ruta).toBe(nombreDe(clave!));
  }

  const comprobadas = new Set<string>();
  function comprobar(ruta: string, pestaña: string, encabezado: string) {
    const f = paginaDemo(ruta);
    comprobadas.add(f.ruta);
    const titulos = (tipos: string[]) => f.elementos.filter((el) => tipos.includes(String(etiqueta(el))));
    expect(tituloFuente(f, titulos(['Demo', 'MarcoEntrada'])[0]), ruta).toBe(pestaña);
    expect(tituloFuente(f, titulos(['h1', 'Encabezado'])[0]), ruta).toBe(encabezado);
  }

  for (const [clave, ruta] of Object.entries(estaticas)) {
    const nombre = nombreDe(clave)!;
    // Hoy saluda por el nombre. El plan y el perfil identifican el registro.
    if (clave === 'hoy') comprobar(ruta, nombre, '`Hola, ${nombre}`');
    else if (clave === 'roadmap') comprobar(ruta, '`' + nombre + ', semana ${n}`', 'plan.titulo');
    else if (clave === 'perfil') comprobar(ruta, nombre, 'yo.nombre');
    else comprobar(ruta, nombre, nombre);
  }

  expect(nombreDe('fuente')).toBe('Fuente');
  expect(nombreDe('miembro')).toMatch(/^Perfil de \[nombre\]$/);
  expect(nombreDe('conversacion')).toBe(nombreDe('buscar'));
  comprobar(rutas.fuente('ficticia'), 'f.titulo', 'f.titulo');
  comprobar(rutas.miembro('ficticio'), '`' + nombreDe('miembro')!.replace('[nombre]', '${m.nombre}') + '`', 'm.nombre');
  comprobar(rutas.conversacion('ficticia'), 'titulo', 'titulo');
  comprobar(rutas.beneficio('ficticio'), 'b.titulo', 'b.titulo');
  comprobar(rutas.sesion('ficticia'), 's.titulo', 's.titulo');
  comprobar(rutas.primeraVez(), 'Crea tu cuenta', 'Crea tu cuenta');
  comprobar(rutas.ingresar(), 'Inicia sesión', 'Inicia sesión');
  comprobar(rutas.vincular(), 'Vincula tu cuenta de Skool', 'Vincula tu cuenta de Skool');
  const redireccion = paginaDemo('/demo/roadmap/');
  expect(redireccion.contenido).toMatch(/return Astro\.redirect\(rutas\.roadmap\(\)\)/);
  comprobadas.add(redireccion.ruta);
  expect(leer(layout)).toMatch(/GRUPOS_MENU\.map\(/);
  expect(leer(layout)).toMatch(/DESTINOS_PRINCIPALES\.map\(/);
  expect(leer(paginaDemo(rutas.menu()).ruta)).toMatch(/GRUPOS_MENU\.map\(/);
  expect([...comprobadas].sort()).toEqual(fuentes
    .filter(({ ruta }) => ruta.startsWith('src/pages/demo/') && ruta.endsWith('.astro'))
    .map(({ ruta }) => ruta));
});

test('P22 retira de la interfaz el vocabulario antiguo señalado en el informe', () => {
  expect(leer('src/components/propuesta/problemas.ts')).toContain('Plantillas en vez de templates');

  // P18, P22 y P31 incluyen rótulos viejos. «Members» y «Settings» también se vigilan.
  // Las páginas de la propuesta conservan citas históricas como la columna «Antes» del mapa.
  const viejo = /(?<![\p{L}\p{N}_])(?:leaderboard|members|chats?|settings|website|templates?|matchea|all[ -]time|[1-3](?:st|nd|rd)|acá|mi roadmap|roadmap [23]\.0|wrapped agéntico|descubrir el mío|posts guardados|qué me perdí)(?![\p{L}\p{N}_])/iu;
  const alcance = fuentes.filter(({ ruta }) => /^src\/(?:data\/|pages\/demo\/|components\/(?!propuesta\/)|layouts\/Demo\.astro|domain\/manifiesto\.ts|interactions\/)/.test(ruta));
  const infracciones = alcance.flatMap(({ ruta, textos }) => textos
    .filter((texto) => viejo.test(texto) || texto.trim() === 'Tu perfil')
    .map((texto) => `${ruta} | ${texto.trim()}`));
  expect(infracciones).toEqual([]);
});
