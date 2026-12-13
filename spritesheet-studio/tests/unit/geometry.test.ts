import { describe, expect, it } from 'vitest';
import {
  applySimilarity, fitSimilarity, fixedZoneRects, inkBounds, matchDescriptors, mulberry32, ransacSimilarity, rectsToMask,
  similarityRotationDeg, similarityScale,
} from '../../src/lib/imaging/geometry';

const pts = (rand: () => number, n: number) => Array.from({ length: n }, () => ({ x: rand() * 500, y: rand() * 500 }));

describe('fitSimilarity', () => {
  it('recupera escala, rotació i translació exactes', () => {
    const rand = mulberry32(3);
    const src = pts(rand, 20);
    const truth = { a: 1.02 * Math.cos(0.05), b: 1.02 * Math.sin(0.05), tx: 7, ty: -5 };
    const dst = src.map((p) => applySimilarity(truth, p));
    const m = fitSimilarity(src, dst)!;
    expect(m.a).toBeCloseTo(truth.a, 6);
    expect(m.b).toBeCloseTo(truth.b, 6);
    expect(m.tx).toBeCloseTo(truth.tx, 4);
    expect(m.ty).toBeCloseTo(truth.ty, 4);
    expect(similarityScale(m)).toBeCloseTo(1.02, 6);
    expect(similarityRotationDeg(m)).toBeCloseTo((0.05 * 180) / Math.PI, 4);
  });
  it('torna null amb menys de dos punts', () => {
    expect(fitSimilarity([{ x: 1, y: 1 }], [{ x: 2, y: 2 }])).toBeNull();
  });
});

describe('ransacSimilarity', () => {
  it('troba el moviment dominant malgrat el 50% de valors atípics', () => {
    const rand = mulberry32(11);
    const src = pts(rand, 120);
    const truth = { a: 1, b: 0, tx: 9, ty: -6 };
    const dst = src.map((p, i) => (i % 2 === 0 ? applySimilarity(truth, p) : { x: rand() * 500, y: rand() * 500 }));
    const res = ransacSimilarity(src, dst)!;
    expect(res.model.tx).toBeCloseTo(9, 1);
    expect(res.model.ty).toBeCloseTo(-6, 1);
    expect(res.inlierCount).toBeGreaterThanOrEqual(60);
  });
  it('és determinista', () => {
    const rand = mulberry32(5);
    const src = pts(rand, 60);
    const dst = src.map((p, i) => (i % 3 ? { x: p.x + 4, y: p.y + 1 } : { x: rand() * 500, y: rand() * 500 }));
    expect(ransacSimilarity(src, dst)!.model).toEqual(ransacSimilarity(src, dst)!.model);
  });
  it('rebutja models amb una escala impossible', () => {
    const rand = mulberry32(2);
    const src = pts(rand, 40);
    const dst = src.map((p) => ({ x: p.x * 2, y: p.y * 2 }));
    expect(ransacSimilarity(src, dst)).toBeNull();
  });
});

describe('matchDescriptors', () => {
  it('aparella descriptors idèntics i descarta els ambigus', () => {
    const rand = mulberry32(9);
    const n = 30;
    const da = new Uint8Array(n * 32).map(() => Math.floor(rand() * 256));
    const db = new Uint8Array(n * 32);
    // b és a en ordre invers amb 2 bits d'error per descriptor
    for (let i = 0; i < n; i++) {
      db.set(da.subarray(i * 32, i * 32 + 32), (n - 1 - i) * 32);
      db[(n - 1 - i) * 32] ^= 3;
    }
    const m = matchDescriptors(da, n, db, n);
    expect(m.length).toBe(n);
    for (const x of m) expect(x.b).toBe(n - 1 - x.a);
  });
});

describe('zones', () => {
  it('no té franja per a estic i pilota, i les franges fixes no toquen les cames', () => {
    const b = { x: 100, y: 50, w: 200, h: 400 };
    expect(fixedZoneRects(b, ['stick', 'ball'])).toEqual([]);
    const upper = fixedZoneRects(b, ['head', 'torso', 'arms']);
    const maxY = Math.max(...upper.map((r) => r.y + r.h));
    expect(maxY).toBeLessThanOrEqual(b.y + 0.5 * b.h + 1e-9);
  });
  it('rectsToMask i inkBounds', () => {
    const mask = rectsToMask(10, 10, [{ x: 2, y: 3, w: 4, h: 2 }]);
    expect(mask.reduce((a, v) => a + (v ? 1 : 0), 0)).toBe(8);
    const data = new Uint8ClampedArray(10 * 10 * 4).fill(255);
    data[(4 * 10 + 5) * 4] = 0;
    expect(inkBounds(data, 10, 10)).toEqual({ x: 5, y: 4, w: 1, h: 1 });
  });
});
