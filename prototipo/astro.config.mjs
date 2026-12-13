// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Todo es HTML precompilado salvo lo que declara `export const prerender = false`: las rutas de src/pages/api/
// (búsqueda, directorio, ranking, guardado y la conversación con BenjaBot en streaming) y la redirección
// de /demo/roadmap/ a la semana en curso. Si esas funciones fallan, los entregables siguen visibles.
export default defineConfig({
  site: 'https://os-agentico-propuesta-weld.vercel.app',
  trailingSlash: 'always',
  adapter: vercel({ maxDuration: 60 }),
  devToolbar: { enabled: false },
});
