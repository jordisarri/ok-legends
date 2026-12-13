import { alignToBase, BackgroundOptions, Cv, fitToSize, removeWhiteBackground } from './opencv';
import { diffOnZone } from './diff';
import { fixedZoneRects, inkBounds, rectsToMask, similarityRotationDeg, similarityScale } from './geometry';
import { PartId, Raster } from './types';

export interface PostOptions extends BackgroundOptions {
  /** Si la zona fixa canvia més d'aquesta fracció de la seva tinta, s'avisa. */
  changedWarnRatio: number;
  /** Diferència de la línia de peus (px) a partir de la qual s'avisa. */
  footTolerancePx: number;
  /** Mínim de punts coincidents perquè l'alineació es consideri fiable. */
  minInliers: number;
}

export const DEFAULT_POST_OPTIONS: PostOptions = {
  changedWarnRatio: 0.02,
  footTolerancePx: 10,
  minInliers: 10,
  enclosedHoles: false,
};

export interface FrameMetricsOut {
  alignOk: boolean;
  aligned: boolean;
  inliers: number;
  matches: number;
  scale: number;
  rotationDeg: number;
  shiftX: number;
  shiftY: number;
  changedRatio: number | null;
  footY: number | null;
  baseFootY: number | null;
  warnings: string[];
}

export function lowestOpaqueRow(r: Raster, alphaThreshold = 128): number | null {
  for (let y = r.height - 1; y >= 0; y--) {
    for (let x = 0; x < r.width; x++) if (r.data[(y * r.width + x) * 4 + 3] >= alphaThreshold) return y;
  }
  return null;
}

/** El fotograma base: només es treu el fons (no hi ha res amb què alinear-lo). */
export function processBase(cv: Cv, baseWhite: Raster, opts: PostOptions = DEFAULT_POST_OPTIONS): { processed: Raster; footY: number | null } {
  const processed = removeWhiteBackground(cv, baseWhite, opts);
  return { processed, footY: lowestOpaqueRow(processed) };
}

export interface DerivedResult {
  processed: Raster;
  diff: Raster | null;
  metrics: FrameMetricsOut;
}

/**
 * Postprocés d'un fotograma derivat: mida → alineació sobre la zona fixa → mapa de diferències →
 * fons transparent. `baseWhite` i `derivedRaw` han d'estar aplanats sobre blanc.
 */
export function processDerived(
  cv: Cv,
  baseWhite: Raster,
  derivedRaw: Raster,
  fixedParts: PartId[],
  opts: PostOptions = DEFAULT_POST_OPTIONS,
): DerivedResult {
  const { width: w, height: h } = baseWhite;
  const warnings: string[] = [];
  const fitted = fitToSize(cv, derivedRaw, w, h);

  const bounds = inkBounds(baseWhite.data, w, h);
  const rects = bounds ? fixedZoneRects(bounds, fixedParts) : [];
  const zone = rects.length ? rectsToMask(w, h, rects) : null;

  let aligned = fitted;
  let alignOk = false, tried = false, inliers = 0, matches = 0, scale = 1, rotationDeg = 0, shiftX = 0, shiftY = 0;
  if (zone && bounds) {
    tried = true;
    const margin = Math.round(Math.min(w, h) * 0.04);
    const derivedMask = rectsToMask(w, h, fixedZoneRects(bounds, fixedParts, margin));
    const res = alignToBase(cv, baseWhite, fitted, zone, derivedMask, opts.minInliers);
    inliers = res.inliers;
    matches = res.matches;
    if (res.ok) {
      alignOk = true;
      aligned = res.aligned;
      scale = similarityScale(res.model);
      rotationDeg = similarityRotationDeg(res.model);
      shiftX = res.model.tx;
      shiftY = res.model.ty;
      if (Math.abs(scale - 1) > 0.04) warnings.push(`El fotograma ha canviat d'escala un ${((scale - 1) * 100).toFixed(1)}%: s'ha corregit, però convé revisar-lo.`);
      if (Math.abs(rotationDeg) > 3) warnings.push(`El fotograma estava girat ${rotationDeg.toFixed(1)}°: s'ha corregit.`);
    } else {
      warnings.push(`No s'ha pogut alinear (${res.reason}). El fotograma es deixa tal com ve; pot tremolar respecte de la base.`);
    }
  } else if (fixedParts.length === 0) {
    // Cos sencer canviat: no hi ha res quiet on alinear-se.
  } else {
    warnings.push('La zona fixa triada (només estic) no té una franja pròpia: no s\'ha pogut alinear.');
  }

  let changedRatio: number | null = null;
  let heat: Raster | null = null;
  if (zone) {
    const d = diffOnZone(baseWhite, aligned, zone);
    changedRatio = d.changedRatio;
    heat = d.heat;
    if (d.changedRatio > opts.changedWarnRatio) {
      warnings.push(`Alguna cosa que havia de quedar quieta s'ha mogut: ${(d.changedRatio * 100).toFixed(1)}% de la tinta de la zona fixa ha canviat (límit ${(opts.changedWarnRatio * 100).toFixed(1)}%). Mira el mapa de diferències.`);
    }
  }

  const processed = removeWhiteBackground(cv, aligned, opts);
  const footY = lowestOpaqueRow(processed);
  const baseFootY = lowestOpaqueRow(removeWhiteBackground(cv, baseWhite, opts));
  if (footY !== null && baseFootY !== null && Math.abs(footY - baseFootY) > opts.footTolerancePx) {
    warnings.push(`Els peus han quedat a ${footY} px i a la base són a ${baseFootY} px: el pivot no coincidirà.`);
  }

  return {
    processed,
    diff: heat,
    metrics: { alignOk, aligned: tried, inliers, matches, scale, rotationDeg, shiftX, shiftY, changedRatio, footY, baseFootY, warnings },
  };
}
