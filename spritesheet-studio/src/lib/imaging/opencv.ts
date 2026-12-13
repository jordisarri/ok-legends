import { Point, RansacResult, Similarity, IDENTITY, matchDescriptors, ransacSimilarity } from './geometry';
import { Raster } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Cv = any;

/** Embolcall: retornar `cv` directament des d'una promesa faria que s'hi cridés el seu `then`. */
export interface CvHandle {
  cv: Cv;
}

let cvPromise: Promise<CvHandle> | null = null;

/**
 * Segons la versió, el que exporta el paquet és una promesa que es resol a l'objecte OpenCV, o
 * bé l'objecte mateix (que avisa amb onRuntimeInitialized). En tots dos casos el retornem
 * dins d'un embolcall perquè una promesa no el torni a "desembolicar".
 */
function resolveCv(raw: any): Promise<CvHandle> {
  return new Promise<CvHandle>((resolve, reject) => {
    if (typeof raw.then === 'function') {
      raw.then((real: any) => resolve({ cv: real }), reject);
      return;
    }
    const started = Date.now();
    const check = () => {
      if (raw.Mat) return resolve({ cv: raw });
      if (Date.now() - started > 90000) return reject(new Error("OpenCV no s'ha pogut inicialitzar"));
      setTimeout(check, 40);
    };
    raw.onRuntimeInitialized = () => resolve({ cv: raw });
    check();
  });
}

/** Per als tests de Node: injecta el que exporta el paquet (el carregador dinàmic és per al navegador). */
export function provideCv(raw: any): void {
  cvPromise = resolveCv(raw);
}

/**
 * Carrega opencv.js (WASM, uns 10 MB) només quan cal. Es descarrega la primera vegada que
 * es processa un fotograma i el navegador la guarda a la memòria cau.
 * Ús: `const { cv } = await loadCv();`
 */
export function loadCv(): Promise<CvHandle> {
  if (!cvPromise) {
    cvPromise = import('./cv-entry').then(({ getCv }) => resolveCv(getCv().cv));
    cvPromise.catch(() => { cvPromise = null; });
  }
  return cvPromise;
}

function toMat(cv: Cv, r: Raster): any {
  const m = new cv.Mat(r.height, r.width, cv.CV_8UC4);
  m.data.set(r.data);
  return m;
}

function fromMat(m: any): Raster {
  return { data: new Uint8ClampedArray(m.data), width: m.cols, height: m.rows };
}

/** Escala `src` perquè càpiga a width×height, centrada sobre blanc (no deforma). */
export function fitToSize(cv: Cv, src: Raster, width: number, height: number): Raster {
  if (src.width === width && src.height === height) return src;
  const m = toMat(cv, src);
  const k = Math.min(width / src.width, height / src.height);
  const nw = Math.max(1, Math.round(src.width * k)), nh = Math.max(1, Math.round(src.height * k));
  const small = new cv.Mat();
  cv.resize(m, small, new cv.Size(nw, nh), 0, 0, k < 1 ? cv.INTER_AREA : cv.INTER_LINEAR);
  const out = new cv.Mat(height, width, cv.CV_8UC4, new cv.Scalar(255, 255, 255, 255));
  const roi = out.roi(new cv.Rect(Math.floor((width - nw) / 2), Math.floor((height - nh) / 2), nw, nh));
  small.copyTo(roi);
  const result = fromMat(out);
  [m, small, roi, out].forEach((x) => x.delete());
  return result;
}

interface Features {
  points: Point[];
  descriptors: Uint8Array;
  count: number;
}

function detectOrb(cv: Cv, r: Raster, mask: Uint8Array | null, maxFeatures: number): Features {
  const src = toMat(cv, r);
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  let maskMat: any = null;
  if (mask) {
    maskMat = new cv.Mat(r.height, r.width, cv.CV_8UC1);
    maskMat.data.set(mask);
  }
  const orb = new cv.ORB(maxFeatures, 1.2, 8, 15, 0, 2, cv.ORB_HARRIS_SCORE, 31, 8);
  const kps = new cv.KeyPointVector();
  const desc = new cv.Mat();
  orb.detectAndCompute(gray, maskMat ?? new cv.Mat(), kps, desc);
  const points: Point[] = [];
  for (let i = 0; i < kps.size(); i++) {
    const kp = kps.get(i);
    points.push({ x: kp.pt.x, y: kp.pt.y });
  }
  const descriptors = new Uint8Array(desc.data);
  const count = desc.rows;
  [src, gray, desc].forEach((x) => x.delete());
  maskMat?.delete();
  kps.delete();
  orb.delete();
  return { points, descriptors, count };
}

export interface AlignResult {
  aligned: Raster;
  ok: boolean;
  model: Similarity;
  keypointsBase: number;
  keypointsDerived: number;
  matches: number;
  inliers: number;
  reason?: string;
}

