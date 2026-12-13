/**
 * Proxy de Gemini per a Spritesheet Studio (Cloudflare Worker).
 *
 * La clau de Gemini viu només aquí, com a secret del Worker: el navegador mai no la veu.
 * Variables que cal definir al Worker (Settings > Variables and Secrets):
 *   GEMINI_API_KEY   (Secret)  clau de l'API de Gemini
 *   STUDIO_TOKEN     (Secret)  contrasenya teva; l'estudi l'envia a la capçalera X-Studio-Token
 *   ALLOWED_ORIGINS  (Text)    origens permesos separats per comes, p. ex. https://jordisarri.github.io
 *
 * Rutes:
 *   POST /generate   cos JSON { model, body }  -> models/{model}:generateContent
 *   GET  /models                               -> llista de models de l'API (per validar identificadors)
 */

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,80}$/;
const MAX_BODY_BYTES = 25 * 1024 * 1024;

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Studio-Token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...(origin ? corsHeaders(origin) : {}) },
  });
}

/** Comparació en temps constant, perquè la contrasenya no es pugui endevinar pel temps de resposta. */
function safeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!allowed.includes(origin)) return json({ error: 'Origen no permès' }, 403, null);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });

    if (!env.GEMINI_API_KEY || !env.STUDIO_TOKEN) {
      return json({ error: 'Falten GEMINI_API_KEY o STUDIO_TOKEN al Worker' }, 500, origin);
    }
    if (!safeEqual(request.headers.get('X-Studio-Token') || '', env.STUDIO_TOKEN)) {
      return json({ error: 'Contrasenya incorrecta' }, 401, origin);
    }

    const url = new URL(request.url);
    const headers = { 'x-goog-api-key': env.GEMINI_API_KEY };

    if (request.method === 'GET' && url.pathname === '/models') {
      const r = await fetch(`${GEMINI}/models?pageSize=200`, { headers });
      return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) } });
    }

    if (request.method === 'POST' && url.pathname === '/generate') {
      const length = Number(request.headers.get('Content-Length') || 0);
      if (length > MAX_BODY_BYTES) return json({ error: 'Petició massa gran' }, 413, origin);
      let payload;
      try {
        payload = await request.json();
      } catch {
        return json({ error: 'JSON invàlid' }, 400, origin);
      }
      const { model, body } = payload || {};
      if (typeof model !== 'string' || !MODEL_RE.test(model) || typeof body !== 'object' || body === null) {
        return json({ error: 'Cal { model, body } amb un identificador de model vàlid' }, 400, origin);
      }
      const r = await fetch(`${GEMINI}/models/${model}:generateContent`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) } });
    }

    return json({ error: 'Ruta desconeguda' }, 404, origin);
  },
};
