import { NORMALIZED_SIZE } from '../types/studio';

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok;
}

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const ext = blob.type.includes('png') ? 'png' : 'jpg';
  const safeName = filename.endsWith(`.${ext}`) ? filename : `${filename}.${ext}`;
  return new File([blob], safeName, { type: blob.type || 'image/png' });
}

export async function shareImages(
  items: { dataUrl: string; filename: string }[],
  title: string,
  text?: string
): Promise<'shared' | 'unsupported' | 'cancelled'> {
  if (!navigator.share || !navigator.canShare) return 'unsupported';
  try {
    const files = await Promise.all(items.map((it) => dataUrlToFile(it.dataUrl, it.filename)));
    if (!navigator.canShare({ files })) return 'unsupported';
    await navigator.share({ title, text, files });
    return 'shared';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
    return 'unsupported';
  }
}

export function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No s'ha pogut carregar la imatge"));
    img.src = dataUrl;
  });
}

export async function detectImageTransparency(dataUrl: string): Promise<boolean> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  const w = Math.min(img.width, 256);
  const h = Math.min(img.height, 256);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 245) transparentCount++;
  }
  return transparentCount > w * h * 0.03;
}

export async function renderFramed512(
  dataUrl: string,
  options: { scale: number; offsetX: number; offsetY: number }
): Promise<string> {
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = NORMALIZED_SIZE;
  canvas.height = NORMALIZED_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  ctx.clearRect(0, 0, NORMALIZED_SIZE, NORMALIZED_SIZE);

  const fitRatio = Math.min(NORMALIZED_SIZE / img.width, NORMALIZED_SIZE / img.height);
  const drawW = img.width * fitRatio * options.scale;
  const drawH = img.height * fitRatio * options.scale;
  const dx = (NORMALIZED_SIZE - drawW) / 2 + options.offsetX;
  const dy = (NORMALIZED_SIZE - drawH) / 2 + options.offsetY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas.toDataURL('image/png');
}
