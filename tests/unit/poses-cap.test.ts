// Poses manga completes: traducció de les poses del joc a les dibuixades i tria de la combinació de cabell i barba.
import { describe, it, expect } from 'vitest';
import { poseNova, comboCap } from '../../src/ui/PosesCap';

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
});
