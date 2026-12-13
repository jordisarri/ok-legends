/**
 * Mode per lots de l'estudi: genera fulls de model, poses base i fotogrames derivats d'un equip
 * sencer a partir d'un fitxer de pla (plans/*.json), reaprofitant els prompts, la crida a Gemini
 * i el postprocés (alineació ORB+RANSAC, fons transparent, diferències) de l'app web.
 *
 *   npx vite-node tools/batch.ts <ordre> [args] [--plan plans/alpicat.json] [--force] [--dry]
 *
 * Ordres:
 *   sheet   <ids|all>                   full de model (16:9) de cada personatge
 *   pose    <id|all> <accions|all>      pose base A (1:1) de cada acció
 *   frames  <id|all> <accions|all> [--only B]  fotogrames derivats, sempre editant la base A
 *   renorm  <id|all> <accions|all>      torna a postprocessar les poses base (sense crides)
 *   contact <ids|all>                   full de contactes amb tots els fotogrames
 *   export  <ids|all> [--scale 0.5]     atles de Phaser (PNG + JSON hash amb pivots), animacions i GIFs
 *   usage                               crides i límit
 *
 * La contrasenya del Worker es llegeix de STUDIO_TOKEN o del fitxer de STUDIO_TOKEN_FILE; l'adreça,
 * de STUDIO_WORKER (per defecte el Worker de l'estudi). La clau de Gemini no passa mai per aquí.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { stickTip } from './stick';
import { buildRequestBody, parseResponse } from '../src/lib/gemini';
import { buildEditPrompt, PartId } from '../src/lib/cycles';
import { Cv, loadCv, provideCv } from '../src/lib/imaging/opencv';
import { DEFAULT_POST_OPTIONS, PostOptions, processBase, processDerived } from '../src/lib/imaging/pipeline';
import { alignToBase } from '../src/lib/imaging/opencv';
import { fixedZoneRects, inkBounds, rectsToMask, similarityScale } from '../src/lib/imaging/geometry';
import { Raster } from '../src/lib/imaging/types';

// ---------- Pla ----------

interface DerivedSpec {
  letter: 'B' | 'C' | 'D';
  fixed: PartId[];
  change: PartId[];
  state: string;
}
interface ActionSpec {
  id: string;
  label: string;
  fps: number;
  loop: boolean;
  pose: string;
  /** Expressió de la cara en aquesta acció (es manté als derivats perquè el cap queda fix). */
  expression?: string;
  /** Primer pla de mig cos cap amunt, de cara (celebracions): no s'iguala l'escala amb la resta. */
  closeup?: boolean;
  /** Enquadrament propi (substitueix el del primer pla de celebració). */
  framing?: string;
  /** Vista pròpia (substitueix la de tres quarts cap a la dreta): de cara, d'esquena... */
  view?: string;
  /** Zona on es conserven els forats blancs tancats (ulls, dents), en fraccions del requadre de tinta [x0, y0, x1, y1]; per defecte la part de dalt. */
  protect?: [number, number, number, number];
  /** Ordre de reproducció dels fotogrames (per defecte A, B, C). */
  sequence?: string[];
  frames?: DerivedSpec[];
}
interface CharacterSpec {
  id: string;
  name: string;
  role: 'field' | 'goalie';
  number: string;
  heightPct: number;
  refs: string[];
  refNote: string;
  look: string;
  /** To de pell propi (si no, el comú del pla). */
  skin?: string;
  /** Edat i tipus (si no, un noi de 15-16 anys). */
  age?: string;
  /** Equipament propi (si no, el del pla segons el rol). */
  kit?: string;
  /** Nota que s'afegeix a l'estat de cada fotograma derivat (p. ex. el passamuntanyes dels emmascarats: l'expressió només amb els ulls). */
  frameNote?: string;
  /** Treu també els forats blancs tancats (entre cames i braços). No per a equipacions amb blancs grans (casc blanc). */
  enclosedHoles?: boolean;
}
interface Plan {
  team: string;
  /** Nom de l'equip als prompts (si no, Alpicat). */
  teamName?: string;
  model: string;
  maxCalls: number;
  outDir: string;
  rawDir: string;
  canvas: number;
  footBaseline: number;
  /** Alçada en píxels d'un personatge de heightPct 100 a la pose de referència (per defecte 0.9 × footBaseline). */
  refHeight?: number;
  style: string;
  kit: string;
  goalieKit: string;
  skin: string;
  characters: CharacterSpec[];
  actions: { field: ActionSpec[]; goalie: ActionSpec[] };
}

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--plan', '--only', '--scale'].includes(args[i - 1])));

const studioRoot = resolve(dirname(new URL(import.meta.url).pathname), '..');
const planPath = resolve(studioRoot, opt('plan') ?? 'plans/alpicat.json');
const plan: Plan = JSON.parse(readFileSync(planPath, 'utf8'));
const OUT = resolve(studioRoot, plan.outDir);
const RAW = resolve(studioRoot, plan.rawDir);

const WORKER = (process.env.STUDIO_WORKER ?? 'https://studio-gemini.jordisarri.workers.dev').replace(/\/+$/, '');
const ORIGIN = process.env.STUDIO_ORIGIN ?? 'https://jordisarri.github.io';

