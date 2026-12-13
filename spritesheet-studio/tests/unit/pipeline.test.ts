import { beforeAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { alignToBase, Cv, loadCv, provideCv, removeWhiteBackground } from '../../src/lib/imaging/opencv';
import { applySimilarity, fixedZoneRects, inkBounds, rectsToMask } from '../../src/lib/imaging/geometry';
import { diffOnZone } from '../../src/lib/imaging/diff';
import { processBase, processDerived } from '../../src/lib/imaging/pipeline';
import { alphaAt, drawCharacter } from './helpers';

const BASE_VARIANT = { legSpread: 0, stripeShift: 0 };
let cv: Cv;
beforeAll(async () => {
  // Al navegador es carrega amb import() dinàmic; a Node es llegeix amb require, que no confon el seu `then` amb una promesa.
  provideCv(createRequire(import.meta.url)('@techstark/opencv-js'));
  cv = (await loadCv()).cv;
});

describe('removeWhiteBackground', () => {
  it('buida el fons però conserva els ribets blancs, el número i les rodes', () => {
    const out = removeWhiteBackground(cv, drawCharacter(BASE_VARIANT));
    expect(alphaAt(out, 5, 5)).toBe(0);
    expect(alphaAt(out, 480, 300)).toBe(0);
    expect(alphaAt(out, 215, 157)).toBe(255); // ribet blanc de la samarreta, comunicat amb l'exterior per una escletxa de 2 px
    expect(alphaAt(out, 254, 210)).toBe(255); // número
    expect(alphaAt(out, 230, 420)).toBe(255); // interior de la roda
    expect(alphaAt(out, 256, 110)).toBe(255); // cara
  });
  it('sense obertura el fons s\'escola pel ribet (el test demostra per què cal l\'obertura)', () => {
    const out = removeWhiteBackground(cv, drawCharacter(BASE_VARIANT), { openingSize: 1 });
    expect(alphaAt(out, 215, 157)).toBe(0);
  });
  it('no treu els forats tancats per defecte, i sí si es demana', () => {
    const img = drawCharacter(BASE_VARIANT);
    // Forat blanc gran i tancat dins del tors.
    for (let y = 200; y < 260; y++) for (let x = 266; x < 306; x++) { const i = (y * 512 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; }
    expect(alphaAt(removeWhiteBackground(cv, img), 285, 230)).toBe(255);
    expect(alphaAt(removeWhiteBackground(cv, img, { enclosedHoles: true }), 285, 230)).toBe(0);
  });
});

describe('alineació', () => {
  const base = drawCharacter(BASE_VARIANT);
  const T = { scale: 1.03, dx: 7, dy: -5 };

  it('recupera el desplaçament i l\'escala del cos quiet (cames canviades)', () => {
    const derived = drawCharacter({ legSpread: 14, stripeShift: 0 }, T);
    const b = inkBounds(base.data, 512, 512)!;
    const zone = rectsToMask(512, 512, fixedZoneRects(b, ['head', 'torso', 'arms']));
    const zoneD = rectsToMask(512, 512, fixedZoneRects(b, ['head', 'torso', 'arms'], 20));
    const res = alignToBase(cv, base, derived, zone, zoneD);
    expect(res.ok).toBe(true);
    expect(res.inliers).toBeGreaterThanOrEqual(10);
    // Error real sobre punts coneguts de la zona fixa: derivat p' = c + 1,03·(p − c) + (7, −5), c = (256, 256).
    for (const p of [{ x: 256, y: 110 }, { x: 205, y: 160 }, { x: 305, y: 250 }]) {
      const pd = { x: 256 + 1.03 * (p.x - 256) + 7, y: 256 + 1.03 * (p.y - 256) - 5 };
      const q = applySimilarity(res.model, pd);
      expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeLessThan(0.75);
    }
    const d = diffOnZone(base, res.aligned, zone);
    expect(d.changedRatio).toBeLessThan(0.02);
  });

  it('sense alinear, la mateixa zona surt clarament mogut', () => {
    const derived = drawCharacter({ legSpread: 14, stripeShift: 0 }, T);
    const b = inkBounds(base.data, 512, 512)!;
    const zone = rectsToMask(512, 512, fixedZoneRects(b, ['head', 'torso', 'arms']));
    expect(diffOnZone(base, derived, zone).changedRatio).toBeGreaterThan(0.1);
  });
});

describe('processDerived (pipeline complet)', () => {
  const baseWhite = drawCharacter(BASE_VARIANT);

  it('patinar: cos quiet, cames canviades → alineat, sense avisos, fons transparent', () => {
    const derived = drawCharacter({ legSpread: 14, stripeShift: 0 }, { scale: 1.02, dx: 6, dy: -4 });
    const r = processDerived(cv, baseWhite, derived, ['head', 'torso', 'arms', 'stick', 'ball']);
    expect(r.metrics.alignOk).toBe(true);
    expect(r.metrics.changedRatio!).toBeLessThan(0.02);
    expect(r.metrics.warnings).toEqual([]);
    expect(alphaAt(r.processed, 5, 5)).toBe(0);
    expect(alphaAt(r.processed, 254, 210)).toBe(255);
    expect(r.diff).not.toBeNull();
  });

  it('avisa quan una cosa que havia de quedar quieta s\'ha mogut', () => {
    const derived = drawCharacter({ legSpread: 14, stripeShift: 12 }, { scale: 1, dx: 4, dy: 3 });
    const r = processDerived(cv, baseWhite, derived, ['head', 'torso', 'arms']);
    expect(r.metrics.changedRatio!).toBeGreaterThan(0.02);
    expect(r.metrics.warnings.some((w) => w.includes('havia de quedar quieta'))).toBe(true);
  });

  it('cos sencer canviat: no alinea ni calcula diferències', () => {
    const derived = drawCharacter({ legSpread: 20, stripeShift: 20 }, { scale: 1, dx: 15, dy: 10 });
    const r = processDerived(cv, baseWhite, derived, []);
    expect(r.metrics.aligned).toBe(false);
    expect(r.metrics.changedRatio).toBeNull();
    expect(r.diff).toBeNull();
  });

  it('redimensiona un derivat de 1024 px i el deixa a la mida de la base', () => {
    const derived = drawCharacter({ legSpread: 14, stripeShift: 0 }, { scale: 2, dx: 512, dy: 512 }, 1024);
    const r = processDerived(cv, baseWhite, derived, ['head', 'torso', 'arms']);
    expect(r.processed.width).toBe(512);
    expect(r.processed.height).toBe(512);
    expect(r.metrics.alignOk).toBe(true);
  });

  it('processBase només treu el fons', () => {
    const r = processBase(cv, baseWhite);
    expect(alphaAt(r.processed, 5, 5)).toBe(0);
    expect(r.footY).toBeGreaterThan(425);
  });
});
