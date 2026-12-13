import { DEFAULT_IMAGE_MODEL } from '../types/studio';

export interface Settings {
  /** Identificador del model d'imatge de Gemini (configurable: canvia sovint). */
  model: string;
  /** Adreça del Worker de Cloudflare que guarda la clau de Gemini. */
  workerUrl: string;
  /** Contrasenya del Worker (no és la clau de Gemini; aquesta no surt mai del Worker). */
  workerToken: string;
  /** Preu estimat per imatge en USD (cal posar-lo a mà amb la tarifa vigent; buit = no es calcula cost). */
  pricePerImage: number | null;
  /** JSON avançat que es fusiona al cos de la petició a Gemini (p. ex. paràmetres nous del model). */
  extraJson: string;
  /** Treu també els forats blancs tancats grans (pot menjar-se equipacions blanques). */
  enclosedHoles: boolean;
  /** Percentatge de la zona fixa que pot canviar abans d'avisar. */
  changedWarnPct: number;
}

const KEY = 'spritesheet-studio:settings';
const LEGACY_MODEL_KEY = 'spritesheet-studio:image-model';

export const DEFAULT_SETTINGS: Settings = {
  model: DEFAULT_IMAGE_MODEL,
  workerUrl: '',
  workerToken: '',
  pricePerImage: null,
  extraJson: '',
  enclosedHoles: false,
  changedWarnPct: 2,
};

export function loadSettings(): Settings {
  let stored: Partial<Settings> = {};
  try {
    stored = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    stored = {};
  }
  const legacy = localStorage.getItem(LEGACY_MODEL_KEY);
  return { ...DEFAULT_SETTINGS, ...(legacy ? { model: legacy } : {}), ...stored };
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Normalitza l'adreça del Worker: sense espais ni barra final. */
export function cleanWorkerUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isWorkerConfigured(s: Settings): boolean {
  return /^https?:\/\//i.test(cleanWorkerUrl(s.workerUrl)) && s.workerToken.trim().length > 0;
}
