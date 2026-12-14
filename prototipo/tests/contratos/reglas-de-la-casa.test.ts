import { expect, test } from 'vitest';
import {
  archivoTokens, atributo, clasesElemento, declaraciones, etiqueta, fuentes, imagenes, leer, nodos, textoNodo, tokens,
} from './fuentes-de-la-casa';

const roadmap = 'src/components/roadmap/';
const boton = 'src/components/ui/Boton.astro';
const demo = 'src/layouts/Demo.astro';
const fuentesAstro = fuentes.filter(({ ruta }) => ruta.endsWith('.astro'));

type Declaracion = (typeof declaraciones)[number];
const contexto = ({ ruta, selector, propiedad, valor }: Declaracion) => `${ruta} ${selector} | ${propiedad}: ${valor}`;
const variables = (valor: string) => [...valor.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]!);

function resolver(valor: string, locales = tokens, visitados: string[] = []): string {
  return valor.replace(/var\(\s*(--[\w-]+)\s*\)/g, (original: string, nombre: string) => {
    const token = locales.get(nombre) ?? tokens.get(nombre);
    return token === undefined || visitados.includes(nombre) ? original : resolver(token, locales, [...visitados, nombre]);
  });
}

const variablesLocales = new Map<string, Map<string, string>>();
for (const { ruta, selector, propiedad, valor } of declaraciones) {
  if (!propiedad.startsWith('--')) continue;
  const clave = ruta + '|' + selector;
  const locales = variablesLocales.get(clave) ?? new Map<string, string>();
  locales.set(propiedad, valor);
  variablesLocales.set(clave, locales);
}
const resolverEn = (d: Declaracion) => resolver(d.valor, variablesLocales.get(d.ruta + '|' + d.selector));

function* funciones(valor: string, patron: RegExp): Generator<string> {
  for (const coincidencia of valor.matchAll(patron)) {
    const inicio = coincidencia.index!;
    let fin = inicio + coincidencia[0].length;
    let nivel = 1;
    while (fin < valor.length && nivel) {
      const caracter = valor[fin++];
      if (caracter === '(') nivel++;
      if (caracter === ')') nivel--;
    }
    yield valor.slice(inicio, fin);
  }
}

function rgbHex(valor: string): number[] {
  const hex = valor.slice(1);
  const ancho = hex.length < 5 ? 1 : 2;
  return [0, 1, 2].map((i) => {
    const canal = hex.slice(i * ancho, (i + 1) * ancho);
    return Number.parseInt(ancho === 1 ? canal.repeat(2) : canal, 16);
  });
}

const hex = /#[0-9a-f]{3,8}\b/gi;
const funcionesColor = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;

