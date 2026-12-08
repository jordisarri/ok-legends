// Poses manga completes: traducció de les poses del joc a les dibuixades i tria de la combinació de cabell i barba.
import { describe, it, expect } from 'vitest';
import { poseNova, comboCap, comboPuny, URLS_CAP } from '../../src/ui/PosesCap';

describe('poseNova', () => {
  it('les poses dibuixades es queden com són', () => { expect(poseNova('idle')).toBe('idle'); expect(poseNova('xut_front_copeja')).toBe('xut_front_copeja'); });
  it('la passada, l\'entrada i la intercepció comparteixen dibuix; el regat és el driblat', () => {
    expect(poseNova('passada')).toBe('intercepta'); expect(poseNova('entrada')).toBe('intercepta'); expect(poseNova('regat')).toBe('driblat');
  });
  it('el cicle de patinar alterna patina_1, patina_2 (lliscar) i patina_3', () => {
    expect([0, 3, 6, 9].map(i => poseNova(`patinac_${String(i).padStart(2, '0')}`))).toEqual(['patina_1', 'patina_2', 'patina_3', 'patina_2']);
  });
  it('els fotogrames de les animacions agafen la pose d\'armar o la de colpejar', () => {
    expect(poseNova('anim_xut_lat_01')).toBe('xut_pala_carrega'); expect(poseNova('anim_xut_lat_04')).toBe('xut_pala_copeja'); expect(poseNova('anim_xut_lat_06')).toBe('xut_pala_seguiment');
    expect(poseNova('anim_xut_front_00')).toBe('xut_front_carrega'); expect(poseNova('anim_xut_front_04')).toBe('xut_front_copeja'); expect(poseNova('anim_xut_front_06')).toBe('xut_front_seguiment');
    expect([0, 3, 6, 9].map(i => poseNova(`patina_cam_${String(i).padStart(2, '0')}`))).toEqual(['patina_cam_a', 'patina_cam', 'patina_cam_b', 'patina_cam']);
    expect(poseNova('anim_passa_04')).toBe('passa_mig'); expect(poseNova('anim_passa_06')).toBe('intercepta');
    expect(poseNova('anim_intercepta_00')).toBe('intercepta_ini'); expect(poseNova('anim_intercepta_03')).toBe('intercepta');
  });
  it('les poses del porter no tenen art de camp', () => { expect(poseNova('porter_ajupit')).toBeNull(); expect(poseNova('k_idle')).toBeNull(); });
});

describe('comboCap', () => {
  it('tria la combinació segons la barba i, si no n\'hi ha una de exacta, la més propera', () => {
    expect(comboCap('curt', 'sense', false)).toBe('curt0'); expect(comboCap('curt', '3dies', false)).toBe('curt3');
    expect(comboCap('mitja', 'curta', false)).toBe('mitjac'); expect(comboCap('despentinat', 'curta', false)).toBe('desp3');
  });
  it('d\'esquena la barba no es veu: sempre la combinació sense barba', () => { expect(comboCap('mitja', 'curta', true)).toBe('mitja0'); expect(comboCap('curt', '3dies', true)).toBe('curt0'); });
  it('el calb (sense tipus de cabell manga) no té combinació', () => { expect(comboCap(undefined, 'sense', false)).toBeNull(); });
  it('els límits de fotograma de les animacions de 8 quadres', () => {
    const f = (pre: string) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => poseNova(`${pre}_0${k}`));
    expect(f('anim_xut_lat')).toEqual(['xut_pala_carrega', 'xut_pala_carrega', 'xut_pala_carrega', 'xut_pala_copeja', 'xut_pala_copeja', 'xut_pala_seguiment', 'xut_pala_seguiment', 'xut_pala_seguiment']);
    expect(f('anim_xut_front')[2]).toBe('xut_front_carrega'); expect(f('anim_xut_front')[3]).toBe('xut_front_copeja'); expect(f('anim_xut_front')[5]).toBe('xut_front_seguiment');
    expect(f('anim_passa')).toEqual(['driblat', 'driblat', 'driblat', 'passa_mig', 'passa_mig', 'intercepta', 'intercepta', 'intercepta']);
    expect(f('anim_intercepta')).toEqual(['intercepta_ini', 'intercepta_ini', 'intercepta', 'intercepta', 'intercepta', 'intercepta', 'intercepta', 'intercepta']);
  });
  it('totes les poses que pot retornar poseNova existeixen com a PNG per a les 8 combinacions', () => {
    const noms = new Set<string>();
    const pre = ['patinac', 'patina_cam', 'anim_corre_cam', 'anim_xut_front', 'anim_xut_lat', 'anim_passa', 'anim_intercepta'];
    for (const p of pre) for (let k = 0; k < 12; k++) noms.add(poseNova(`${p}_${String(k).padStart(2, '0')}`)!);
    for (const n of ['patina_2', 'passada', 'entrada', 'regat', 'idle', 'defensa', 'cau', 'celebra']) noms.add(poseNova(n)!);
    const combos = ['calb0', 'calb3', 'calbc', 'curt0', 'curt3', 'desp3', 'mitja0', 'mitjac'];
    for (const c of combos) for (const n of noms) expect(URLS_CAP[`cap_${c}_${n}`], `${c} ${n}`).toBeTruthy();
  });
});

describe('celebra_puny: les 12 combinacions de cabell i barba', () => {
  it('cada cabell amb cada barba té la seva pose de primer pla', () => {
    for (const cap of ['calb', 'curt', 'despentinat', 'mitja']) for (const barba of ['sense', '3dies', 'curta']) {
      const c = comboPuny(cap, barba); expect(c, `${cap} ${barba}`).toBeTruthy();
      expect(URLS_CAP[`cap_${c}_celebra_puny`], `${cap} ${barba} → ${c}`).toBeTruthy();
    }
    expect(new Set(['calb', 'curt', 'despentinat', 'mitja'].flatMap(h => ['sense', '3dies', 'curta'].map(b => comboPuny(h, b)))).size).toBe(12);
  });
});
