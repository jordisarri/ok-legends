mkdir -p .github/workflows spritesheet-studio/public spritesheet-studio/src/types spritesheet-studio/src/lib spritesheet-studio/src/components

cat << 'EOF' > .github/workflows/deploy-spritesheet-studio.yml
name: Deploy Spritesheet Studio
on:
  push:
    branches: [main, master]
    paths: ['spritesheet-studio/**', '.github/workflows/deploy-spritesheet-studio.yml']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
        working-directory: spritesheet-studio
      - run: npm run build
        working-directory: spritesheet-studio
      - uses: actions/upload-pages-artifact@v3
        with:
          path: spritesheet-studio/dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
EOF

cat << 'EOF' > spritesheet-studio/.gitignore
node_modules
dist
EOF

cat << 'EOF' > spritesheet-studio/package.json
{
  "name": "spritesheet-studio",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host",
    "build": "tsc && vite build",
    "preview": "vite preview --host"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.6.3",
    "vite": "^5.4.11"
  }
}
EOF

cat << 'EOF' > spritesheet-studio/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
EOF

cat << 'EOF' > spritesheet-studio/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
});
EOF

cat << 'EOF' > spritesheet-studio/index.html
<!doctype html>
<html lang="ca">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#0d1321" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" type="image/svg+xml" href="./icon.svg" />
    <link rel="apple-touch-icon" href="./icon.svg" />
    <title>Tsubasa Spritesheet Studio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
EOF

cat << 'EOF' > spritesheet-studio/public/manifest.webmanifest
{
  "name": "Tsubasa Spritesheet Studio",
  "short_name": "SpriteStudio",
  "start_url": "./",
  "display": "standalone",
  "background_color": "#0d1321",
  "theme_color": "#0d1321",
  "icons": [
    {
      "src": "./icon.svg",
      "sizes": "any",
      "type": "image/svg+xml"
    }
  ]
}
EOF

cat << 'EOF' > spritesheet-studio/public/icon.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#0d1321"/>
  <rect x="10" y="10" width="108" height="108" rx="20" fill="none" stroke="#38bdf8" stroke-width="4"/>
  <path d="M36 96 L58 32 L92 32 L78 52 L60 52 L54 70 L78 70 L70 96 Z" fill="#facc15" stroke="#000" stroke-width="3"/>
</svg>
EOF

cat << 'EOF' > spritesheet-studio/public/sw.js
const CACHE_NAME = 'spritesheet-studio-v1';
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './manifest.webmanifest', './icon.svg'])));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
EOF

cat << 'EOF' > spritesheet-studio/src/vite-env.d.ts
/// <reference types="vite/client" />
EOF

cat << 'EOF' > spritesheet-studio/src/types/studio.ts
export const NORMALIZED_SIZE = 512;
export const NANO_BANANA_MODEL = 'gemini-nano-banana-3';

export type RefImageKind = 'model_sheet' | 'expression' | 'other';

export interface RefImage {
  id: string;
  kind: RefImageKind;
  label: string;
  dataUrl: string;
  createdAt: number;
}

export interface Character {
  id: string;
  name: string;
  age: string;
  physique: string;
  hairStyle: string;
  hairHex: string;
  eyeColor: string;
  eyeHex: string;
  skinHex: string;
  kitPrimaryHex: string;
  kitSecondaryHex: string;
  kitDetails: string;
  dorsalNumber: string;
  dorsalPlacement: string;
  extraImmutableNotes: string;
  referenceImages: RefImage[];
  updatedAt: number;
}

export type PoseView =
  | '3/4_front'
  | 'front'
  | 'side_right'
  | 'side_left'
  | 'back'
  | '3/4_back';

export const POSE_VIEW_LABELS: Record<PoseView, { label: string; promptText: string }> = {
  '3/4_front': {
    label: '3/4 Frontal (principal)',
    promptText: 'three-quarter front view, body angled slightly toward the RIGHT side of the picture',
  },
  front: {
    label: 'Frontal',
    promptText: 'straight-on front view facing the viewer',
  },
  side_right: {
    label: 'Perfil dret (mira a la dreta)',
    promptText: 'full side profile view facing the RIGHT side of the picture',
  },
  side_left: {
    label: "Perfil esquerre (mira a l'esquerra)",
    promptText: 'full side profile view facing the LEFT side of the picture',
  },
  '3/4_back': {
    label: '3/4 Esquena',
    promptText: 'three-quarter rear view showing the back of the jersey, facing away toward the RIGHT side of the picture',
  },
  back: {
    label: 'Esquena',
    promptText: 'straight-on back view facing away from the viewer',
  },
};

export interface KeyPose {
  id: string;
  characterId: string;
  name: string;
  actionDescription: string;
  view: PoseView;
  preferTransparentBg: boolean;
  footBaselineRatio: number;
  promptUsed: string;
  rawImageDataUrl?: string;
  framedImageDataUrl?: string;
  hasAlphaTransparency?: boolean;
  createdAt: number;
}

export interface StudioBackup {
  version: 1;
  exportedAt: number;
  characters: Character[];
  poses: KeyPose[];
}
EOF

cat << 'EOF' > spritesheet-studio/src/lib/db.ts
import { Character, KeyPose, StudioBackup } from '../types/studio';