function token(): string {
  const t = process.env.STUDIO_TOKEN ?? (process.env.STUDIO_TOKEN_FILE ? readFileSync(process.env.STUDIO_TOKEN_FILE, 'utf8') : '');
  if (!t.trim()) throw new Error('Falta STUDIO_TOKEN o STUDIO_TOKEN_FILE (contrasenya del Worker).');
  return t.trim();
}

function ensureDir(p: string): string {
  mkdirSync(p, { recursive: true });
  return p;
}

// ---------- Ús i límit ----------

interface UsageEntry {
  ts: string;
  character: string;
  kind: 'sheet' | 'pose' | 'frame';
  target: string;
  model: string;
  ok: boolean;
  ms: number;
  error?: string;
}
const usagePath = () => join(ensureDir(OUT), 'usage.json');
function readUsage(): UsageEntry[] {
  return existsSync(usagePath()) ? JSON.parse(readFileSync(usagePath(), 'utf8')) : [];
}
function addUsage(e: UsageEntry) {
  const all = readUsage();
  all.push(e);
  writeFileSync(usagePath(), JSON.stringify(all, null, 1));
}

// ---------- Metadades per personatge ----------

interface VersionMeta {
  v: number;
  ts: string;
  model: string;
  prompt: string;
  raw: string;
  metrics?: unknown;
  warnings?: string[];
}
type Meta = Record<string, { versions: VersionMeta[]; fps?: number; loop?: boolean; label?: string }>;
const metaPath = (id: string) => join(ensureDir(join(OUT, id)), 'meta.json');
const readMeta = (id: string): Meta => (existsSync(metaPath(id)) ? JSON.parse(readFileSync(metaPath(id), 'utf8')) : {});
const writeMeta = (id: string, m: Meta) => writeFileSync(metaPath(id), JSON.stringify(m, null, 1));

// ---------- Imatges ----------

async function fileToDataUrl(path: string): Promise<string> {
  const buf = readFileSync(path);
  const mime = /\.jpe?g$/i.test(path) ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}
async function rasterToPngBuffer(r: Raster): Promise<Buffer> {
  return sharp(Buffer.from(r.data.buffer, r.data.byteOffset, r.data.byteLength), { raw: { width: r.width, height: r.height, channels: 4 } })
    .png()
    .toBuffer();
}
async function bufferToRaster(buf: Buffer, flattenWhite: boolean): Promise<Raster> {
  let img = sharp(buf);
  if (flattenWhite) img = img.flatten({ background: '#ffffff' });
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength), width: info.width, height: info.height };
}
const readRaster = (path: string, flattenWhite = true) => bufferToRaster(readFileSync(path), flattenWhite);
async function writeRaster(r: Raster, path: string) {
  ensureDir(dirname(path));
  writeFileSync(path, await rasterToPngBuffer(r));
}

/**
 * Pose base → llenç quadrat fix: escala fixa (la mida relativa del personatge la decideix el prompt),
 * peus a la línia `footBaseline`, centrat horitzontalment pel requadre de tinta.
 * Si no hi cap, s'encongeix i es retorna un avís.
 */
async function normalizeBase(raw: Buffer, scaleFix = 1): Promise<{ white: Raster; warnings: string[] }> {
  const N = plan.canvas;
  const fitted = await bufferToRaster(
    await sharp(raw).flatten({ background: '#ffffff' }).resize(N, N, { fit: 'contain', background: '#ffffff' }).png().toBuffer(),
    true,
  );
  const warnings: string[] = [];
  const { data, width: w, height: h } = fitted;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (Math.min(data[i], data[i + 1], data[i + 2]) < 238) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < 0) throw new Error('La pose generada és en blanc.');
  let cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  let crop: Raster = { data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch };
  for (let y = 0; y < ch; y++) crop.data.set(data.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + cw) * 4), y * cw * 4);
  if (Math.abs(scaleFix - 1) > 0.001) {
    const nb = await sharp(await rasterToPngBuffer(crop)).resize(Math.max(1, Math.round(cw * scaleFix)), Math.max(1, Math.round(ch * scaleFix)), { kernel: 'lanczos3' }).png().toBuffer();
    crop = await bufferToRaster(nb, true);
    cw = crop.width;
    ch = crop.height;
  }
  const maxH = plan.footBaseline - 6, maxW = N - 12;
  if (ch > maxH || cw > maxW) {
    const k = Math.min(maxH / ch, maxW / cw);
    warnings.push(`La pose no hi cabia: s'ha reduït un ${((1 - k) * 100).toFixed(0)}%.`);
    const nb = await sharp(await rasterToPngBuffer(crop)).resize(Math.max(1, Math.round(cw * k)), Math.max(1, Math.round(ch * k))).png().toBuffer();
    crop = await bufferToRaster(nb, true);
    cw = crop.width;
    ch = crop.height;
  }
  const out: Raster = { data: new Uint8ClampedArray(N * N * 4).fill(255), width: N, height: N };
  const ox = Math.round(N / 2 - cw / 2), oy = plan.footBaseline - ch + 1;
  for (let y = 0; y < ch; y++) out.data.set(crop.data.subarray(y * cw * 4, (y + 1) * cw * 4), ((y + oy) * N + ox) * 4);
  return { white: out, warnings };
}

