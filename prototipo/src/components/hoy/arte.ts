/** Arte del personaje del Roadmap para Hoy. Mismo arte que el Roadmap, en miniatura. */
import type { Plan } from '../../domain/contratos';
import bardo from '../../assets/arte/wizard.png';
import aprendiz from '../../assets/arte/warrior.png';
import mercenario from '../../assets/arte/ninja.png';
import arquitecto from '../../assets/arte/dragon.png';

const ARTE = {
  aprendiz: { src: aprendiz, alt: 'Tu personaje en el Roadmap: el Aprendiz' },
  bardo: { src: bardo, alt: 'Tu personaje en el Roadmap: el Bardo' },
  mercenario: { src: mercenario, alt: 'Tu personaje en el Roadmap: el Mercenario' },
  arquitecto: { src: arquitecto, alt: 'Tu personaje en el Roadmap: el Arquitecto' },
} as const;

export const arteDeClase = (clase: Plan['clase']) => ARTE[clase];
