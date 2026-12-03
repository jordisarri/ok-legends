// Les capes PNG de cabells i barbes (assets/art/cares) han de coincidir amb el catàleg de data/cares.json.
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import cares from '../../data/cares.json';

describe('catàleg de cares en PNG', () => {
  const poses = Object.keys(cares.capes);
  it('cada pose té el cap calb base i cada cabell i barba del catàleg té la seva capa', () => {
    expect(poses.sort()).toEqual(['esquena', 'idle', 'patina_cam_00']);
    for (const p of poses) {
      expect(existsSync(`assets/art/cares/${p}/base.png`), `${p}/base`).toBe(true);
      for (const c of cares.cabells) if ((c as { png?: string }).png) expect(existsSync(`assets/art/cares/${p}/cabell_${(c as { png?: string }).png}.png`), `${p}/${c.nom}`).toBe(true);
      // la barba no es veu d'esquena
      if (p !== 'esquena') for (const b of cares.barbes) if ((b as { png?: string }).png) expect(existsSync(`assets/art/cares/${p}/barba_${(b as { png?: string }).png}.png`), `${p}/${b.nom}`).toBe(true);
    }
  });
  it('el catàleg té 5 pentinats (calb inclòs) i 3 barbes (sense inclosa)', () => {
    expect(cares.cabells.map(c => c.nom)).toHaveLength(5);
    expect(cares.barbes).toHaveLength(3);
  });
});
