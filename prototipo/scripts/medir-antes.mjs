import { existsSync } from 'node:fs';
import { open, writeFile } from 'node:fs/promises';

const referencias = new URL('../../referencias/', import.meta.url);
if (!existsSync(referencias)) {
  console.error('No se encontró ../referencias/ junto a prototipo/. El repositorio público trae mediciones-antes.json; para regenerarlo necesitas las capturas originales del concurso.');
  process.exit(1);
}

const capturas = new URL('02 Pantallas actuales/', referencias);
const salida = new URL('../src/components/propuesta/mediciones-antes.json', import.meta.url);
const firmaPng = Buffer.from('89504e470d0a1a0a', 'hex');
const topesDeCaptura = new Set([14000, 10000, 8400]);
const pantallas = [
  ['20-que-me-perdi', 'Qué me perdí'],
  ['40-leaderboard', 'Ranking'],
  ['50-beneficios-catalogo', 'Beneficios, catálogo'],
  ['51-beneficios-templates', 'Beneficios, plantillas'],
  ['60-roadmap-plan', 'Roadmap'],
  ['70-radar', 'Radar'],
  ['80-mi-perfil', 'Mi perfil'],
];

async function medir(carpeta, archivo) {
  const png = await open(new URL(`${carpeta}/${archivo}`, capturas));
  try {
    const encabezado = Buffer.alloc(24);
    const { bytesRead } = await png.read(encabezado);
    if (bytesRead !== encabezado.length || !encabezado.subarray(0, 8).equals(firmaPng)
      || encabezado.readUInt32BE(8) !== 13 || encabezado.toString('ascii', 12, 16) !== 'IHDR') {
      throw new Error(`Encabezado PNG inválido en ${carpeta}/${archivo}`);
    }
    const ancho = encabezado.readUInt32BE(16);
    const alto = encabezado.readUInt32BE(20);
    if (!ancho || !alto) throw new Error(`Dimensiones inválidas en ${carpeta}/${archivo}`);

    // Las capturas están a 2x. El recorte se detecta en píxeles de imagen.
    return { alto: alto / 2, alMenos: topesDeCaptura.has(alto) };
  } finally {
    await png.close();
  }
}

const mediciones = [];
for (const [pantalla, nombre] of pantallas) {
  const archivo = `${pantalla}-completa.png`;
  const [celular, escritorio] = await Promise.all([medir('Celular', archivo), medir('Escritorio', archivo)]);
  mediciones.push({
    id: pantalla.slice(3),
    nombre,
    celular,
    escritorio,
    fuente: `captura del concurso ${archivo}`,
  });
}

await writeFile(salida, JSON.stringify(mediciones, null, 2) + '\n');
console.log(`Medidas ${mediciones.length} pantallas en celular y compu. JSON actualizado en src/components/propuesta/mediciones-antes.json.`);
