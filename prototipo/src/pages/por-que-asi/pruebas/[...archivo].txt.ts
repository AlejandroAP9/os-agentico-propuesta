import type { APIRoute, GetStaticPaths } from 'astro';
import { PRINCIPIOS } from '../../../components/propuesta/principios';

const fuentes = import.meta.glob<string>(
  ['../../../../tests/e2e/*.spec.ts', '../../../../tests/contratos/*.test.ts'],
  { query: '?raw', import: 'default' },
);

export const getStaticPaths: GetStaticPaths = async () => {
  const archivos = new Set(PRINCIPIOS.flatMap(({ pruebas }) => pruebas.map(({ archivo }) => archivo)));
  return Promise.all([...archivos].map(async (archivo) => {
    const leer = fuentes['../../../../' + archivo];
    if (!leer) throw new Error('No se encontró la prueba citada en Por qué así: ' + archivo);
    return { params: { archivo }, props: { texto: await leer() } };
  }));
};

export const GET: APIRoute = ({ props }) =>
  new Response(props['texto'], { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