/** Primer pla: tota la imatge al llenç quadrat, sense moure-la (el cos queda tallat a la vora de baix). */
async function fitCanvas(raw: Buffer): Promise<Raster> {
  const N = plan.canvas;
  return bufferToRaster(await sharp(raw).flatten({ background: '#ffffff' }).resize(N, N, { fit: 'contain', background: '#ffffff' }).png().toBuffer(), true);
}

// ---------- Gemini (a través del Worker) ----------

async function callGemini(
  ctx: { character: string; kind: UsageEntry['kind']; target: string },
  prompt: string,
  images: string[],
  aspectRatio: '1:1' | '16:9' | '9:16',
): Promise<Buffer> {
  if (flag('dry')) {
    console.log(`\n--- [dry] ${ctx.character} ${ctx.target} (${aspectRatio}, ${images.length} imatges)\n${prompt}`);
    throw new Error('dry');
  }
  const body = buildRequestBody({ prompt, images, aspectRatio }, '');
  for (let attempt = 1; attempt <= 3; attempt++) {
    const used = readUsage().length;
    if (used >= plan.maxCalls) throw new Error(`Límit de ${plan.maxCalls} crides assolit. Augmenta maxCalls al pla si ho vols.`);
    const t0 = Date.now();
    try {
      const res = await fetch(`${WORKER}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-Token': token(), Origin: ORIGIN },
        body: JSON.stringify({ model: plan.model, body }),
        signal: AbortSignal.timeout(180000),
      });
      const text = await res.text();
      if (!res.ok) throw Object.assign(new Error(`${res.status}: ${text.slice(0, 300)}`), { status: res.status });
      const parsed = parseResponse(JSON.parse(text));
      addUsage({ ts: new Date().toISOString(), ...ctx, model: plan.model, ok: true, ms: Date.now() - t0 });
      return Buffer.from(parsed.dataUrl.split(',')[1], 'base64');
    } catch (e) {
      const err = e as Error & { status?: number };
      addUsage({ ts: new Date().toISOString(), ...ctx, model: plan.model, ok: false, ms: Date.now() - t0, error: err.message.slice(0, 300) });
      const retriable = !err.status || err.status === 429 || err.status >= 500;
      console.warn(`  ! intent ${attempt}: ${err.message.slice(0, 200)}`);
      if (!retriable || attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
  throw new Error('inabastable');
}

// ---------- Prompts ----------

function kitFor(c: CharacterSpec) {
  return c.kit ?? (c.role === 'goalie' ? plan.goalieKit : plan.kit);
}

function identityBlock(c: CharacterSpec): string {
  return [
    `CHARACTER (must stay 100% consistent): ${c.name}, ${c.age ?? '15-16 year old'} roller hockey ${c.role === 'goalie' ? 'GOALKEEPER' : 'player'} of the ${plan.teamName ?? 'Alpicat'} team.`,
    `Look: ${c.look}`,
    `Skin: ${c.skin ?? plan.skin}.`,
    `Kit: ${kitFor(c)}`,
    c.number ? `Jersey number: "${c.number}" (white). Keep the exact digits, never mirrored.` : 'No number anywhere on the kit.',
  ].join('\n');
}

function sheetPrompt(c: CharacterSpec): string {
  return [
    '[CHARACTER MODEL SHEET]',
    c.refNote,
    plan.style,
    '',
    identityBlock(c),
    '',
    'LAYOUT: a clean character turnaround in a single horizontal row on a plain white background, all views the same height with feet on the same line:',
    '1) front view, standing neutral on the skates;',
    '2) three-quarter front view, turned toward the RIGHT side of the picture;',
    c.number ? `3) back view, clearly showing the number "${c.number}" on the back of the jersey;` : '3) back view;',
    '4) a larger head close-up of the face, three-quarter view.',
    'No text labels, no scenery, no ball.',
  ].join('\n');
}

function posePrompt(c: CharacterSpec, a: ActionSpec): string {
  return [
    '[KEY POSE]',
    `The attached image is the official model sheet of ${c.name}: keep his face, hair, body proportions, kit and number exactly the same. Do not redesign anything.`,
    plan.style,
    '',
    identityBlock(c),
    '',
    `POSE: ${a.pose}.`,
    a.expression ? `FACE: ${a.expression}.` : '',
    ...(a.closeup
      ? [
          'VIEW: front view, facing the viewer. Left and right always mean the sides of the picture.',
          a.framing ? `FRAMING: ${a.framing}` : 'FRAMING: square image, ONE single character, a dramatic close-up from the waist up, centered, the raised arm fully inside the frame, the body cut by the bottom edge of the image. Plain solid white background, no effects, no speed lines.',
        ]
      : [
          `VIEW: ${a.view ?? 'three-quarter front view, the character facing toward the RIGHT side of the picture'}. Left and right always mean the sides of the picture.`,
          `FRAMING: square image, ONE single full-body character, centered horizontally, the whole body and the whole stick inside the frame. The character fills about ${c.heightPct}% of the image height. The lowest point (skates or body on the floor) sits at about 95% of the image height. Plain solid white background, no floor line, no shadow on the floor, no ball, no effects.`,
        ]),
  ].join('\n');
}

// ---------- Escala comuna ----------

/** Pose de referència d'escala: la primera acció de la llista (repòs / guàrdia). */
const scaleRefAction = (c: CharacterSpec) => (c.role === 'goalie' ? plan.actions.goalie : plan.actions.field)[0];

/**
 * Mida del cap respecte de la pose de referència (ORB + RANSAC de similitud sobre la franja del cap).
 * >1 vol dir que el personatge s'ha dibuixat més gran. null si no s'ha pogut mesurar.
 */
async function headScale(cv: Cv, c: CharacterSpec, white: Raster): Promise<number | null> {
  const refPath = basePath(c, scaleRefAction(c));
  if (!existsSync(refPath)) return null;
  const ref = await readRaster(refPath);
  const b = inkBounds(ref.data, ref.width, ref.height);
  if (!b) return null;
  const mask = rectsToMask(ref.width, ref.height, fixedZoneRects(b, ['head']));
  const r = alignToBase(cv, ref, white, mask, null, 8, { minScale: 0.4, maxScale: 2.5 });
  return r.ok ? 1 / similarityScale(r.model) : null;
}

/** Opcions de postprocés; la cara (franja del cap, o la meitat de dalt en un primer pla) conserva els seus blancs. */
function postOpts(c: CharacterSpec, white?: Raster, a?: ActionSpec): PostOptions {
  let holeProtect = null;
  if (white) {
    const b = inkBounds(white.data, white.width, white.height);
    if (b && a?.protect) { const [x0, y0, x1, y1] = a.protect; holeProtect = { x: Math.round(b.x + b.w * x0), y: Math.round(b.y + b.h * y0), w: Math.round(b.w * (x1 - x0)), h: Math.round(b.h * (y1 - y0)) }; }
    else if (b) holeProtect = { x: b.x, y: b.y, w: b.w, h: Math.round(b.h * (a?.closeup ? 0.55 : 0.3)) };
  }
  return { ...DEFAULT_POST_OPTIONS, enclosedHoles: c.enclosedHoles ?? false, minAreaRatio: 0.0002, enclosedMinAreaRatio: 0.0002, holeProtect, shadowMin: 180 };
}

/** Normalitza una pose base, la iguala d'escala amb la de referència i en treu el fons. */
async function finishBase(cv: Cv, c: CharacterSpec, a: ActionSpec, raw: Buffer) {
  let { white, warnings } = a.closeup ? { white: await fitCanvas(raw), warnings: [] as string[] } : await normalizeBase(raw);
  let scale: number | null = null;
  if (a.closeup) {
    // Primer pla: ocupa tot el llenç, no comparteix escala amb les poses del joc.
  } else if (a.id === scaleRefAction(c).id) {
    // La referència fixa l'alçada del personatge al llenç: heightPct de l'alçada útil, amb marge
    // perquè les poses amb l'estic aixecat o les cames obertes hi càpiguen a la mateixa escala.
    const b = inkBounds(white.data, white.width, white.height);
    if (b) {
      const target = (c.heightPct / 100) * (plan.refHeight ?? 0.9 * plan.footBaseline);
      ({ white, warnings } = await normalizeBase(raw, target / b.h));
    }
  } else {
    let extra: string[] = [];
    scale = await headScale(cv, c, white);
    if (scale === null) {
      // Sense cap mesurable (p. ex. caigut de costat): s'usa la mediana de les altres poses del personatge.
      const known = Object.entries(readMeta(c.id))
        .filter(([k]) => k.endsWith('_A') && k !== `${a.id}_A` && !pickActions(c, 'all').find((x) => `${x.id}_A` === k)?.closeup)
        .map(([, m]) => (m.versions.at(-1)?.metrics as { headScale?: number | null } | undefined)?.headScale)
        .filter((x): x is number => typeof x === 'number')
        .sort((x, y) => x - y);
      if (known.length) {
        scale = known[Math.floor(known.length / 2)];
        warnings.push(`No s'ha pogut mesurar la mida del cap: s'ha fet servir la mediana de les altres poses (${(scale * 100).toFixed(0)}%). Revisa-la.`);
      } else warnings.push("No s'ha pogut mesurar la mida del cap: l'escala no s'ha igualat.");
    }
    if (scale !== null && (scale < 0.5 || scale > 2.2)) warnings.push(`Mida del cap ${(scale * 100).toFixed(0)}% de la referència: massa diferent per fiar-s'hi, no s'ha corregit.`);
    else if (scale !== null && Math.abs(scale - 1) > 0.03) {
      const notes = warnings.filter((w) => !w.startsWith('La pose no hi cabia'));
      ({ white, warnings: extra } = await normalizeBase(raw, 1 / scale));
      warnings = [...notes, ...extra];
    }
  }
  await writeRaster(white, basePath(c, a));
  const { processed, footY } = processBase(cv, white, postOpts(c, white, a));
  await writeRaster(processed, finalPath(c, a, 'A'));
  return { footY, headScale: scale, warnings };
}

// ---------- Ordres ----------

function pickCharacters(sel: string | undefined): CharacterSpec[] {
  if (!sel || sel === 'all') return plan.characters;
  const ids = sel.split(',');
  const out = plan.characters.filter((c) => ids.includes(c.id));
  if (out.length !== ids.length) throw new Error(`Personatge desconegut: ${sel}`);
  return out;
}
function pickActions(c: CharacterSpec, sel: string | undefined): ActionSpec[] {
  const list = c.role === 'goalie' ? plan.actions.goalie : plan.actions.field;
  if (!sel || sel === 'all') return list;
  const ids = sel.split(',');
  return list.filter((a) => ids.includes(a.id));
}

const sheetPath = (c: CharacterSpec) => join(OUT, c.id, 'model_sheet.png');
const basePath = (c: CharacterSpec, a: ActionSpec) => join(OUT, c.id, '_base', `${a.id}_A.png`);
const finalPath = (c: CharacterSpec, a: ActionSpec, L: string) => join(OUT, c.id, `${c.id}_${a.id}_${L}.png`);

function nextVersion(meta: Meta, key: string): number {
  return (meta[key]?.versions.length ?? 0) + 1;
}
function pushVersion(meta: Meta, key: string, v: VersionMeta, a?: ActionSpec) {
  meta[key] ??= { versions: [] };
  if (a) Object.assign(meta[key], { fps: a.fps, loop: a.loop, label: a.label });
  meta[key].versions.push(v);
}

async function cmdSheet(sel?: string) {
  for (const c of pickCharacters(sel)) {
    if (existsSync(sheetPath(c)) && !flag('force')) {
      console.log(`= ${c.id}: ja té full de model (usa --force per refer-lo)`);
      continue;
    }
    const prompt = sheetPrompt(c);
    const refs = await Promise.all(c.refs.map((r) => fileToDataUrl(resolve(studioRoot, r))));
    console.log(`> ${c.id}: full de model…`);
    let buf: Buffer;
    try {
      buf = await callGemini({ character: c.id, kind: 'sheet', target: 'model_sheet' }, prompt, refs, '16:9');
    } catch (e) {
      if ((e as Error).message === 'dry') continue;
      console.error(`  x ${c.id}: ${(e as Error).message}`);
      continue;
    }
    const meta = readMeta(c.id);
    const v = nextVersion(meta, 'model_sheet');
    const raw = join(ensureDir(join(RAW, c.id)), `model_sheet_v${v}.png`);
    writeFileSync(raw, await sharp(buf).png().toBuffer());
    ensureDir(join(OUT, c.id));
    writeFileSync(sheetPath(c), await sharp(buf).png().toBuffer());
    pushVersion(meta, 'model_sheet', { v, ts: new Date().toISOString(), model: plan.model, prompt, raw });
    writeMeta(c.id, meta);
    console.log(`  ✓ ${sheetPath(c)}`);
  }
}

async function cmdPose(cv: Cv, csel?: string, asel?: string) {
  for (const c of pickCharacters(csel)) {
    if (!existsSync(sheetPath(c))) {
      console.error(`x ${c.id}: primer cal el full de model`);
      continue;
    }
    const sheet = await fileToDataUrl(sheetPath(c));
    for (const a of pickActions(c, asel)) {
      if (existsSync(basePath(c, a)) && !flag('force')) {
        console.log(`= ${c.id}/${a.id}: ja té pose base`);
        continue;
      }
      const prompt = posePrompt(c, a);
      console.log(`> ${c.id}/${a.id}: pose base…`);
      let buf: Buffer;
      try {
        buf = await callGemini({ character: c.id, kind: 'pose', target: `${a.id}_A` }, prompt, [sheet], '1:1');
      } catch (e) {
        if ((e as Error).message !== 'dry') console.error(`  x ${c.id}/${a.id}: ${(e as Error).message}`);
        continue;
      }
      const meta = readMeta(c.id);
      const key = `${a.id}_A`;
      const v = nextVersion(meta, key);
      const raw = join(ensureDir(join(RAW, c.id)), `${key}_v${v}.png`);
      writeFileSync(raw, await sharp(buf).png().toBuffer());
      const { footY, headScale: hs, warnings } = await finishBase(cv, c, a, buf);
      pushVersion(meta, key, { v, ts: new Date().toISOString(), model: plan.model, prompt, raw, metrics: { footY, headScale: hs }, warnings }, a);
      writeMeta(c.id, meta);
      console.log(`  ✓ ${finalPath(c, a, 'A')}${warnings.length ? `  ⚠ ${warnings.join(' ')}` : ''}`);
    }
  }
}

async function cmdFrames(cv: Cv, csel?: string, asel?: string) {
  const only = opt('only');
  for (const c of pickCharacters(csel)) {
    for (const a of pickActions(c, asel)) {
      for (const f of a.frames ?? []) {
        if (only && f.letter !== only) continue;
        if (!existsSync(basePath(c, a))) {
          console.error(`x ${c.id}/${a.id}: falta la pose base`);
          break;
        }
        if (existsSync(finalPath(c, a, f.letter)) && !flag('force')) {
          console.log(`= ${c.id}/${a.id}_${f.letter}: ja existeix`);
          continue;
        }
        const baseWhite = await readRaster(basePath(c, a));
        // S'envia la base al doble de mida: el model edita millor amb més resolució; fitToSize la torna a 512.
        const up = await sharp(await rasterToPngBuffer(baseWhite)).resize(baseWhite.width * 2, baseWhite.height * 2, { kernel: 'lanczos3' }).png().toBuffer();
        const prompt = buildEditPrompt({ fixedParts: f.fixed, changeParts: f.change, newState: c.frameNote ? `${f.state} ${c.frameNote}` : f.state });
        console.log(`> ${c.id}/${a.id}_${f.letter}: edició…`);
        let buf: Buffer;
        try {
          buf = await callGemini({ character: c.id, kind: 'frame', target: `${a.id}_${f.letter}` }, prompt, [`data:image/png;base64,${up.toString('base64')}`], '1:1');
        } catch (e) {
          if ((e as Error).message !== 'dry') console.error(`  x ${c.id}/${a.id}_${f.letter}: ${(e as Error).message}`);
          continue;
        }
        const meta = readMeta(c.id);
        const key = `${a.id}_${f.letter}`;
        const v = nextVersion(meta, key);
        const raw = join(ensureDir(join(RAW, c.id)), `${key}_v${v}.png`);
        writeFileSync(raw, await sharp(buf).png().toBuffer());
        const derived = await bufferToRaster(buf, true);
        const res = processDerived(cv, baseWhite, derived, f.fixed, postOpts(c, baseWhite, a));
        await writeRaster(res.processed, finalPath(c, a, f.letter));
        if (res.diff) await writeRaster(res.diff, join(RAW, c.id, `${key}_v${v}_diff.png`));
        pushVersion(meta, key, { v, ts: new Date().toISOString(), model: plan.model, prompt, raw, metrics: res.metrics, warnings: res.metrics.warnings }, a);
        writeMeta(c.id, meta);
        const m = res.metrics;
        console.log(
          `  ✓ ${finalPath(c, a, f.letter)}  punts ${m.inliers}/${m.matches}, escala ${(m.scale * 100).toFixed(1)}%, canvi zona fixa ${m.changedRatio === null ? '—' : (m.changedRatio * 100).toFixed(1) + '%'}, peus ${m.footY}/${m.baseFootY}` +
            (m.warnings.length ? `\n    ⚠ ${m.warnings.join('\n    ⚠ ')}` : ''),
        );
      }
    }
  }
}

/** Torna a postprocessar l'última versió de cada pose base (sense cap crida). La referència d'escala va primer. */
async function cmdRenorm(cv: Cv, csel?: string, asel?: string) {
  for (const c of pickCharacters(csel)) {
    const meta = readMeta(c.id);
    const list = pickActions(c, asel).sort((x, y) => (x.id === scaleRefAction(c).id ? -1 : y.id === scaleRefAction(c).id ? 1 : 0));
    for (const a of list) {
      const vs = meta[`${a.id}_A`]?.versions;
      if (!vs?.length) continue;
      const last = vs[vs.length - 1];
      const r = await finishBase(cv, c, a, readFileSync(last.raw));
      last.metrics = { footY: r.footY, headScale: r.headScale };
      last.warnings = r.warnings;
      console.log(`✓ ${c.id}/${a.id}: cap ${r.headScale === null ? '—' : (r.headScale * 100).toFixed(0) + '%'}${r.warnings.length ? '  ⚠ ' + r.warnings.join(' ') : ''}`);
      // Els derivats depenen de la base: es tornen a alinear i netejar des de la seva última versió.
      const baseWhite = await readRaster(basePath(c, a));
      for (const f of a.frames ?? []) {
        const fv = meta[`${a.id}_${f.letter}`]?.versions;
        if (!fv?.length) continue;
        const lv = fv[fv.length - 1];
        const res = processDerived(cv, baseWhite, await readRaster(lv.raw), f.fixed, postOpts(c, baseWhite, a));
        await writeRaster(res.processed, finalPath(c, a, f.letter));
        lv.metrics = res.metrics;
        lv.warnings = res.metrics.warnings;
        console.log(`  ✓ ${a.id}_${f.letter}`);
      }
    }
    writeMeta(c.id, meta);
  }
}

/** Full de contactes: cada acció en una fila (A, B, C), sobre el color de la pista. */
async function cmdContact(sel?: string) {
  const cell = 220, pad = 10, labelW = 150;
  for (const c of pickCharacters(sel)) {
    const actions = c.role === 'goalie' ? plan.actions.goalie : plan.actions.field;
    const rows = actions.map((a) => ['A', ...(a.frames ?? []).map((f) => f.letter)].map((L) => ({ a, L, p: finalPath(c, a, L) })));
    const cols = Math.max(...rows.map((r) => r.length));
    const W = labelW + cols * (cell + pad) + pad, H = 60 + rows.length * (cell + pad) + pad;
    const comps: sharp.OverlayOptions[] = [];
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:sans-serif;fill:#fff}</style>`;
    svg += `<text x="${pad}" y="38" font-size="28" font-weight="bold">${esc(c.name)} · #${c.number}</text>`;
    for (const [ri, row] of rows.entries()) {
      const y = 60 + ri * (cell + pad);
      svg += `<text x="${pad}" y="${y + cell / 2}" font-size="18">${esc(row[0].a.label)}</text>`;
      for (const [ci, it] of row.entries()) {
        const x = labelW + ci * (cell + pad);
        svg += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#3d7fb3" rx="6"/>`;
        svg += `<line x1="${x}" x2="${x + cell}" y1="${y + Math.round((plan.footBaseline / plan.canvas) * cell)}" y2="${y + Math.round((plan.footBaseline / plan.canvas) * cell)}" stroke="#ffffff55"/>`;
        svg += `<text x="${x + 6}" y="${y + 20}" font-size="16">${it.L}</text>`;
        if (existsSync(it.p)) comps.push({ input: await sharp(it.p).resize(cell, cell).png().toBuffer(), left: x, top: y });
        else svg += `<text x="${x + cell / 2 - 30}" y="${y + cell / 2}" font-size="16">(falta)</text>`;
      }
    }
    svg += '</svg>';
    const out = join(OUT, c.id, `${c.id}_contactes.png`);
    await sharp({ create: { width: W, height: H, channels: 4, background: '#1d3557' } })
      .composite([{ input: Buffer.from(svg), left: 0, top: 0 }, ...comps])
      .png()
      .toFile(out);
    console.log(`✓ ${out}`);
  }
}

// ---------- Exportació per a Phaser ----------

interface PackItem {
  name: string;
  img: Raster;
  /** Retall dins del fotograma original escalat. */
  src: { x: number; y: number; w: number; h: number };
  srcSize: number;
  pivot: { x: number; y: number };
  /** Punta de l'estic en píxels del fotograma sencer (sense retallar), o null si no es veu. */
  punta: { x: number; y: number } | null;
  x?: number;
  y?: number;
}

function trimAlpha(r: Raster): { x: number; y: number; w: number; h: number } {
  let x0 = r.width, y0 = r.height, x1 = -1, y1 = -1;
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++)
      if (r.data[(y * r.width + x) * 4 + 3] > 0) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Empaquetat en prestatges (més alts primer), amb 2 px de separació. */
function pack(items: PackItem[], maxW: number): { w: number; h: number } {
  const pad = 2;
  items.sort((a, b) => b.src.h - a.src.h);
  let x = pad, y = pad, rowH = 0, usedW = 0;
  for (const it of items) {
    if (x + it.src.w + pad > maxW) {
      x = pad;
      y += rowH + pad;
      rowH = 0;
    }
    it.x = x;
    it.y = y;
    x += it.src.w + pad;
    rowH = Math.max(rowH, it.src.h);
    usedW = Math.max(usedW, x);
  }
  const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(n));
  return { w: pow2(usedW), h: pow2(y + rowH + pad) };
}

