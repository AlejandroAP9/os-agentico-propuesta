/** Arte de la clase del Roadmap para Hoy (Opus · pantallas A). Mismo arte que el Roadmap, en miniatura. */
import type { Plan } from '../../domain/contratos';
import mago from '../../assets/arte/wizard.png';
import guerrero from '../../assets/arte/warrior.png';
import ninja from '../../assets/arte/ninja.png';
import dragon from '../../assets/arte/dragon.png';

const ARTE = {
  mago: { src: mago, alt: 'Tu clase en el Roadmap: el mago' },
  guerrero: { src: guerrero, alt: 'Tu clase en el Roadmap: el guerrero' },
  ninja: { src: ninja, alt: 'Tu clase en el Roadmap: el ninja' },
  dragon: { src: dragon, alt: 'Tu clase en el Roadmap: el dragón' },
} as const;

export const arteDeClase = (clase: Plan['clase']) => ARTE[clase];
