import { ALL_PARTS, PartId } from './imaging/types';

export type { PartId };
export { ALL_PARTS };

export const PART_LABELS: Record<PartId, string> = {
  head: 'Cap',
  torso: 'Tronc',
  arms: 'Braços',
  legs: 'Cames',
  stick: 'Estic',
  ball: 'Pilota',
};

/** Com es nomena la part a la frase "Keep EVERYTHING … pixel-identical" i "Change ONLY …". */
const PART_NAME_EN: Record<PartId, string> = {
  head: 'the head',
  torso: 'the torso',
  arms: 'the arms',
  legs: 'the legs',
  stick: 'the stick',
  ball: 'the ball',
};

/** Què inclou cada part a la frase "same head, face, hair, jersey…". */
const PART_DETAIL_EN: Record<PartId, string> = {
  head: 'head, face, hair',
  torso: 'jersey, shorts with the number',
  arms: 'arms, gloves',
  legs: 'legs, knee pads, skates',
  stick: 'the stick',
  ball: 'the ball',
};

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Les parts en l'ordre fix del cos, no en l'ordre en què l'usuari les ha tocat. */
export function sortParts(parts: PartId[]): PartId[] {
  return ALL_PARTS.filter((p) => parts.includes(p));
}

export interface EditPromptInput {
  fixedParts: PartId[];
  changeParts: PartId[];
  newState: string;
}

/**
 * Prompt d'edició d'un fotograma derivat. Segueix la plantilla acordada:
 * "Edit this image. Keep EVERYTHING [part fixa] pixel-identical: same …, in the exact same position,
 *  size and framing. Change ONLY [part que canvia] to [nou estat]. Same art style, same line weight
 *  and colors, plain white background."
 */
export function buildEditPrompt({ fixedParts, changeParts, newState }: EditPromptInput): string {
  const fixed = sortParts(fixedParts);
  const change = sortParts(changeParts);
  const state = newState.trim().replace(/[.\s]+$/, '');
  const keep = fixed.length
    ? `Keep EVERYTHING ${joinList(fixed.map((p) => PART_NAME_EN[p]))} pixel-identical: same ${joinList(fixed.map((p) => PART_DETAIL_EN[p]))}, in the exact same position, size and framing.`
    : `Keep the character's identity, face, hair, kit, number, proportions and framing identical.`;
  const changing = change.length ? joinList(change.map((p) => PART_NAME_EN[p])) : 'the character';
  return `Edit this image. ${keep} Change ONLY ${changing} to ${state}. Same art style, same line weight and colors, plain white background.`;
}

const BODY_PART = '(leg|legs|arm|arms|hand|hands|foot|feet|skate|skates|glove|gloves|shoulder|knee|elbow|cama|cames|bra[çc]|mà|peu|peus|pat[ií]|patins|guant|guants|espatlla|genoll|colze)';
const SIDE_WORD = '(left|right|esquerr[ae]|dret[a]?)';
const BODY_SIDE_RE = new RegExp(`\\b${SIDE_WORD}\\s+${BODY_PART}\\b|\\b${BODY_PART}\\s+(?:on the\\s+)?${SIDE_WORD}\\b`, 'gi');
const IMAGE_SIDE_RE = /(of the (picture|image)|de la (imatge|fotografia)|in the (picture|image))/i;

/**
 * Els models d'imatge s'equivoquen molt amb l'esquerra i la dreta del COS. Cal descriure-ho com a
 * costat de la IMATGE ("the leg on the RIGHT side of the picture"). Torna els avisos de cada
 * expressió que parla del costat del cos sense dir "of the picture".
 */
export function bodySideWarnings(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(BODY_SIDE_RE)) {
    const after = text.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 32);
    if (IMAGE_SIDE_RE.test(after)) continue;
    out.push(`«${m[0]}» parla del costat del cos. Escriu-ho com a costat de la imatge: "the leg on the RIGHT side of the picture".`);
  }
  return out;
}

export function sideSnippet(part: 'leg' | 'arm' | 'hand' | 'skate' | 'glove' | 'foot', side: 'LEFT' | 'RIGHT'): string {
  return `the ${part} on the ${side} side of the picture`;
}

export interface FrameTemplate {
  letter: 'B' | 'C';
  label: string;
  fixedParts: PartId[];
  changeParts: PartId[];
  newState: string;
}