/**
 * Alinea `derived` sobre `base` fent servir només els punts de la zona fixa:
 * ORB + coincidències + RANSAC de transformació afí parcial. Si no hi ha prou punts fiables
 * es deixa el fotograma tal com és (identitat) i s'avisa.
 */
export function alignToBase(
  cv: Cv,
  base: Raster,
  derived: Raster,
  baseMask: Uint8Array | null,
  derivedMask: Uint8Array | null,
  minInliers = 10,
  /** Marge d'escala acceptat a la primera passada (per defecte 0,85–1,18: fotogrames d'una mateixa base). */
  scaleRange?: { minScale: number; maxScale: number },
): AlignResult {
  const fb = detectOrb(cv, base, baseMask, 1500);
  const fd = detectOrb(cv, derived, derivedMask, 1500);
  const fail = (reason: string, matches = 0): AlignResult => ({
    aligned: derived, ok: false, model: IDENTITY, keypointsBase: fb.count, keypointsDerived: fd.count, matches, inliers: 0, reason,
  });
  if (fb.count < minInliers || fd.count < minInliers) return fail('Massa pocs punts de referència a la zona fixa');
  const matches = matchDescriptors(fd.descriptors, fd.count, fb.descriptors, fb.count);
  if (matches.length < minInliers) return fail('Massa poques coincidències entre la base i el fotograma', matches.length);
  const src = matches.map((m) => fd.points[m.a]);
  const dst = matches.map((m) => fb.points[m.b]);
  const res: RansacResult | null = ransacSimilarity(src, dst, { threshold: 2.5, ...scaleRange });
  if (!res || res.inlierCount < minInliers) return fail('RANSAC no ha trobat un moviment coherent', matches.length);

  const warp = (r: Raster, m: Similarity): Raster => {
    const srcMat = toMat(cv, r);
    const dstMat = new cv.Mat();
    const M = cv.matFromArray(2, 3, cv.CV_64F, [m.a, -m.b, m.tx, m.b, m.a, m.ty]);
    cv.warpAffine(srcMat, dstMat, M, new cv.Size(r.width, r.height), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255, 255, 255, 255));
    const out = fromMat(dstMat);
    [srcMat, dstMat, M].forEach((x) => x.delete());
    return out;
  };

  // Segona passada, més fina: un cop quasi alineat els punts de dues imatges coincideixen a la mateixa
  // escala de la piràmide i l'error residual (uns 0,5% d'escala) gairebé desapareix. Els dos models es
  // componen i s'aplica una sola deformació a la imatge original, perquè no es desenfoqui dues vegades.
  let model = res.model;
  let inliers = res.inlierCount;
  const pass1 = warp(derived, model);
  const fd2 = detectOrb(cv, pass1, baseMask, 1500);
  if (fd2.count >= minInliers) {
    const m2matches = matchDescriptors(fd2.descriptors, fd2.count, fb.descriptors, fb.count);
    const res2 = m2matches.length >= minInliers
      ? ransacSimilarity(m2matches.map((m) => fd2.points[m.a]), m2matches.map((m) => fb.points[m.b]), { threshold: 1.5, minScale: 0.95, maxScale: 1.05 })
      : null;
    if (res2 && res2.inlierCount >= minInliers) {
      const m1 = model, q = res2.model;
      model = {
        a: q.a * m1.a - q.b * m1.b,
        b: q.a * m1.b + q.b * m1.a,
        tx: q.a * m1.tx - q.b * m1.ty + q.tx,
        ty: q.b * m1.tx + q.a * m1.ty + q.ty,
      };
      inliers = res2.inlierCount;
    }
  }
  const aligned = warp(derived, model);
  return { aligned, ok: true, model, keypointsBase: fb.count, keypointsDerived: fd.count, matches: matches.length, inliers };
}

export interface BackgroundOptions {
  /** Un píxel és "blanc" si tots els canals arriben a aquest valor. */
  whiteThreshold?: number;
  /** Mida (px) de l'obertura morfològica: les estructures blanques més primes no són fons. */
  openingSize?: number;
  /** Àrea mínima (fracció de la imatge) d'un component blanc per comptar com a fons. */
  minAreaRatio?: number;
  /** Treu també els forats blancs tancats grans (pot menjar-se equipacions blanques). */
  enclosedHoles?: boolean;
  /** Àrea mínima (fracció de la imatge) d'un forat tancat per treure'l. Per defecte, la mateixa que minAreaRatio. */
  enclosedMinAreaRatio?: number;
  /** Zona on els forats tancats NO es treuen (la cara: blanc dels ulls i dents). */
  holeProtect?: { x: number; y: number; w: number; h: number } | null;
  /**
   * Ombres de terra: el fons s'estén pels píxels clars i grisos (canal mínim ≥ aquest valor, poc saturats)
   * que hi estan connectats. Les línies negres del contorn aturen l'expansió. Sense valor, no s'aplica.
   */
  shadowMin?: number;
}