const DB_NAME = 'tsubasa-spritesheet-studio';
const DB_VERSION = 1;
const STORE_CHARS = 'characters';
const STORE_POSES = 'poses';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CHARS)) {
        db.createObjectStore(STORE_CHARS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_POSES)) {
        db.createObjectStore(STORE_POSES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putItem<T>(storeName: string, item: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(storeName: string, id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listCharacters(): Promise<Character[]> {
  const items = await getAll<Character>(STORE_CHARS);
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveCharacter(char: Character): Promise<void> {
  await putItem(STORE_CHARS, char);
}

export async function removeCharacter(id: string): Promise<void> {
  await deleteItem(STORE_CHARS, id);
  const poses = await listPoses();
  for (const p of poses.filter((x) => x.characterId === id)) {
    await deleteItem(STORE_POSES, p.id);
  }
}

export async function listPoses(): Promise<KeyPose[]> {
  const items = await getAll<KeyPose>(STORE_POSES);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function savePose(pose: KeyPose): Promise<void> {
  await putItem(STORE_POSES, pose);
}

export async function removePose(id: string): Promise<void> {
  await deleteItem(STORE_POSES, id);
}

export async function exportBackup(): Promise<StudioBackup> {
  const [characters, poses] = await Promise.all([listCharacters(), listPoses()]);
  return {
    version: 1,
    exportedAt: Date.now(),
    characters,
    poses,
  };
}

export async function importBackup(backup: StudioBackup): Promise<void> {
  if (backup.version !== 1 || !Array.isArray(backup.characters) || !Array.isArray(backup.poses)) {
    throw new Error('Fitxer de còpia invàlid.');
  }
  for (const c of backup.characters) await putItem(STORE_CHARS, c);
  for (const p of backup.poses) await putItem(STORE_POSES, p);
}
EOF

cat << 'EOF' > spritesheet-studio/src/lib/prompts.ts
import { Character, POSE_VIEW_LABELS, PoseView } from '../types/studio';

const TSUBASA_STYLE_CORE = [
  '1980s-1990s classic shonen sports anime style (Captain Tsubasa / SNES Captain Tsubasa 3 aesthetics).',
  'Clean crisp cel-shading with variable-weight black ink outlines, one flat hard shadow tone, and top-left lighting direction.',
  'Retro hand-drawn anime proportions: 8 to 8.5 heads tall with very long dynamic legs.',
  'Roller hockey (rink hockey) teenager athlete wearing quad roller skates, shin guards, gloves, and holding a wooden/composite rink hockey stick with curved blade.',
].join(' ');

export function buildCharacterImmutableBlock(c: Character): string {
  return [
    `CHARACTER BIBLE (MUST REMAIN 100% CONSISTENT, DO NOT ALTER):`,
    `- Name/Role: ${c.name}, ${c.age} years old roller hockey player.`,
    `- Physique & Proportions: ${c.physique || 'Tall lean athletic 8.5-head Tsubasa proportions, very long legs'}.`,
    `- Face, Skin & Eyes: Skin tone ${c.skinHex}; eyes ${c.eyeColor} (${c.eyeHex}), sharp expressive shonen anime eyes.`,
    `- Hair: ${c.hairStyle}, exact color ${c.hairHex}.`,
    `- Uniform & Gear: Primary color ${c.kitPrimaryHex}, secondary accent ${c.kitSecondaryHex}. ${c.kitDetails}.`,
    `- Jersey Number (Dorsal): Number "${c.dorsalNumber}" placed on ${c.dorsalPlacement}. Keep exact digits readable and never mirrored.`,
    c.extraImmutableNotes ? `- Unchanging Details: ${c.extraImmutableNotes}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildModelSheetPrompt(c: Character): string {
  const refNotice =
    c.referenceImages.length > 0
      ? `Use the ${c.referenceImages.length} attached reference image(s) as strict visual identity lock for face, hair and uniform.`
      : 'Design the character strictly following the character bible below.';

  return [
    `[NANO BANANA 3 - CHARACTER MODEL SHEET]`,
    refNotice,
    TSUBASA_STYLE_CORE,
    '',
    buildCharacterImmutableBlock(c),
    '',
    `COMPOSITION & LAYOUT:`,
    `Create a clean 4-view character turnaround model sheet side by side in a single horizontal row on a plain solid white (#FFFFFF) background:`,
    `1) Front view (standing neutral A-pose on quad roller skates)`,
    `2) Three-quarter front view (facing slightly toward the RIGHT side of the picture)`,
    `3) Side profile view (facing the RIGHT side of the picture)`,
    `4) Back view (clearly showing the dorsal number "${c.dorsalNumber}" on ${c.dorsalPlacement}).`,
    `All 4 views must share identical height, horizontal alignment of head and wheels, crisp black outlines, no text labels, no background scenery, no extra props.`,
  ].join('\n');
}

export function buildKeyPosePrompt(
  c: Character,
  view: PoseView,
  actionDescription: string,
  preferTransparentBg: boolean
): string {
  const viewSpec = POSE_VIEW_LABELS[view].promptText;
  const refText =
    c.referenceImages.length > 0
      ? `Match the attached character reference sheet(s) pixel-for-face/hair/kit identity. Do not redesign any part of the character.`
      : `Follow the character bible strictly.`;

  const bgLine = preferTransparentBg
    ? `Isolated character on a completely transparent background (clean PNG RGBA alpha channel, no floor shadow, no scenery).`
    : `Isolated character on a completely plain solid white (#FFFFFF) background (no floor shadow, no ground lines, no scenery).`;

  return [
    `[NANO BANANA 3 - KEY POSE 512x512 BASE FRAME]`,
    refText,
    TSUBASA_STYLE_CORE,
    '',
    buildCharacterImmutableBlock(c),
    '',
    `POSE & VIEW:`,
    `- Camera / View: ${viewSpec}.`,
    `- Action: ${actionDescription.trim()}.`,
    `- Lateral rule: describe left/right strictly relative to the viewer/image frame.`,
    '',
    `FRAMING & SPRITESHEET CONSTRAINTS (CRITICAL):`,
    `- Square 1:1 canvas framing designed for 512x512 px game sprite normalization.`,
    `- Full body visible from top of hair to bottom of quad skate wheels (leave ~10% headroom at top and place bottom of wheels aligned near ~88% height from the top edge).`,
    `- Character centered horizontally inside the square frame.`,
    `- ${bgLine}`,
    `- No speed lines, no text, no watermark, no cropping of stick, skates or hair.`,
  ].join('\n');
}
EOF

cat << 'EOF' > spritesheet-studio/src/lib/mobile.ts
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
EOF

cat << 'EOF' > spritesheet-studio/src/components/CharactersTab.tsx
import React, { useState } from 'react';
import { Character, RefImage, RefImageKind } from '../types/studio';
import { buildModelSheetPrompt } from '../lib/prompts';
import { copyText, readImageFileAsDataUrl, shareImages } from '../lib/mobile';

interface Props {
  characters: Character[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSave: (char: Character) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

function createEmptyCharacter(): Character {
  return {
    id: crypto.randomUUID(),
    name: '',
    age: '15',
    physique: 'Atlètic alt, proporcions Tsubasa (8,5 caps), cames llarguíssimes',
    hairStyle: 'Cabell curt esbullat amb serrell lateral',
    hairHex: '#1b1d24',
    eyeColor: 'Negre / Marró fosc',
    eyeHex: '#1f1612',
    skinHex: '#f1c6a8',
    kitPrimaryHex: '#1453b8',
    kitSecondaryHex: '#facc15',
    kitDetails: 'Samarreta màniga curta amb coll i ribets grocs, pantaló curt blau, mitgetes altes, patins quad clàssics blancs amb rodes fosques',
    dorsalNumber: '10',
    dorsalPlacement: 'Esquena centrada i cama dreta del pantaló',
    extraImmutableNotes: 'Guants esportius blancs i blaus, canyelleres sota les mitgetes',
    referenceImages: [],
    updatedAt: Date.now(),
  };
}

export const CharactersTab: React.FC<Props> = ({
  characters,
  selectedId,
  onSelect,
  onSave,
  onDelete,
  onNotify,
}) => {
  const active = characters.find((c) => c.id === selectedId) || null;
  const [draft, setDraft] = useState<Character | null>(null);
  const [refKind, setRefKind] = useState<RefImageKind>('model_sheet');

  const current = draft ?? active;

  const startNew = () => {
    setDraft(createEmptyCharacter());
  };

  const editSelected = () => {
    if (active) setDraft({ ...active, referenceImages: [...active.referenceImages] });
  };

  const handleField = <K extends keyof Character>(key: K, val: Character[K]) => {
    if (!current) return;
    setDraft({ ...current, [key]: val });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) {
      onNotify('Posa un nom al jugador.');
      return;
    }
    const saved: Character = { ...draft, updatedAt: Date.now() };
    await onSave(saved);
    onSelect(saved.id);
    setDraft(null);
    onNotify(`Personatge "${saved.name}" desat.`);
  };

  const handleAddRefFiles = async (files: FileList | null) => {
    if (!files || !current) return;
    const added: RefImage[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readImageFileAsDataUrl(file);
      added.push({
        id: crypto.randomUUID(),
        kind: refKind,
        label: file.name,
        dataUrl,
        createdAt: Date.now(),
      });
    }
    if (added.length === 0) return;
    const updated: Character = {
      ...current,
      referenceImages: [...current.referenceImages, ...added],
      updatedAt: Date.now(),
    };
    if (draft) setDraft(updated);
    else await onSave(updated);
    onNotify(`${added.length} imatge(s) de referència afegida(es).`);
  };

  const handleRemoveRef = async (refId: string) => {
    if (!current) return;
    const updated: Character = {
      ...current,
      referenceImages: current.referenceImages.filter((r) => r.id !== refId),
      updatedAt: Date.now(),
    };
    if (draft) setDraft(updated);
    else await onSave(updated);
  };

  const modelSheetPrompt = current ? buildModelSheetPrompt(current) : '';

  return (
    <div className="stack">
      <section className="card">
        <div className="row-between">
          <h2>1. Personatges ({characters.length})</h2>
          <button type="button" className="btn btn-primary" onClick={startNew}>
            + Nou jugador
          </button>
        </div>

        {characters.length > 0 && (
          <div className="chip-scroll">
            {characters.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${c.id === selectedId && !draft ? 'chip-active' : ''}`}
                onClick={() => {
                  setDraft(null);
                  onSelect(c.id);
                }}
              >
                <span className="dot" style={{ background: c.kitPrimaryHex }} />
                #{c.dorsalNumber} {c.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {!current && (
        <section className="card muted">
          Crea el teu primer jugador d'hoquei patins o tria'n un de la llista per generar el seu full de model amb Nano Banana 3.
        </section>
      )}

      {current && (
        <>
          <section className="card">
            <div className="row-between">
              <h3>{draft ? 'Editant fitxa immutable' : `Fitxa: ${current.name} (#${current.dorsalNumber})`}</h3>
              {!draft && (
                <div className="row-gap">
                  <button type="button" className="btn btn-secondary" onClick={editSelected}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={async () => {
                      if (confirm(`Eliminar "${current.name}" i totes les seves poses?`)) {
                        await onDelete(current.id);
                        onNotify('Personatge eliminat.');
                      }
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </div>

            {draft ? (
              <form className="form-grid" onSubmit={handleSave}>
                <label>
                  Nom del jugador
                  <input value={draft.name} onChange={(e) => handleField('name', e.target.value)} placeholder="Ex: Marc Valls" required />
                </label>

                <div className="two-col">
                  <label>
                    Edat
                    <input value={draft.age} onChange={(e) => handleField('age', e.target.value)} />
                  </label>
                  <label>
                    Dorsal (número)
                    <input value={draft.dorsalNumber} onChange={(e) => handleField('dorsalNumber', e.target.value)} />
                  </label>
                </div>

                <label>
                  Físic i proporcions
                  <input value={draft.physique} onChange={(e) => handleField('physique', e.target.value)} />
                </label>

                <label>
                  Pentinat
                  <input value={draft.hairStyle} onChange={(e) => handleField('hairStyle', e.target.value)} />
                </label>

                <div className="color-grid">
                  <label>
                    Cabell ({draft.hairHex})
                    <input type="color" value={draft.hairHex} onChange={(e) => handleField('hairHex', e.target.value)} />
                  </label>
                  <label>
                    Ulls ({draft.eyeHex})
                    <input type="color" value={draft.eyeHex} onChange={(e) => handleField('eyeHex', e.target.value)} />
                  </label>
                  <label>
                    Pell ({draft.skinHex})
                    <input type="color" value={draft.skinHex} onChange={(e) => handleField('skinHex', e.target.value)} />
                  </label>
                  <label>
                    Equipació 1 ({draft.kitPrimaryHex})
                    <input type="color" value={draft.kitPrimaryHex} onChange={(e) => handleField('kitPrimaryHex', e.target.value)} />
                  </label>
                  <label>
                    Equipació 2 ({draft.kitSecondaryHex})
                    <input type="color" value={draft.kitSecondaryHex} onChange={(e) => handleField('kitSecondaryHex', e.target.value)} />
                  </label>
                </div>

                <label>
                  Color d'ulls (descripció)
                  <input value={draft.eyeColor} onChange={(e) => handleField('eyeColor', e.target.value)} />
                </label>

                <label>
                  Equipació i patins
                  <textarea rows={2} value={draft.kitDetails} onChange={(e) => handleField('kitDetails', e.target.value)} />
                </label>

                <label>
                  On va el número del dorsal
                  <input value={draft.dorsalPlacement} onChange={(e) => handleField('dorsalPlacement', e.target.value)} />
                </label>

                <label>
                  Detalls que mai canvien
                  <textarea rows={2} value={draft.extraImmutableNotes} onChange={(e) => handleField('extraImmutableNotes', e.target.value)} />
                </label>

                <div className="row-gap">
                  <button type="submit" className="btn btn-primary">
                    Desar fitxa
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setDraft(null)}>
                    Cancel·lar
                  </button>
                </div>
              </form>
            ) : (
              <div className="summary-box">
                <p><strong>Físic:</strong> {current.physique}</p>
                <p><strong>Cabell:</strong> {current.hairStyle} (<code>{current.hairHex}</code>) · <strong>Ulls:</strong> {current.eyeColor} (<code>{current.eyeHex}</code>)</p>
                <p><strong>Equipació:</strong> <code>{current.kitPrimaryHex}</code> / <code>{current.kitSecondaryHex}</code> — {current.kitDetails}</p>
                <p><strong>Dorsal:</strong> #{current.dorsalNumber} ({current.dorsalPlacement})</p>
                {current.extraImmutableNotes && <p><strong>Fixos:</strong> {current.extraImmutableNotes}</p>}
              </div>
            )}
          </section>

          <section className="card">
            <h3>Imatges de referència ({current.referenceImages.length})</h3>
            <p className="hint">Puja aquí el full de model generat a Gemini (Nano Banana 3) o fulls d'expressions. S'adjuntaran com a guia a totes les poses.</p>

            <div className="row-wrap">
              <select value={refKind} onChange={(e) => setRefKind(e.target.value as RefImageKind)}>
                <option value="model_sheet">Full de model (turnaround)</option>
                <option value="expression">Expressions / cara</option>
                <option value="other">Altra referència</option>
              </select>
              <label className="btn btn-secondary file-btn">
                + Pujar imatge(s)
                <input type="file" accept="image/*" multiple hidden onChange={(e) => handleAddRefFiles(e.target.files)} />
              </label>
              {current.referenceImages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    const res = await shareImages(
                      current.referenceImages.map((r, i) => ({ dataUrl: r.dataUrl, filename: `${current.name}_ref_${i + 1}.png` })),
                      `Referències ${current.name}`
                    );
                    if (res === 'unsupported') onNotify('Compartir arxius no suportat en aquest navegador; desa la imatge manualment.');
                  }}
                >
                  Compartir refs al mòbil
                </button>
              )}
            </div>

            {current.referenceImages.length > 0 && (
              <div className="thumb-grid">
                {current.referenceImages.map((ref) => (
                  <div key={ref.id} className="thumb-card">
                    <img src={ref.dataUrl} alt={ref.label} />
                    <div className="thumb-meta">
                      <span>{ref.kind === 'model_sheet' ? 'Model Sheet' : ref.kind === 'expression' ? 'Expressió' : 'Ref'}</span>
                      <button type="button" className="link-danger" onClick={() => handleRemoveRef(ref.id)}>
                        Treure
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="row-between">
              <h3>Prompt Full de Model (Nano Banana 3)</h3>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const ok = await copyText(modelSheetPrompt);
                  onNotify(ok ? 'Prompt del full de model copiat!' : "No s'ha pogut copiar automàticament.");
                }}
              >
                Copiar prompt
              </button>
            </div>
            <pre className="prompt-box">{modelSheetPrompt}</pre>
          </section>
        </>
      )}
    </div>
  );
};
EOF

cat << 'EOF' > spritesheet-studio/src/components/PosesTab.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Character,
  KeyPose,
  NORMALIZED_SIZE,
  POSE_VIEW_LABELS,
  PoseView,
} from '../types/studio';
import { buildKeyPosePrompt } from '../lib/prompts';
import {
  copyText,
  detectImageTransparency,
  loadImage,
  readImageFileAsDataUrl,
  renderFramed512,
  shareImages,
} from '../lib/mobile';

interface Props {
  character: Character | null;
  poses: KeyPose[];
  onSavePose: (pose: KeyPose) => Promise<void>;
  onDeletePose: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

const ACTION_PRESETS = [
  "Conduint la pilota de cara, ajupit, pilota a la pala de l'estic",
  'Aturat en posició base de patinatge, genolls flexionats, estic a dues mans',
  "Preparant un xut fort amb l'estic aixecat enrere",
  'Porter en guàrdia baixa amb estic i guardes de porter',
];

export const PosesTab: React.FC<Props> = ({
  character,
  poses,
  onSavePose,
  onDeletePose,
  onNotify,
}) => {
  const [poseName, setPoseName] = useState('conduir_pilota');
  const [actionDesc, setActionDesc] = useState(ACTION_PRESETS[0]);
  const [view, setView] = useState<PoseView>('3/4_front');
  const [preferTransparent, setPreferTransparent] = useState(false);

  const [activePoseId, setActivePoseId] = useState<string | null>(null);
  const [rawDataUrl, setRawDataUrl] = useState<string | undefined>(undefined);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [baselineRatio, setBaselineRatio] = useState(0.88);
  const [hasAlpha, setHasAlpha] = useState<boolean | undefined>(undefined);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const charPoses = character ? poses.filter((p) => p.characterId === character.id) : [];

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, NORMALIZED_SIZE, NORMALIZED_SIZE);

      const tile = 32;
      for (let y = 0; y < NORMALIZED_SIZE; y += tile) {
        for (let x = 0; x < NORMALIZED_SIZE; x += tile) {
          ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#1e293b' : '#263449';
          ctx.fillRect(x, y, tile, tile);
        }
      }

      if (rawDataUrl) {
        try {
          const img = await loadImage(rawDataUrl);
          if (cancelled) return;
          const fitRatio = Math.min(NORMALIZED_SIZE / img.width, NORMALIZED_SIZE / img.height);
          const drawW = img.width * fitRatio * scale;
          const drawH = img.height * fitRatio * scale;
          const dx = (NORMALIZED_SIZE - drawW) / 2 + offsetX;
          const dy = (NORMALIZED_SIZE - drawH) / 2 + offsetY;
          ctx.drawImage(img, dx, dy, drawW, drawH);
        } catch {
          // Ignorar
        }
      }

      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(NORMALIZED_SIZE / 2, 0);
      ctx.lineTo(NORMALIZED_SIZE / 2, NORMALIZED_SIZE);
      ctx.stroke();

      const footY = Math.round(NORMALIZED_SIZE * baselineRatio);
      ctx.strokeStyle = '#facc15';
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, footY);
      ctx.lineTo(NORMALIZED_SIZE - 24, footY);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`PEUS FIXOS (${footY} px / 512)`, 28, footY - 8);
      ctx.restore();
    };

    draw();
    return () => {
      cancelled = true;
    };
  }, [rawDataUrl, scale, offsetX, offsetY, baselineRatio]);

  if (!character) {
    return (
      <section className="card muted">
        Primer crea o selecciona un jugador a la pestanya <strong>Personatges</strong>.
      </section>
    );
  }

  const prompt = buildKeyPosePrompt(character, view, actionDesc, preferTransparent);

  const handleLoadImageFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const dataUrl = await readImageFileAsDataUrl(file);
    const alpha = await detectImageTransparency(dataUrl);
    setRawDataUrl(dataUrl);
    setHasAlpha(alpha);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
    onNotify(alpha ? 'Imatge carregada (amb transparència alfa detectada).' : 'Imatge carregada (fons sòlid; es netejarà a la Fase b).');
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) await handleLoadImageFile(f);
        break;
      }
    }
  };

  const handleSaveCurrentPose = async () => {
    if (!poseName.trim()) {
      onNotify('Posa un nom curt a la pose (ex: conduir_pilota).');
      return;
    }
    let framed: string | undefined;
    if (rawDataUrl) {
      framed = await renderFramed512(rawDataUrl, { scale, offsetX, offsetY });
    }
    const pose: KeyPose = {
      id: activePoseId || crypto.randomUUID(),
      characterId: character.id,
      name: poseName.trim().toLowerCase().replace(/\s+/g, '_'),
      actionDescription: actionDesc,
      view,
      preferTransparentBg: preferTransparent,
      footBaselineRatio: baselineRatio,
      promptUsed: prompt,
      rawImageDataUrl: rawDataUrl,
      framedImageDataUrl: framed,
      hasAlphaTransparency: hasAlpha,
      createdAt: Date.now(),
    };
    await onSavePose(pose);
    setActivePoseId(pose.id);
    onNotify(`Pose clau "${pose.name}" desada en 512×512.`);
  };

  const loadSavedPose = (p: KeyPose) => {
    setActivePoseId(p.id);
    setPoseName(p.name);
    setActionDesc(p.actionDescription);
    setView(p.view);
    setPreferTransparent(p.preferTransparentBg);
    setBaselineRatio(p.footBaselineRatio);
    setRawDataUrl(p.framedImageDataUrl || p.rawImageDataUrl);
    setHasAlpha(p.hasAlphaTransparency);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  return (
    <div className="stack" onPaste={handlePaste}>
      <section className="card">
        <div className="row-between">
          <h2>2. Poses clau — {character.name}</h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setActivePoseId(null);
              setRawDataUrl(undefined);
              setHasAlpha(undefined);
            }}
          >
            + Nova pose
          </button>
        </div>

        <div className="form-grid">
          <div className="two-col">
            <label>
              Identificador pose
              <input value={poseName} onChange={(e) => setPoseName(e.target.value)} placeholder="conduir_pilota" />
            </label>
            <label>
              Vista
              <select value={view} onChange={(e) => setView(e.target.value as PoseView)}>
                {(Object.keys(POSE_VIEW_LABELS) as PoseView[]).map((v) => (
                  <option key={v} value={v}>
                    {POSE_VIEW_LABELS[v].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Descripció de l'acció
            <textarea rows={2} value={actionDesc} onChange={(e) => setActionDesc(e.target.value)} />
          </label>

          <div className="chip-scroll">
            {ACTION_PRESETS.map((preset, i) => (
              <button key={i} type="button" className="chip" onClick={() => setActionDesc(preset)}>
                {preset.slice(0, 34)}…
              </button>
            ))}
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={preferTransparent}
              onChange={(e) => setPreferTransparent(e.target.checked)}
            />
            Demanar fons transparent natiu a Nano Banana 3 (desmarcat = fons blanc #FFFFFF)
          </label>
        </div>
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Prompt Pose Base (Nano Banana 3)</h3>
          <div className="row-gap">
            {character.referenceImages.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  const res = await shareImages(
                    character.referenceImages.map((r, i) => ({ dataUrl: r.dataUrl, filename: `${character.name}_ref_${i + 1}.png` })),
                    `Referència ${character.name}`
                  );
                  if (res === 'unsupported') onNotify('Aquest navegador no suporta compartir arxius.');
                }}
              >
                Compartir ref.
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                const ok = await copyText(prompt);
                onNotify(ok ? 'Prompt de pose base copiat!' : "No s'ha pogut copiar.");
              }}
            >
              Copiar prompt
            </button>
          </div>
        </div>
        <pre className="prompt-box">{prompt}</pre>
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Enquadrament 512×512 i línia de peus</h3>
          <label className="btn btn-primary file-btn">
            Pujar pose generada
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleLoadImageFile(e.target.files?.[0])}
            />
          </label>
        </div>
        <p className="hint">
          Pots pujar una pose feta a Gemini o enganxar-la directament (<code>Ctrl+V</code>). Alinea les rodes dels patins sobre la línia groga perquè totes les poses comparteixin escala i pivot.
        </p>

        {hasAlpha !== undefined && (
          <div className={`badge ${hasAlpha ? 'badge-ok' : 'badge-warn'}`}>
            {hasAlpha ? 'Transparència alfa nativa detectada' : 'Fons sòlid detectat (es netejarà automàticament a la Fase b)'}
          </div>
        )}

        <div className="canvas-wrap">
          <canvas ref={previewCanvasRef} width={NORMALIZED_SIZE} height={NORMALIZED_SIZE} className="preview-canvas" />
        </div>

        <div className="sliders-grid">
          <label>
            Escala ({Math.round(scale * 100)}%)
            <input type="range" min="0.5" max="1.6" step="0.01" value={scale} onChange={(e) => setScale(Number(e.target.value))} />
          </label>
          <label>
            Posició Y ({offsetY} px)
            <input type="range" min="-150" max="150" step="1" value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} />
          </label>
          <label>
            Posició X ({offsetX} px)
            <input type="range" min="-150" max="150" step="1" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} />
          </label>
          <label>
            Línia de peus ({Math.round(baselineRatio * 100)}%)
            <input type="range" min="0.75" max="0.95" step="0.01" value={baselineRatio} onChange={(e) => setBaselineRatio(Number(e.target.value))} />
          </label>
        </div>

        <div className="row-gap">
          <button type="button" className="btn btn-primary" onClick={handleSaveCurrentPose}>
            Desar pose clau 512×512
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setScale(1);
              setOffsetX(0);
              setOffsetY(0);
            }}
          >
            Centrar
          </button>
        </div>
      </section>

      {charPoses.length > 0 && (
        <section className="card">
          <h3>Poses clau desades ({charPoses.length})</h3>
          <div className="thumb-grid">
            {charPoses.map((p) => (
              <div key={p.id} className="thumb-card">
                {p.framedImageDataUrl ? (
                  <img src={p.framedImageDataUrl} alt={p.name} onClick={() => loadSavedPose(p)} />
                ) : (
                  <div className="no-img" onClick={() => loadSavedPose(p)}>Sense imatge</div>
                )}
                <div className="thumb-meta">
                  <button type="button" className="link-plain" onClick={() => loadSavedPose(p)}>
                    {p.name}
                  </button>
                  <button
                    type="button"
                    className="link-danger"
                    onClick={async () => {
                      await onDeletePose(p.id);
                      onNotify('Pose eliminada.');
                    }}
                  >
                    Treure
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
EOF

cat << 'EOF' > spritesheet-studio/src/App.tsx
import React, { useEffect, useState } from 'react';
import { Character, KeyPose } from './types/studio';
import {
  exportBackup,
  importBackup,
  listCharacters,
  listPoses,
  removeCharacter,
  removePose,
  saveCharacter,
  savePose,
} from './lib/db';
import { CharactersTab } from './components/CharactersTab';
import { PosesTab } from './components/PosesTab';

type Tab = 'characters' | 'poses' | 'cycles' | 'review' | 'export';

export const App: React.FC = () => {
  const [tab, setTab] = useState<Tab>('characters');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [poses, setPoses] = useState<KeyPose[]>([]);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  useEffect(() => {
    (async () => {
      const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
      setCharacters(chars);
      setPoses(allPoses);
      if (chars.length > 0) setSelectedCharId(chars[0].id);
    })();
  }, []);

  const selectedCharacter = characters.find((c) => c.id === selectedCharId) || null;

  const handleSaveCharacter = async (c: Character) => {
    await saveCharacter(c);
    setCharacters(await listCharacters());
  };

  const handleDeleteCharacter = async (id: string) => {
    await removeCharacter(id);
    const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
    setCharacters(chars);
    setPoses(allPoses);
    setSelectedCharId(chars[0]?.id ?? null);
  };

  const handleSavePose = async (p: KeyPose) => {
    await savePose(p);
    setPoses(await listPoses());
  };

  const handleDeletePose = async (id: string) => {
    await removePose(id);
    setPoses(await listPoses());
  };

  const handleExportJson = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsubasa-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Còpia local exportada.');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(JSON.parse(text));
      const [chars, allPoses] = await Promise.all([listCharacters(), listPoses()]);
      setCharacters(chars);
      setPoses(allPoses);
      if (!selectedCharId && chars.length > 0) setSelectedCharId(chars[0].id);
      notify('Còpia restaurada correctament!');
    } catch {
      notify("No s'ha pogut llegir el fitxer de còpia.");
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>Tsubasa SpriteStudio</h1>
          <span className="sub">Nano Banana 3 · 512×512 · Phaser 4</span>
        </div>
        <div className="row-gap">
          <button type="button" className="btn-mini" onClick={handleExportJson}>
            Backup
          </button>
          <label className="btn-mini file-btn">
            Restaurar
            <input type="file" accept="application/json" hidden onChange={(e) => handleImportJson(e.target.files?.[0])} />
          </label>
        </div>
      </header>

      {toast && <div className="toast">{toast}</div>}

      <main className="main-content">
        {tab === 'characters' && (
          <CharactersTab
            characters={characters}
            selectedId={selectedCharId}
            onSelect={setSelectedCharId}
            onSave={handleSaveCharacter}
            onDelete={handleDeleteCharacter}
            onNotify={notify}
          />
        )}

        {tab === 'poses' && (
          <PosesTab
            character={selectedCharacter}
            poses={poses}
            onSavePose={handleSavePose}
            onDeletePose={handleDeletePose}
            onNotify={notify}
          />
        )}

        {(tab === 'cycles' || tab === 'review' || tab === 'export') && (
          <section className="card muted">
            <h3>Pròxima fase</h3>
            <p>
              {tab === 'cycles' && "Fase (b): Cicles d'animació, prompt d'edició estricta, alineació OpenCV ORB+RANSAC i neteja de fons."}
              {tab === 'review' && 'Fase (c): Previsualització 5-8 fps, pell de ceba, mida 60 px vs cinemàtica, silueta i mapa de diferències.'}
              {tab === 'export' && 'Fase (d): Full de sprites 512×512 PNG + atles JSON per a Phaser 4 + GIF.'}
            </p>
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button type="button" className={tab === 'characters' ? 'active' : ''} onClick={() => setTab('characters')}>
          Personatges
        </button>
        <button type="button" className={tab === 'poses' ? 'active' : ''} onClick={() => setTab('poses')}>
          Poses clau
        </button>
        <button type="button" className={tab === 'cycles' ? 'active' : ''} onClick={() => setTab('cycles')}>
          Cicles (b)
        </button>
        <button type="button" className={tab === 'review' ? 'active' : ''} onClick={() => setTab('review')}>
          Revisió (c)
        </button>
        <button type="button" className={tab === 'export' ? 'active' : ''} onClick={() => setTab('export')}>
          Export (d)
        </button>
      </nav>
    </div>
  );
};

export default App;
EOF

cat << 'EOF' > spritesheet-studio/src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
EOF

cat << 'EOF' > spritesheet-studio/src/styles.css
:root {
  --bg: #0d1321;
  --surface: #161f33;
  --surface-2: #1f2b45;
  --border: #2c3d61;
  --text: #f1f5f9;
  --muted: #94a3b8;
  --accent: #38bdf8;
  --gold: #facc15;
  --danger: #f87171;
  --ok: #34d399;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  -webkit-tap-highlight-color: transparent;
}
.app-shell { min-height: 100dvh; max-width: 820px; margin: 0 auto; padding-bottom: 76px; }
.topbar {
  position: sticky; top: 0; z-index: 10;
  background: rgba(13, 19, 33, 0.94); backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border); padding: 12px 14px;
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
}
.topbar h1 { margin: 0; font-size: 1.05rem; }
.sub { font-size: 0.75rem; color: var(--accent); }
.main-content { padding: 12px; }
.stack { display: flex; flex-direction: column; gap: 12px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px; }
.card h2, .card h3 { margin: 0 0 8px 0; font-size: 1rem; }
.muted { color: var(--muted); }
.hint { font-size: 0.82rem; color: var(--muted); margin: 4px 0 10px; }
.row-between { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.row-gap, .row-wrap { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.form-grid { display: flex; flex-direction: column; gap: 10px; }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.color-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; color: var(--muted); }
input, textarea, select {
  width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border);
  background: var(--surface-2); color: var(--text); font: inherit;
}
input[type='color'] { height: 42px; padding: 4px; cursor: pointer; }
.checkbox-row { flex-direction: row; align-items: center; gap: 8px; color: var(--text); }
.checkbox-row input { width: 20px; height: 20px; }
.btn, .btn-mini {
  border: none; border-radius: 10px; padding: 10px 14px; font: inherit; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; min-height: 42px;
}
.btn-mini { min-height: 32px; padding: 6px 10px; font-size: 0.78rem; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
.btn-primary { background: var(--accent); color: #082f49; }
.btn-secondary { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
.btn-danger { background: rgba(248, 113, 113, 0.16); color: var(--danger); border: 1px solid rgba(248, 113, 113, 0.4); }
.chip-scroll { display: flex; gap: 8px; overflow-x: auto; padding: 4px 0; }
.chip {
  white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px;
  border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font-size: 0.82rem; cursor: pointer;
}
.chip-active { border-color: var(--accent); background: rgba(56, 189, 248, 0.18); }
.dot { width: 10px; height: 10px; border-radius: 50%; }
.summary-box p { margin: 6px 0; font-size: 0.88rem; line-height: 1.4; }
.prompt-box {
  background: #090e1a; border: 1px solid var(--border); border-radius: 10px; padding: 10px;
  font-size: 0.78rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word; max-height: 260px; overflow-y: auto; margin: 8px 0 0;
}
.thumb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin-top: 10px; }
.thumb-card { background: var(--surface-2); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
.thumb-card img { width: 100%; aspect-ratio: 1; object-fit: contain; background: #fff; display: block; }
.no-img { aspect-ratio: 1; display: grid; place-items: center; font-size: 0.75rem; color: var(--muted); }
.thumb-meta { display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; font-size: 0.75rem; }
.link-danger, .link-plain { background: none; border: none; padding: 0; font: inherit; cursor: pointer; }
.link-danger { color: var(--danger); }
.link-plain { color: var(--text); font-weight: 600; }
.canvas-wrap { display: flex; justify-content: center; margin: 10px 0; }
.preview-canvas { width: 100%; max-width: 360px; aspect-ratio: 1; border-radius: 12px; border: 2px solid var(--border); }
.sliders-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
.badge { display: inline-block; padding: 5px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
.badge-ok { background: rgba(52, 211, 153, 0.16); color: var(--ok); }
.badge-warn { background: rgba(250, 204, 21, 0.16); color: var(--gold); }
.toast {
  position: fixed; top: 64px; left: 50%; transform: translateX(-50%); z-index: 30;
  background: #0f172a; border: 1px solid var(--accent); color: var(--text); padding: 10px 16px;
  border-radius: 999px; font-size: 0.85rem; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}
.bottom-nav {
  position: fixed; bottom: 0; left: 50%; transform: translateX(-50%); width: 100%; max-width: 820px;
  background: rgba(13, 19, 33, 0.96); backdrop-filter: blur(8px); border-top: 1px solid var(--border);
  display: grid; grid-template-columns: repeat(5, 1fr);
}
.bottom-nav button { background: none; border: none; color: var(--muted); padding: 12px 4px; font-size: 0.72rem; font-weight: 600; cursor: pointer; }
.bottom-nav button.active { color: var(--accent); border-top: 2px solid var(--accent); }
EOF

cd spritesheet-studio && npm install && npm run build && cd ..
