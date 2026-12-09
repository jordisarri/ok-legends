// Prova de la càmera manual dels plans de la passada (ui/CamPassada.ts): el centre queda al mig, el gir és horari, el mirall de qui ataca a l'esquerra funciona.
import { describe, expect, it } from 'vitest';
import { CamManual, CX, CY, angEntre, cop, fin } from '../../src/ui/CamPassada';

describe('càmera manual de la passada', () => {
  it('el punt de mira queda al centre del visor, tant si ataca la dreta com l\'esquerra', () => {
    for (const m of [1, -1]) { const q = new CamManual(m).set(120, 90, 1.5, 12).p(120, 90); expect(q.x).toBeCloseTo(CX, 5); expect(q.y).toBeCloseTo(CY, 5); }
  });
  it('l\'ampliació separa els punts i el mirall els gira cap a l\'altra banda', () => {
    const a = new CamManual(1).set(180, 176, 2, 0).p(200, 176), b = new CamManual(-1).set(180, 176, 2, 0).p(200, 176);
    expect(a.x).toBeCloseTo(CX + 40, 5); expect(b.x).toBeCloseTo(CX - 40, 5);
  });
  it('el gir és horari a la pantalla i angEntre en dóna l\'angle', () => {
    const q = new CamManual(1).set(180, 176, 1, 90).p(280, 176);   // 100 px a la dreta del centre, girat 90° horari → 100 px a sota
    expect(q.x).toBeCloseTo(CX, 4); expect(q.y).toBeCloseTo(CY + 100, 4);
    expect(angEntre({ x: 0, y: 0 }, { x: 10, y: -10 })).toBeCloseTo(-45, 5);
  });
  it('fin i cop van de 0 a 1 i es queden a 1', () => {
    expect(fin(0.5, 0.25, 0.75)).toBeCloseTo(0.5, 5); expect(fin(2, 0, 1)).toBe(1); expect(cop(0)).toBe(0); expect(cop(1)).toBe(1); expect(cop(3)).toBe(1);
  });
});
