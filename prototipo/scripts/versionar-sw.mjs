/** Versiona el worker de la salida estática que usa vercel deploy --prebuilt. */
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const ruta = new URL('../.vercel/output/static/sw.js', import.meta.url);
const marca = '__VERSION_SW__';
const codigo = await readFile(ruta, 'utf8');
if (!codigo.includes(marca)) throw new Error('Falta la marca de versión en el worker compilado.');

const version = randomUUID();
await writeFile(ruta, codigo.replace(marca, version));
console.log(`Service worker versionado: ${version}`);