export interface CycleTemplate {
  id: string;
  name: string;
  /** Part del nom de fitxer: [personatge]_[accio]_[A|B|C].png */
  action: string;
  description: string;
  baseLabel: string;
  frames: FrameTemplate[];
  fps: number;
  loop: boolean;
  /** Total de fotogrames de la plantilla (base inclosa), tal com els descriu el disseny. */
  total: number;
}

const BODY_FIXED: PartId[] = ['head', 'torso', 'arms', 'stick', 'ball'];

export const CYCLE_TEMPLATES: CycleTemplate[] = [
  {
    id: 'patinar',
    name: 'Patinar',
    action: 'patinar',
    description: '2 fotogrames · cos fix, cames alternes',
    baseLabel: 'Cames A',
    total: 2,
    fps: 6,
    loop: true,
    frames: [
      {
        letter: 'B',
        label: 'Cames alternes',
        fixedParts: BODY_FIXED,
        changeParts: ['legs'],
        newState:
          'the alternate stride: the leg on the LEFT side of the picture now pushes back and the leg on the RIGHT side of the picture now glides forward, knees slightly bent, both skates on the ground',
      },
    ],
  },
  {
    id: 'passar',
    name: 'Passar',
    action: 'passar',
    description: '2 fotogrames · preparació i cop',
    baseLabel: 'Preparació',
    total: 2,
    fps: 6,
    loop: false,
    frames: [
      {
        letter: 'B',
        label: 'Cop',
        fixedParts: ['head', 'legs'],
        changeParts: ['torso', 'arms', 'stick', 'ball'],
        newState:
          'the pass: the stick sweeps forward through the ball, arms extended, the ball just leaving the blade toward the RIGHT side of the picture',
      },
    ],
  },
  {
    id: 'xutar',
    name: 'Xutar',
    action: 'xutar',
    description: '3 fotogrames · carregar, cop i seguiment',
    baseLabel: 'Carregar',
    total: 3,
    fps: 8,
    loop: false,
    frames: [
      {
        letter: 'B',
        label: 'Cop',
        fixedParts: ['head', 'legs'],
        changeParts: ['torso', 'arms', 'stick', 'ball'],
        newState:
          'the moment of impact: the stick hits the ball hard, arms extended forward, the ball just leaving the blade toward the RIGHT side of the picture',
      },
      {
        letter: 'C',
        label: 'Seguiment',
        fixedParts: ['head', 'legs'],
        changeParts: ['torso', 'arms', 'stick', 'ball'],
        newState:
          'the follow-through: the stick finishes high over the shoulder, the torso rotated, the ball already far away toward the RIGHT side of the picture',
      },
    ],
  },
  {
    id: 'entrar',
    name: 'Entrar',
    action: 'entrar',
    description: '1 fotograma · entrada al rival',
    baseLabel: 'Entrada',
    total: 1,
    fps: 6,
    loop: false,
    frames: [],
  },
  {
    id: 'caure',
    name: 'Caure',
    action: 'caure',
    description: '1 fotograma · caiguda',
    baseLabel: 'Caiguda',
    total: 1,
    fps: 6,
    loop: false,
    frames: [],
  },
  {
    id: 'celebrar',
    name: 'Celebrar',
    action: 'celebrar',
    description: '1 o 2 fotogrames · gol',
    baseLabel: 'Celebració',
    total: 2,
    fps: 5,
    loop: true,
    frames: [
      {
        letter: 'B',
        label: 'Braços amunt',
        fixedParts: ['head', 'torso', 'legs'],
        changeParts: ['arms', 'stick'],
        newState: 'both arms raised high above the head in celebration, fists clenched, the stick held up in one hand',
      },
    ],
  },
  {
    id: 'porter',
    name: 'Parada del porter',
    action: 'parada',
    description: '2 fotogrames · guàrdia i estirada',
    baseLabel: 'Guàrdia',
    total: 2,
    fps: 8,
    loop: false,
    frames: [
      {
        letter: 'B',
        label: 'Estirada',
        fixedParts: ['head'],
        changeParts: ['torso', 'arms', 'legs', 'stick'],
        newState:
          'the save: diving sideways toward the RIGHT side of the picture, body stretched out, the glove on the RIGHT side of the picture reaching to block the ball, the stick extended',
      },
    ],
  },
];

export function getTemplate(id: string): CycleTemplate | undefined {
  return CYCLE_TEMPLATES.find((t) => t.id === id);
}

export function frameFileName(character: string, action: string, letter: 'A' | 'B' | 'C'): string {
  const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${slug(character) || 'personatge'}_${slug(action) || 'accio'}_${letter}.png`;
}
