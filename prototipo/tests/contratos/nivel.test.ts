import { describe, expect, it } from 'vitest';
import { nivelCorto, textoNivel } from '../../src/domain/formato';
import { nombresNivel } from '../../src/data/miembros';

describe('Nombre del nivel', () => {
  it('el nivel 1 de Imperio no tiene nombre y se escribe sin coma colgando', () => {
    expect(nombresNivel[1]).toBe('');
    expect(textoNivel(1, nombresNivel[1]!)).toBe('Nivel 1');
    expect(nivelCorto(1, nombresNivel[1]!)).toBe('1');
  });
  it('del 2 al 9 lleva el nombre oficial', () => {
    expect(textoNivel(6, nombresNivel[6]!)).toBe('Nivel 6, Comandante');
    expect(nivelCorto(9, nombresNivel[9]!)).toBe('9, Æternum');
  });
});
