import { describe, it, expect } from 'vitest';
import '../../src/ui/Sprites';   // primer: ArtNou forma part del cicle d'imports de Sprites
import { PATINA, triaFotograma } from '../../src/ui/ArtNou';

/** Atles de prova: els fotogrames que té un jugador. */
const atles = (lletres: string[]): Record<string, number> => Object.fromEntries(lletres.map(l => [`j_patinar_${l}`, 1]));
/** Fotograma de la fase `f` (0..11) del cicle de patinar. */
const fase = (frames: Record<string, number>, f: number): string | null => triaFotograma('j', frames, `patinac_${String(f).padStart(2, '0')}`, false);

describe('cicle de patinar', () => {
  it('té sis poses: A-D-B-C-E-B', () => {
    expect(PATINA).toEqual(['patinar_A', 'patinar_D', 'patinar_B', 'patinar_C', 'patinar_E', 'patinar_B']);
  });

  it('amb D i E, els 12 passos del cicle recorren les sis poses de dos en dos', () => {
    const frames = atles(['A', 'B', 'C', 'D', 'E']);
    const cicle = Array.from({ length: 12 }, (_, f) => fase(frames, f));
    expect(cicle).toEqual(['A', 'A', 'D', 'D', 'B', 'B', 'C', 'C', 'E', 'E', 'B', 'B'].map(l => `j_patinar_${l}`));
  });

  it('sense D ni E, fa servir A i C en el seu lloc', () => {
    const frames = atles(['A', 'B', 'C']);
    expect(fase(frames, 2)).toBe('j_patinar_A');
    expect(fase(frames, 8)).toBe('j_patinar_C');
  });
});
