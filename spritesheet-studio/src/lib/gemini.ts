import { cleanWorkerUrl, missingWorkerFields, Settings } from './settings';

export class GeminiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export interface GenerateRequest {
  prompt: string;
  /** Imatges d'entrada (data URL): la base que s'edita, o les referències del personatge. */
  images: string[];
  aspectRatio?: '1:1' | '16:9' | '3:4' | '4:3' | '9:16';
}

export interface GenerateResult {
  dataUrl: string;
  text: string;
}

function splitDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!m) throw new GeminiError('Imatge d\'entrada invàlida (no és una data URL).');
  return { mimeType: m[1], data: m[2] };
}

/** Cos de la petició a `models/{model}:generateContent`. Separat de la xarxa perquè es pugui provar. */
export function buildRequestBody(req: GenerateRequest, extraJson: string): Record<string, unknown> {
  const parts: unknown[] = [{ text: req.prompt }];
  for (const img of req.images) {
    const { mimeType, data } = splitDataUrl(img);
    parts.push({ inlineData: { mimeType, data } });
  }
  const body: Record<string, unknown> = { contents: [{ role: 'user', parts }] };
  if (req.aspectRatio) body.generationConfig = { imageConfig: { aspectRatio: req.aspectRatio } };
  const extra = extraJson.trim();
  if (extra) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(extra);
    } catch {
      throw new GeminiError('Els paràmetres extra no són un JSON vàlid.');
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new GeminiError('Els paràmetres extra han de ser un objecte JSON.');
    }
    mergeDeep(body, parsed as Record<string, unknown>);
  }
  return body;
}

function mergeDeep(target: Record<string, unknown>, src: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(src)) {
    const cur = target[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' && !Array.isArray(cur)) {
      mergeDeep(cur as Record<string, unknown>, v as Record<string, unknown>);
    } else {
      target[k] = v;
    }
  }
}

/** Llegeix la resposta de Gemini: la primera imatge i el text que l'acompanya. */
export function parseResponse(json: any): GenerateResult {
  const block = json?.promptFeedback?.blockReason;
  if (block) throw new GeminiError(`Gemini ha bloquejat el prompt (${block}).`);
  const parts: any[] = json?.candidates?.[0]?.content?.parts ?? [];
  let text = '';
  for (const p of parts) {
    const inline = p.inlineData ?? p.inline_data;
    if (inline?.data) {
      const mime = inline.mimeType ?? inline.mime_type ?? 'image/png';
      return { dataUrl: `data:${mime};base64,${inline.data}`, text };
    }
    if (typeof p.text === 'string') text += p.text;
  }
  const reason = json?.candidates?.[0]?.finishReason;
  const detail = [reason && `motiu: ${reason}`, text && `Gemini diu: «${text.trim().slice(0, 200)}»`].filter(Boolean).join(' · ');
  throw new GeminiError(`Gemini no ha retornat cap imatge${detail ? ` (${detail})` : ''}.`);
}

async function workerFetch(settings: Settings, path: string, init: RequestInit, timeoutMs: number): Promise<any> {
  const missing = missingWorkerFields(settings);
  if (missing.length) throw new GeminiError(`Falta ${missing.join(' i ')} (Ajustos).`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${cleanWorkerUrl(settings.workerUrl)}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'X-Studio-Token': settings.workerToken.trim(), ...(init.headers ?? {}) },
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* resposta no JSON */
    }
    if (!res.ok) {
      const msg = typeof json?.error === 'string' ? json.error : json?.error?.message ?? text.slice(0, 200);
      const hint = res.status === 401 ? ' Revisa la contrasenya del Worker.' : res.status === 403 ? ' Revisa ALLOWED_ORIGINS al Worker.' : '';
      throw new GeminiError(`${res.status}: ${msg || 'error desconegut'}.${hint}`, res.status);
    }
    return json;
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    if (e instanceof DOMException && e.name === 'AbortError') throw new GeminiError('La petició ha trigat massa (més de 2 minuts).');
    // Un 403 d'origen no permès no porta capçaleres CORS: el navegador només diu "Failed to fetch".
    throw new GeminiError(
      `No s'ha pogut connectar amb ${cleanWorkerUrl(settings.workerUrl)}${path} (${(e as Error).message}). ` +
        `Revisa que l'adreça sigui correcta, que el Worker estigui desplegat i que ALLOWED_ORIGINS sigui exactament ${location.origin}.`,
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function generateImage(settings: Settings, req: GenerateRequest): Promise<GenerateResult> {
  const model = settings.model.trim();
  if (!model) throw new GeminiError('Cal indicar un model d\'imatge (Ajustos).');
  const body = buildRequestBody(req, settings.extraJson);
  const json = await workerFetch(settings, '/generate', { method: 'POST', body: JSON.stringify({ model, body }) }, 120000);
  return parseResponse(json);
}

export interface ModelInfo {
  name: string;
  displayName?: string;
}

/** Llista els models que veu la clau del Worker: serveix per validar l'identificador. */
export async function listModels(settings: Settings): Promise<ModelInfo[]> {
  const json = await workerFetch(settings, '/models', { method: 'GET' }, 30000);
  return (json?.models ?? []).map((m: any) => ({ name: String(m.name).replace(/^models\//, ''), displayName: m.displayName }));
}