async function writeGif(frames: Raster[], fps: number, path: string, bg = [61, 127, 179]) {
  const gif = GIFEncoder();
  const delay = Math.round(1000 / Math.max(1, fps));
  for (const f of frames) {
    const rgba = new Uint8ClampedArray(f.data.length);
    for (let i = 0; i < f.data.length; i += 4) {
      const a = f.data[i + 3] / 255;
      for (let k = 0; k < 3; k++) rgba[i + k] = Math.round(f.data[i + k] * a + bg[k] * (1 - a));
      rgba[i + 3] = 255;
    }
    const palette = quantize(rgba, 256);
    gif.writeFrame(applyPalette(rgba, palette), f.width, f.height, { palette, delay });
  }
  gif.finish();
  ensureDir(dirname(path));
  writeFileSync(path, gif.bytes());
}

async function cmdExport(sel?: string) {
  const scale = Number(opt('scale') ?? '0.5');
  const size = Math.round(plan.canvas * scale);
  const exp = ensureDir(join(OUT, 'export'));
  const index: Record<string, unknown> = {};
  for (const c of pickCharacters(sel)) {
    const actions = c.role === 'goalie' ? plan.actions.goalie : plan.actions.field;
    const items: PackItem[] = [];
    const anims: { key: string; frames: { key: string; frame: string }[]; frameRate: number; repeat: number }[] = [];
    const missing: string[] = [];
    for (const a of actions) {
      const letters = ['A', ...(a.frames ?? []).map((f) => f.letter)];
      const scaled: Record<string, Raster> = {};
      for (const L of letters) {
        const p = finalPath(c, a, L);
        if (!existsSync(p)) {
          missing.push(`${a.id}_${L}`);
          continue;
        }
        const img = await bufferToRaster(await sharp(p).resize(size, size, { kernel: 'lanczos3' }).png().toBuffer(), false);
        scaled[L] = img;
        const src = trimAlpha(img);
        const crop: Raster = { data: new Uint8ClampedArray(src.w * src.h * 4), width: src.w, height: src.h };
        for (let y = 0; y < src.h; y++) crop.data.set(img.data.subarray(((y + src.y) * size + src.x) * 4, ((y + src.y) * size + src.x + src.w) * 4), y * src.w * 4);
        // Pivot als peus (mig de la línia de peus); als primers plans, a baix al mig.
        const pivot = a.closeup ? { x: 0.5, y: 1 } : { x: 0.5, y: plan.footBaseline / plan.canvas };
        // La punta es mesura al fotograma de 512 (més precís) i s'escala.
        const full = await readRaster(p, false);
        const tip = a.closeup ? null : stickTip(full);
        const punta = tip ? { x: +(tip.x * scale).toFixed(1), y: +(tip.y * scale).toFixed(1) } : null;
        items.push({ name: `${c.id}_${a.id}_${L}`, img: crop, src, srcSize: size, pivot, punta });
      }
      const seq = (a.sequence ?? letters).filter((L) => scaled[L]);
      if (!seq.length) continue;
      anims.push({
        key: `${c.id}_${a.id}`,
        frames: seq.map((L) => ({ key: c.id, frame: `${c.id}_${a.id}_${L}` })),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
      await writeGif(seq.map((L) => scaled[L]), a.fps, join(exp, 'gif', `${c.id}_${a.id}.gif`));
    }
    const { w, h } = pack(items, 2048);
    const sheet: Raster = { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
    for (const it of items)
      for (let y = 0; y < it.src.h; y++) sheet.data.set(it.img.data.subarray(y * it.src.w * 4, (y + 1) * it.src.w * 4), ((y + it.y!) * w + it.x!) * 4);
    await writeRaster(sheet, join(exp, `${c.id}.png`));
    const frames: Record<string, unknown> = {};
    for (const it of items.sort((a, b) => a.name.localeCompare(b.name)))
      frames[it.name] = {
        frame: { x: it.x, y: it.y, w: it.src.w, h: it.src.h },
        rotated: false,
        trimmed: true,
        spriteSourceSize: it.src,
        sourceSize: { w: it.srcSize, h: it.srcSize },
        pivot: it.pivot,
        // Ancoratges en píxels del fotograma sencer (sourceSize), com el pivot multiplicat per la mida.
        anchors: it.punta ? { punta: it.punta } : {},
      };
    const atlas = {
      frames,
      meta: {
        app: 'spritesheet-studio',
        version: '1',
        image: `${c.id}.png`,
        format: 'RGBA8888',
        size: { w, h },
        scale: String(scale),
        character: { id: c.id, name: c.name, number: c.number, role: c.role },
        animations: Object.fromEntries(anims.map((an) => [an.key, { frames: an.frames.map((f) => f.frame), fps: an.frameRate, loop: an.repeat === -1 }])),
      },
    };
    writeFileSync(join(exp, `${c.id}.json`), JSON.stringify(atlas, null, 1));
    writeFileSync(join(exp, `${c.id}_anims.json`), JSON.stringify({ anims }, null, 1));
    index[c.id] = { atlas: `${c.id}.json`, image: `${c.id}.png`, anims: `${c.id}_anims.json`, frames: items.length, size: { w, h } };
    console.log(`✓ ${c.id}: ${items.length} fotogrames, atles ${w}×${h}, ${anims.length} animacions${missing.length ? `  ⚠ falten ${missing.join(', ')}` : ''}`);
  }
  if (!sel || sel === 'all') writeFileSync(join(exp, `${plan.team}.json`), JSON.stringify({ team: plan.team, frameSize: size, characters: index }, null, 1));
}

function cmdUsage() {
  const u = readUsage();
  const ok = u.filter((e) => e.ok).length;
  const by: Record<string, number> = {};
  for (const e of u) by[e.character] = (by[e.character] ?? 0) + 1;
  console.log(`Crides: ${u.length}/${plan.maxCalls} (correctes ${ok}, fallides ${u.length - ok})`);
  for (const [k, v] of Object.entries(by)) console.log(`  ${k}: ${v}`);
}

/**
 * Il·lustració solta (portada, escenes): `illus <nom> --prompt <fitxer.txt> [--refs a.png,b.png] [--aspect 9:16]`.
 * Desa la imatge tal com arriba a `<outDir>/illus/<nom>.png` (sense retallar el fons).
 */
async function cmdIllus(nom: string | undefined) {
  const pf = opt('prompt');
  if (!nom || !pf) throw new Error('Ús: illus <nom> --prompt <fitxer.txt> [--refs a,b] [--aspect 9:16]');
  const prompt = readFileSync(resolve(studioRoot, pf), 'utf8');
  const refs = await Promise.all((opt('refs') ?? '').split(',').filter(Boolean).map((r) => fileToDataUrl(resolve(studioRoot, r))));
  const aspect = (opt('aspect') ?? '9:16') as '1:1' | '16:9' | '9:16';
  const dir = resolve(studioRoot, plan.outDir, 'illus');
  const out = resolve(dir, `${nom}.png`);
  if (existsSync(out) && !flag('force')) { console.log(`= ${out}: ja existeix`); return; }
  const buf = await callGemini({ character: nom, kind: 'sheet', target: 'illus' }, prompt, refs, aspect);
  mkdirSync(dir, { recursive: true });
  writeFileSync(out, buf);
  console.log(`  ✓ ${out}`);
}

async function getCv(): Promise<Cv> {
  provideCv(createRequire(import.meta.url)('@techstark/opencv-js'));
  return (await loadCv()).cv;
}

async function main() {
  const [cmd, a1, a2] = positional;
  switch (cmd) {
    case 'sheet':
      return cmdSheet(a1);
    case 'pose':
      return cmdPose(await getCv(), a1, a2);
    case 'frames':
      return cmdFrames(await getCv(), a1, a2);
    case 'renorm':
      return cmdRenorm(await getCv(), a1, a2);
    case 'contact':
      return cmdContact(a1);
    case 'export':
      return cmdExport(a1);
    case 'usage':
      return cmdUsage();
    case 'illus':
      return cmdIllus(a1);
    default:
      console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 18).join('\n'));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
