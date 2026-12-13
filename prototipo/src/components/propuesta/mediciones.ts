import { rutas } from '../../domain/manifiesto';
import antes from './mediciones-antes.json' with { type: 'json' };

// Topes en celular (390 × 844): el alto medido el 13 dic 2026 más un margen de unos 150 px. En compu, la ventana.
function comparar(id: string, ruta: string, celular: number) {
  const captura = antes.find((pantalla) => pantalla.id === id);
  if (!captura) throw new Error(`Falta la medición del ANTES para ${id}`);

  return {
    ...captura,
    ruta,
    despuesMaximo: { celular, escritorio: 900 },
  };
}

export const MEDICIONES = {
  'que-me-perdi': comparar('que-me-perdi', rutas.resumen(), 1100),
  leaderboard: comparar('leaderboard', rutas.ranking(), 1400),
  'beneficios-catalogo': comparar('beneficios-catalogo', rutas.beneficios(), 1050),
  'beneficios-templates': comparar('beneficios-templates', rutas.beneficios('plantillas'), 1050),
  'roadmap-plan': comparar('roadmap-plan', rutas.roadmap({ semana: 2 }), 2300),
  radar: comparar('radar', rutas.radar(), 3100),
  'mi-perfil': comparar('mi-perfil', rutas.perfil(), 1650),
};

export const RESUMEN_ROADMAP_CELULAR = {
  antes: MEDICIONES['roadmap-plan'].celular,
  despuesMaximo: MEDICIONES['roadmap-plan'].despuesMaximo.celular,
};