/**
 * Fons blanc → transparència.
 * 1) màscara de blancs; 2) obertura morfològica (no deixa que el fons "entri" pels ribets blancs
 * de la roba, els números o les rodes); 3) components grans connectats a la vora; 4) es recupera
 * la vora que ha menjat l'obertura sense sortir de la màscara; 5) els píxels grisos de la vora
 * es converteixen en tinta amb alfa parcial per no deixar-hi un halo blanc.
 */
export function removeWhiteBackground(cv: Cv, src: Raster, opts: BackgroundOptions = {}): Raster {
  const { width: w, height: h } = src;
  const T = opts.whiteThreshold ?? 238;
  const k = opts.openingSize ?? Math.max(3, Math.round(Math.min(w, h) / 100) | 1);
  const minArea = (opts.minAreaRatio ?? 0.002) * w * h;
  const minHole = (opts.enclosedMinAreaRatio ?? opts.minAreaRatio ?? 0.002) * w * h;

  const white = new cv.Mat(h, w, cv.CV_8UC1);
  const wd = white.data as Uint8Array;
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    const transparent = src.data[i + 3] < 16;
    wd[p] = transparent || (src.data[i] >= T && src.data[i + 1] >= T && src.data[i + 2] >= T) ? 255 : 0;
  }
  const kernel = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(k, k));
  const opened = new cv.Mat();
  cv.morphologyEx(white, opened, cv.MORPH_OPEN, kernel);

  const labels = new cv.Mat(), stats = new cv.Mat(), cents = new cv.Mat();
  const n = cv.connectedComponentsWithStats(opened, labels, stats, cents, 4, cv.CV_32S);
  const keep = new Uint8Array(n);
  for (let c = 1; c < n; c++) {
    const left = stats.intAt(c, 0), top = stats.intAt(c, 1), cw = stats.intAt(c, 2), ch = stats.intAt(c, 3), area = stats.intAt(c, 4);
    const touchesBorder = left === 0 || top === 0 || left + cw === w || top + ch === h;
    const pr = opts.holeProtect;
    const cx = cents.doubleAt(c, 0), cy = cents.doubleAt(c, 1);
    const protectedHole = !!pr && cx >= pr.x && cx < pr.x + pr.w && cy >= pr.y && cy < pr.y + pr.h;
    if (touchesBorder ? area >= minArea : opts.enclosedHoles && !protectedHole && area >= minHole) keep[c] = 1;
  }
  const seed = new cv.Mat(h, w, cv.CV_8UC1);
  const sd = seed.data as Uint8Array;
  const lab = labels.data32S as Int32Array;
  for (let p = 0; p < w * h; p++) sd[p] = keep[lab[p]] ? 255 : 0;
  const grown = new cv.Mat();
  cv.dilate(seed, grown, kernel);
  const gd = grown.data as Uint8Array;
  const bg = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) bg[p] = gd[p] && wd[p] ? 1 : 0;
  [white, kernel, opened, labels, stats, cents, seed, grown].forEach((x) => x.delete());

  if (opts.shadowMin !== undefined) {
    const S = opts.shadowMin;
    const pr = opts.holeProtect;
    const light = (p: number) => {
      if (pr) {
        const x = p % w, y = (p - x) / w;
        if (x >= pr.x && x < pr.x + pr.w && y >= pr.y && y < pr.y + pr.h) return false;
      }
      const i = p * 4, r = src.data[i], g = src.data[i + 1], b = src.data[i + 2];
      const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
      return lo >= S && hi - lo <= 40;
    };
    const stack: number[] = [];
    for (let p = 0; p < w * h; p++) if (bg[p]) stack.push(p);
    while (stack.length) {
      const p = stack.pop()!, x = p % w, y = (p - x) / w;
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of nb) if (q >= 0 && !bg[q] && light(q)) { bg[q] = 1; stack.push(q); }
    }
  }
  const out = new Uint8ClampedArray(src.data);
  const isBg = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && bg[y * w + x] === 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x, i = p * 4;
      if (bg[p]) { out[i + 3] = 0; continue; }
      // Vora: el píxel toca el fons. Si és gris (tinta antialiasada sobre blanc), es passa a negre amb alfa.
      let edge = false;
      for (let oy = -1; oy <= 1 && !edge; oy++) for (let ox = -1; ox <= 1; ox++) if (isBg(x + ox, y + oy)) { edge = true; break; }
      if (!edge) continue;
      const r = out[i], g = out[i + 1], b = out[i + 2];
      const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
      if (hi - lo < 28 && lo > 20) {
        out[i] = 0; out[i + 1] = 0; out[i + 2] = 0;
        out[i + 3] = Math.max(0, Math.min(255, Math.round((1 - lo / 255) * 255 * 1.1)));
      }
    }
  }
  return { data: out, width: w, height: h };
}