function coloresRGB(valor: string): { literal: string; canales: number[] }[] {
  const colores = [...valor.matchAll(hex)].filter(([literal]) => [4, 5, 7, 9].includes(literal.length))
    .map(([literal]) => ({ literal, canales: rgbHex(literal) }));
  for (const literal of funciones(valor, /\brgba?\(/gi)) {
    const cuerpo = literal.slice(literal.indexOf('(') + 1, -1);
    const canales = cuerpo.trim().split(/[,\s/]+/).slice(0, 3)
      .map((canal) => canal.endsWith('%') ? Number.parseFloat(canal) * 255 / 100 : Number(canal));
    if (canales.length === 3 && canales.every(Number.isFinite)) colores.push({ literal, canales });
  }
  return colores;
}

function matiz([r, g, b]: number[]): number {
  const maximo = Math.max(r!, g!, b!);
  const delta = maximo - Math.min(r!, g!, b!);
  if (delta === 0) return NaN;
  const sector = maximo === r ? (g! - b!) / delta : maximo === g ? (b! - r!) / delta + 2 : (r! - g!) / delta + 4;
  return (sector * 60 + 360) % 360;
}

function prohibido(h: number): boolean {
  const grados = ((h % 360) + 360) % 360;
  return grados >= 230 && grados <= 300;
}

test('N05 mantiene las etiquetas en caja natural y con espaciado de hasta 0,05 em', () => {
  const infracciones = declaraciones.filter((d) => {
    const { ruta, selector, propiedad, valor } = d;
    // Sólo espacia los dígitos escritos en el input de código de Skool. Su rótulo es otro elemento.
    if (ruta === 'src/components/entrada/Campo.astro' && selector === '.acampo__entrada--espaciada'
      && propiedad === 'letter-spacing' && valor === '0.4em') return false;
    const resuelto = resolverEn(d);
    if (propiedad === 'text-transform') return /\buppercase\b/i.test(resuelto);
    if (propiedad !== 'letter-spacing' || /^(?:normal|inherit|unset|initial|0)$/.test(resuelto)) return false;
    const medida = /^([+-]?(?:\d*\.)?\d+)(em|rem|px)?$/i.exec(resuelto);
    if (!medida) return true;
    return Number(medida[1]) > (medida[2] === 'px' ? 0.8 : 0.05);
  });
  expect(infracciones.map(contexto)).toEqual([]);
  expect(leer('src/pages/demo/ingresar/index.astro')).toMatch(/etiqueta="Correo"[\s\S]+etiqueta="Contraseña"/);
  const buscar = fuentesAstro.find(({ ruta }) => ruta === 'src/pages/demo/buscar/index.astro')!;
  expect(buscar.textos.map((t) => t.trim())).toContain('Tus conversaciones');
});

const declaracionesFuente = declaraciones.filter(({ propiedad }) => /^(?:font|font-family|--fuente-[\w-]+)$/.test(propiedad));

test('N09 reserva la tipografía pixel y su respaldo monoespaciado para el jefe', () => {
  const infracciones = declaracionesFuente.filter((d) => {
    const { ruta, selector, propiedad, valor } = d;
    if (!/press start 2p|\b(?:ui-)?monospace\b|\b\w*mono\b|\b(?:courier|consolas|menlo|monaco)\b/i.test(resolverEn(d))) return false;
    // El sistema de diseño muestra la misma muestra del jefe con su nombre ficticio.
    const permitidos = [
      [archivoTokens, ':root', '--fuente-juego'],
      [roadmap + 'VistaJefe.astro', '.jefe__nombre', 'font-family'],
      [roadmap + 'ResumenJefe.astro', '.rjefe__nombre', 'font'],
      ['src/pages/sistema/index.astro', 'p.tipo__muestra[style]', 'font'],
    ];
    return !permitidos.some(([archivo, regla, prop]) => ruta === archivo && selector === regla && propiedad === prop
      && (propiedad === '--fuente-juego' ? /^['"]Press Start 2P['"], monospace$/.test(valor) : /var\(--fuente-juego\)$/.test(valor)));
  });
  expect(infracciones.map(contexto)).toEqual([]);
  const cifras = declaraciones.filter(({ ruta, selector }) => ruta === 'src/styles/base.css' && selector === '.cifra');
  expect(cifras).toEqual(expect.arrayContaining([
    expect.objectContaining({ propiedad: 'font-family', valor: 'var(--fuente-cifras)' }),
    expect.objectContaining({ propiedad: 'font-variant-numeric', valor: 'tabular-nums' }),
  ]));
  expect(tokens.get('--fuente-ui')).toMatch(/^'Manrope Variable'/);
  expect(tokens.get('--fuente-cifras')).toMatch(/^'Manrope Variable'/);
});

test('N03 mantiene los degradados azul violeta dentro del arte del Wrapped y de las clases', () => {
  // Convierte las paradas hex y rgb/rgba a matiz HSL, con porcentajes y alfa admitidos.
  // Los avatares calculan HSL en CSS: se prueban todos los tonos de su paleta y el desplazamiento de cada parada.
  const paleta = leer('src/domain/tono.ts').match(/const TONOS = \[([^\]]+)\]/)?.[1]?.split(',').map(Number);
  expect(paleta?.every(Number.isFinite)).toBe(true);
  const infracciones: string[] = [];
  for (const d of declaraciones) {
    const arteWrapped = d.ruta === 'src/pages/demo/wrapped/2026/index.astro'
      && /^\.(?:tarjeta__arte|wrapped__arte)\b/.test(d.selector);
    const arteClase = [roadmap + 'MisionActual.astro', 'src/components/hoy/BloqueMision.astro'].includes(d.ruta)
      && /\.(?:actual__arte|mision__arte)\b/.test(d.selector);
    if (arteWrapped || arteClase) continue;
    for (const degradado of funciones(resolverEn(d), /\b(?:repeating-)?(?:linear|radial)-gradient\(/gi)) {
      const azules = coloresRGB(degradado).filter(({ canales }) => prohibido(matiz(canales))).map(({ literal }) => literal);
      for (const hsl of funciones(degradado, /\bhsla?\(/gi)) {
        const fijo = /^hsla?\(\s*([+-]?[\d.]+)(?:deg)?[\s,]/i.exec(hsl);
        const avatar = /^hsla?\(\s*(?:calc\()?var\(--tono(?:,\s*([\d.]+))?\)(?:\s*([+-])\s*([\d.]+)\))?\s/i.exec(hsl);
        if (fijo && prohibido(Number(fijo[1]))) azules.push(hsl);
        if (avatar) {
          const tonos = avatar[1] ? [...paleta!, Number(avatar[1])] : paleta!;
          const desplazamiento = Number(avatar[4] ?? 0) * (avatar[3] === '-' ? -1 : 1);
          if (tonos.some((tono) => prohibido(tono + desplazamiento))) azules.push(hsl);
        }
      }
      if (azules.length) infracciones.push(`${contexto(d)} (${azules.join(', ')})`);
    }
  }
  expect(infracciones).toEqual([]);
});

const selectores = (selector: string) => selector.split(',').map((parte) => parte.trim());
const clases = (selector: string) => [...selector.matchAll(/\.([\w-]+)/g)].map(([, clase]) => clase!);
test('N02 usa verde en botones principales y evita fondos dorados en controles revisados', () => {
  const familiasOro = [...tokens.keys()].filter((token) => token.startsWith('--oro'));
  const dorados = new Set(familiasOro.flatMap((token) => coloresRGB(resolver(tokens.get(token)!))
    .map(({ canales }) => canales.map(Math.round).join(','))));
  const fondos = declaraciones.filter(({ propiedad }) => /^background(?:-color|-image)?$/.test(propiedad));
  const controles = new Map(fuentesAstro.map(({ ruta, elementos }) => [ruta, new Set(elementos
    .filter((el) => ['a', 'button', 'Boton', 'summary'].includes(String(etiqueta(el)))
      || atributo(el, 'role')?.value === 'button')
    .flatMap(clasesElemento))]));
  // Única excepción: el acceso al Wrapped. El Wrapped es el resumen de lo ganado en el año, así que su dorado
  // sigue la regla «dorado para lo ganado». Se nombra el selector exacto para que no se abra a otros controles.
  const accesosAlWrapped = new Set(['.cabecera__wrapped', '.barra__joya']);
  const infracciones: string[] = [];
  for (const d of fondos) {
    if (d.ruta.endsWith('layouts/Demo.astro') && selectores(d.selector).every((s) => accesosAlWrapped.has(s))) continue;
    const esControl = selectores(d.selector).some((selector) => {
      if (/::(?:before|after)\b/.test(selector)) return false;
      const objetivo = selector.split(/\s+[>+~]?\s*|[>+~](?![^[]*\])/).at(-1) ?? '';
      return d.ruta === boton || /^(?:button|boton|a|summary)(?=$|[.[:#])/i.test(objetivo)
        || clases(objetivo).some((clase) => /bot[oó]n|acci[oó]n/i.test(clase) || controles.get(d.ruta)?.has(clase));
    });
    if (!esControl) continue;
    // El cristal común lleva dorado en su filo (border-box), no en el relleno del control.
    const relleno = resolverEn({ ...d, valor: d.valor.replace(/var\(--cristal-tarjeta\)/g, 'var(--cristal-fondo)') });
    if (variables(d.valor).some((token) => familiasOro.includes(token))
      || coloresRGB(relleno).some(({ canales }) => dorados.has(canales.map(Math.round).join(',')))
      || /\b(?:gold|goldenrod)\b/i.test(relleno)) infracciones.push(contexto(d));
    if (/\.boton--principal\b/.test(d.selector) && !/^var\(--verde(?:-boton|-hover)?\)$/.test(d.valor)) {
      infracciones.push(contexto(d));
    }
  }
  expect(infracciones).toEqual([]);
  const principal = fondos.find(({ ruta, selector, propiedad }) => ruta === boton && selector === '.boton--principal' && propiedad === 'background');
  expect(principal?.valor).toBe('var(--verde-boton)');
  const accion = coloresRGB(resolver(principal!.valor));
  expect(accion.length).toBeGreaterThan(0);
  for (const color of accion) {
    expect(matiz(color.canales), color.literal).toBeGreaterThanOrEqual(90);
    expect(matiz(color.canales), color.literal).toBeLessThanOrEqual(170);
  }
});


test('P19 usa tokens para los colores de componentes y páginas demo revisados', () => {
  const alcance = /^(?:src\/components\/|src\/pages\/demo\/)/;
  // Los avatares son arte generado: los tres renderizadores usan el tono validado en N03.
  const avatares = new Map([
    ['src/components/ui/Avatar.astro', '.avatar'],
    ['src/pages/demo/comunidad/radar/index.astro', '.av'],
    ['src/pages/demo/comunidad/ranking/index.astro', '.av'],
  ]);
  const colorConNombre = /\b(?:white|black|red|blue|purple|violet|green|gold|goldenrod|silver|orange|rebeccapurple|yellow|pink|magenta|fuchsia|cyan|aqua|lime|teal|navy|gray|grey|maroon|brown)\b/i;
  function colorLiteral(valor: string, propiedad: string): boolean {
    const sinVariables = valor.replace(/var\(\s*--[\w-]+\s*\)/g, '');
    const colorDirecto = /^(?:background(?:-color)?|(?:[a-z-]+-)?color|fill|stroke)$/.test(propiedad)
      && /^[a-z]+$/i.test(valor) && !/^(?:none|currentcolor|transparent|inherit|initial|unset|revert)$/i.test(valor);
    return colorDirecto || [...sinVariables.matchAll(hex)].length > 0 || colorConNombre.test(sinVariables)
      || [...funciones(valor, funcionesColor)].some((f) => !/^rgb\(from\s+var\(--[\w-]+\)\s+r g b\s*\/\s*[\d.]+\)$/.test(f));
  }

  const infracciones = declaraciones.filter((d) => {
    if (!alcance.test(d.ruta)) return false;
    // En alto contraste el sistema operativo elige el color del indicador de foco.
    if (d.propiedad === 'outline-color' && d.valor === 'Highlight' && d.medios === '(forced-colors: active)') return false;
    const esDibujoAvatar = d.propiedad === 'background' && avatares.get(d.ruta) === d.selector;
    const valor = esDibujoAvatar ? d.valor.replace(/hsla?\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi, '') : d.valor;
    return colorLiteral(valor, d.propiedad);
  }).map(contexto);
  for (const fuente of fuentesAstro.filter(({ ruta }) => alcance.test(ruta))) {
    for (const el of fuente.elementos) {
      for (const prop of ['fill', 'stroke', 'color', 'bgcolor', 'stop-color', 'flood-color']) {
        for (const valor of [...nodos(atributo(el, prop))].flatMap(textoNodo)) {
          if (colorLiteral(valor, prop)) infracciones.push(`${fuente.ruta} <${etiqueta(el)}> ${prop}=${valor}`);
        }
      }
    }
  }
  expect(infracciones).toEqual([]);
});


test('N13 la corona de marca sale de un solo archivo a través de Corona', () => {
  // Los favicons y los íconos de instalación son derivados rasterizados de tamaños fijos.
  const fuentesMarca = imagenes.filter((ruta) =>
    /(?:corona|crown).*\.(?:png|jpe?g|webp|avif|gif|ico|svg)$/i.test(ruta));
  expect(fuentesMarca).toEqual(['src/assets/corona.png']);
  const usanArchivo = fuentes.filter(({ contenido }) => /(?:corona|crown)[\w.-]*\.(?:png|jpe?g|webp|svg)\b/i.test(contenido));
  expect(usanArchivo.map(({ ruta }) => ruta)).toEqual(['src/components/ui/Corona.astro']);
  for (const ruta of [demo, 'src/components/entrada/MarcoEntrada.astro', 'src/layouts/Propuesta.astro']) {
    expect(fuentesAstro.find((f) => f.ruta === ruta)?.elementos.some((el) => etiqueta(el) === 'Corona'), ruta).toBe(true);
  }
});

test('P20 usa tres fuentes web locales y un solo set de íconos', () => {
  const familias = new Set<string>();
  const genericas = new Set(['system-ui', '-apple-system', 'sans-serif', 'monospace', 'serif', 'inherit', 'initial', 'unset']);
  for (const { propiedad, valor } of declaracionesFuente) {
    const familiaToken = /var\(--fuente-[\w-]+\).*$/i.exec(valor)?.[0];
    const lista = propiedad === 'font'
      ? resolver(familiaToken ?? valor.replace(/^.*?\b(?:\d*\.)?\d+(?:px|rem|em|%)\s*(?:\/\s*[\d.]+(?:px|rem|em|%)?\s*)?\s+/, ''))
      : resolver(valor);
    for (const item of lista.split(',')) {
      const familia = item.trim().replace(/^(['"])(.*)\1$/, '$2');
      if (!genericas.has(familia)) familias.add(familia);
    }
  }
  expect([...familias].sort()).toEqual(['Manrope Variable', 'Outfit Variable', 'Press Start 2P']);
  const imports = fuentes.flatMap(({ bloques }) => bloques.flatMap((bloque) => {
    const fuentesLocales: string[] = [];
    bloque.walkAtRules('import', ({ params }) => {
      if (/font|https?:/i.test(params)) fuentesLocales.push(params.replace(/['"]/g, ''));
    });
    return fuentesLocales;
  }));
  expect(imports.sort()).toEqual([
    '@fontsource-variable/manrope/wght.css', '@fontsource-variable/outfit/wght.css', '@fontsource/press-start-2p/400.css',
  ]);
  // El mapa vectorial y el sprite son ilustración. La variante para HTML de las islas lee ICONOS.
  const svgEspeciales = ['src/components/propuesta/MapaSvg.astro', roadmap + 'SpriteJefe.astro'];
  const svg = fuentesAstro.filter(({ elementos }) => elementos.some((el) => etiqueta(el) === 'svg')).map(({ ruta }) => ruta);
  expect(svg.filter((ruta) => !svgEspeciales.includes(ruta))).toEqual(['src/components/ui/Icono.astro']);
  const fuentesSvg = fuentes.filter(({ ruta, contenido }) => /\.[jt]sx?$/.test(ruta) && /<svg\b/.test(contenido));
  expect(fuentesSvg.map(({ ruta }) => ruta)).toEqual(['src/components/buscar/fuentes.ts', 'src/components/ui/iconos.ts']);
  expect(leer('src/components/buscar/fuentes.ts')).toMatch(/\$\{ICONOS\[nombre\]\}<\/svg>/);
  expect(leer('src/components/ui/Icono.astro')).toMatch(/ICONOS\[nombre\]/);
});


function luminancia(canales: number[]): number {
  // WCAG 2.2: luminancia relativa sRGB y relación (L1 + 0,05) / (L2 + 0,05).
  const lineales = canales.map((canal) => {
    const srgb = canal / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lineales[0]! + 0.7152 * lineales[1]! + 0.0722 * lineales[2]!;
}

function comprobarContraste(frente: string, fondo: string, minimo: number) {
  const colores = [frente, fondo].map((valor) => {
    const literal = resolver(tokens.get(valor) ?? valor);
    expect(literal, valor).toMatch(/^#(?:[\da-f]{3}|[\da-f]{6})$/i);
    return luminancia(rgbHex(literal));
  }).sort((a, b) => b - a);
  const contraste = (colores[0]! + 0.05) / (colores[1]! + 0.05);
  expect(contraste, `${frente} sobre ${fondo}`).toBeGreaterThanOrEqual(minimo);
}

test('P21 cumple el contraste WCAG de los tokens y mantiene el texto XS en 13 px o más', () => {
  for (const superficie of ['--fondo', '--superficie-1', '--superficie-2', '--superficie-3']) {
    for (const texto of ['--texto-0', '--texto-1', '--texto-2']) comprobarContraste(texto, superficie, 4.5);
  }
  comprobarContraste('--verde', '--fondo', 3);
  comprobarContraste('--oro', '--fondo', 3);
  comprobarContraste('--verde-texto', '--fondo', 4.5);
  comprobarContraste('--oro', '--fondo', 4.5);
  const paradas = coloresRGB(resolver(tokens.get('--verde-boton')!));
  expect(paradas.length).toBeGreaterThan(0);
  for (const { literal } of paradas) comprobarContraste('--texto-sobre-accion', literal, 4.5);
  const medidas = declaraciones.filter(({ propiedad }) => propiedad === '--texto-xs');
  expect(medidas.length).toBeGreaterThan(0);
  for (const { valor, ruta } of medidas) {
    const medida = /^([\d.]+)(px|rem)$/.exec(resolver(valor));
    expect(medida, ruta).not.toBeNull();
    expect(Number(medida?.[1]) * (medida?.[2] === 'rem' ? 16 : 1), ruta).toBeGreaterThanOrEqual(13);
  }
});

test('N19 limita a 75 ch el ancho de los párrafos de propuesta y detalle', () => {
  const base = declaraciones.find(({ ruta, selector, propiedad }) =>
    ruta === 'src/styles/base.css' && selector === 'p' && propiedad === 'max-width');
  const medida = (valor: string) => Number(/^([\d.]+)ch$/.exec(resolver(valor))?.[1]);
  expect(medida(base?.valor ?? '')).toBeGreaterThan(0);
  expect(medida(base?.valor ?? '')).toBeLessThanOrEqual(75);

  for (const ruta of [demo, 'src/layouts/Propuesta.astro', 'src/components/entrada/MarcoEntrada.astro',
    'src/pages/sistema/index.astro', 'src/pages/404.astro']) {
    expect(leer(ruta), ruta).toMatch(/import ['"][^'"]+\/styles\/base\.css['"]/);
  }
  const identidades = new Map(fuentesAstro.map(({ ruta, elementos }) => [
    ruta, new Set(elementos.filter((el) => etiqueta(el) === 'p').flatMap(clasesElemento)),
  ]));
  const sobrescritos = declaraciones.filter((d) => {
    if (!/^max-(?:width|inline-size)$/.test(d.propiedad) || d === base) return false;
    const afectaParrafo = selectores(d.selector).some((selector) => {
      const objetivo = selector.replace(/:global\(([^)]+)\)/g, '$1').split(/\s+|[>+~]/).at(-1) ?? '';
      return /^p\b/.test(objetivo) || clases(objetivo).some((c) => identidades.get(d.ruta)?.has(c));
    });
    return afectaParrafo && !(medida(d.valor) <= 75);
  });
  expect(sobrescritos.map(contexto)).toEqual([]);
});
