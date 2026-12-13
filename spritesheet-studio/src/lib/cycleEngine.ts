import { DEFAULT_POST_OPTIONS, PostOptions, processBase, processDerived } from './imaging/pipeline';
import { fitToSize, loadCv, removeWhiteBackground } from './imaging/opencv';
import { dataUrlToRaster, flattenOnWhite, mirrorRaster, rasterToDataUrl } from './imaging/raster';
import { PartId } from './imaging/types';
import { Settings } from './settings';
import { FrameMetrics, NORMALIZED_SIZE } from '../types/studio';

export function postOptions(settings: Settings): PostOptions {
  return {
    ...DEFAULT_POST_OPTIONS,
    enclosedHoles: settings.enclosedHoles,
    changedWarnRatio: Math.max(0.1, settings.changedWarnPct) / 100,
  };
}

/** Prepara la pose base per editar-la: 512×512, aplanada sobre blanc. */
export async function makeBaseWhite(poseDataUrl: string): Promise<string> {
  const { cv } = await loadCv();
  const raster = flattenOnWhite(await dataUrlToRaster(poseDataUrl));
  return rasterToDataUrl(fitToSize(cv, raster, NORMALIZED_SIZE, NORMALIZED_SIZE));
}

export async function processBaseFrame(baseWhiteDataUrl: string, settings: Settings): Promise<{ processedDataUrl: string; footY: number | null }> {
  const { cv } = await loadCv();
  const base = await dataUrlToRaster(baseWhiteDataUrl);
  const { processed, footY } = processBase(cv, base, postOptions(settings));
  return { processedDataUrl: rasterToDataUrl(processed), footY };
}

export interface ProcessedFrame {
  processedDataUrl: string;
  diffDataUrl?: string;
  metrics: FrameMetrics;
}

/** Alinea, treu el fons i compara un fotograma derivat (de Gemini o pujat) amb la base. */
export async function processDerivedFrame(
  baseWhiteDataUrl: string,
  rawDataUrl: string,
  fixedParts: PartId[],
  settings: Settings,
): Promise<ProcessedFrame> {
  const { cv } = await loadCv();
  const base = await dataUrlToRaster(baseWhiteDataUrl);
  const raw = flattenOnWhite(await dataUrlToRaster(rawDataUrl));
  const res = processDerived(cv, base, raw, fixedParts, postOptions(settings));
  return {
    processedDataUrl: rasterToDataUrl(res.processed),
    diffDataUrl: res.diff ? rasterToDataUrl(res.diff) : undefined,
    metrics: res.metrics,
  };
}

/** Fotograma obtingut emmirallant la base (opcional: avisa que el dorsal queda invertit). */
export async function mirrorFrame(baseWhiteDataUrl: string, settings: Settings): Promise<{ rawDataUrl: string } & ProcessedFrame> {
  const { cv } = await loadCv();
  const base = await dataUrlToRaster(baseWhiteDataUrl);
  const mirrored = mirrorRaster(base);
  const processed = removeWhiteBackground(cv, mirrored, postOptions(settings));
  const baseFoot = processBase(cv, base, postOptions(settings)).footY;
  return {
    rawDataUrl: rasterToDataUrl(mirrored),
    processedDataUrl: rasterToDataUrl(processed),
    metrics: {
      alignOk: false, aligned: false, inliers: 0, matches: 0, scale: 1, rotationDeg: 0, shiftX: 0, shiftY: 0,
      changedRatio: null, footY: baseFoot, baseFootY: baseFoot,
      warnings: ['Mirall horitzontal: el número del dorsal queda invertit i l\'estic canvia de mà. Només és vàlid si el disseny ho tolera.'],
    },
  };
}
