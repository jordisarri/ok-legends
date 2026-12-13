/** Imatge RGBA en memòria: serveix igual al navegador i als tests de Node. */
export interface Raster {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Parts del cos que l'usuari pot fixar o canviar en un fotograma derivat. */
export type PartId = 'head' | 'torso' | 'arms' | 'legs' | 'stick' | 'ball';

export const ALL_PARTS: PartId[] = ['head', 'torso', 'arms', 'legs', 'stick', 'ball'];

export function createRaster(width: number, height: number, fill: [number, number, number, number] = [255, 255, 255, 255]): Raster {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = fill[0];
    data[i + 1] = fill[1];
    data[i + 2] = fill[2];
    data[i + 3] = fill[3];
  }
  return { data, width, height };
}
