import { Raster } from './types';

/** Funcions del navegador (canvas) per passar de data URL a Raster i viceversa. */

export function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No s'ha pogut llegir la imatge"));
    img.src = dataUrl;
  });
}

export async function dataUrlToRaster(dataUrl: string): Promise<Raster> {
  const img = await loadImageElement(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D no disponible');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return { data: d.data, width: d.width, height: d.height };
}

export function rasterToDataUrl(r: Raster): string {
  const canvas = document.createElement('canvas');
  canvas.width = r.width;
  canvas.height = r.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');
  const copy = new Uint8ClampedArray(r.data);
  ctx.putImageData(new ImageData(copy, r.width, r.height), 0, 0);
  return canvas.toDataURL('image/png');
}

/** Aplana la transparència sobre blanc (Gemini edita "sobre fons blanc"). */
export function flattenOnWhite(r: Raster): Raster {
  const out = new Uint8ClampedArray(r.data.length);
  for (let i = 0; i < r.data.length; i += 4) {
    const a = r.data[i + 3] / 255;
    out[i] = r.data[i] * a + 255 * (1 - a);
    out[i + 1] = r.data[i + 1] * a + 255 * (1 - a);
    out[i + 2] = r.data[i + 2] * a + 255 * (1 - a);
    out[i + 3] = 255;
  }
  return { data: out, width: r.width, height: r.height };
}

/** Mirall horitzontal. Inverteix els números del dorsal i l'estic canvia de mà: per això és opcional. */
export function mirrorRaster(r: Raster): Raster {
  const out = new Uint8ClampedArray(r.data.length);
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const s = (y * r.width + x) * 4;
      const d = (y * r.width + (r.width - 1 - x)) * 4;
      out[d] = r.data[s]; out[d + 1] = r.data[s + 1]; out[d + 2] = r.data[s + 2]; out[d + 3] = r.data[s + 3];
    }
  }
  return { data: out, width: r.width, height: r.height };
}
