// Les capes PNG de barbes (assets/art/cares) i les poses manga completes per combinació (assets/art/manga_cap) han de coincidir amb el catàleg de data/cares.json.
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import cares from '../../data/cares.json';

const POSES = ['idle', 'patina_1', 'patina_3', 'driblat', 'defensa', 'intercepta', 'cau', 'celebra', 'celebra_puny', 'xut_pala_carrega', 'xut_pala_copeja', 'xut_front_carrega', 'xut_front_copeja', 'patina_cam',
  'patina_2', 'patina_cam_a', 'patina_cam_b', 'xut_pala_seguiment', 'xut_front_seguiment', 'passa_mig', 'intercepta_ini'];
const ESQUENA = ['esquena', 'esq_xut0', 'esq_xut1'];

describe('catàleg de cares', () => {
  it('cada pose de cap calb té el cap base i cada barba amb capa del catàleg té la seva', () => {
    const poses = Object.keys(cares.capes);
    expect(poses.sort()).toEqual(['esquena', 'idle', 'patina_cam_00']);
    for (const p of poses) {
      expect(existsSync(`assets/art/cares/${p}/base.png`), `${p}/base`).toBe(true);
      // la barba no es veu d'esquena
      if (p !== 'esquena') for (const b of cares.barbes) if ((b as { png?: string }).png) expect(existsSync(`assets/art/cares/${p}/barba_${(b as { png?: string }).png}.png`), `${p}/${b.nom}`).toBe(true);
    }
  });
  it('el catàleg té 4 pentinats (calb inclòs) i 3 barbes (sense inclosa)', () => {
    expect(cares.cabells.map(c => c.nom)).toEqual(['Calb', 'Curt', 'Despentinat', 'Mitja melena']);
    expect(cares.barbes).toHaveLength(3);
  });
  it('cada cabell amb poses manga té totes les combinacions amb barba definides i amb art (poses, capa de pèl i vistes d\'esquena)', () => {
    for (const c of cares.cabells) {
      const cap = (c as { cap?: string }).cap; if (!cap) continue;       // el calb va amb el cos base + capes de barba
      for (const b of cares.barbes) {
        const combo = (cares.combos as Record<string, Record<string, string>>)[cap]?.[(b as { cap?: string }).cap as string];
        expect(combo, `${c.nom} + ${b.nom}`).toBeTruthy();
        for (const p of POSES) expect(existsSync(`assets/art/manga_cap/${combo}/${p}.png`), `${combo}/${p}`).toBe(true);
      }
      const esq = (cares.esquena as Record<string, string>)[cap]; expect(esq, `${c.nom} d'esquena`).toBeTruthy();
      for (const p of ESQUENA) expect(existsSync(`assets/art/manga_cap/${esq}/${p}.png`), `${esq}/${p}`).toBe(true);
    }
  });
});
