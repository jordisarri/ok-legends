export const NORMALIZED_SIZE = 512;
export interface ImageModelOption {
  id: string;
  label: string;
}

/**
 * Gemini image models ("Nano Banana"), as listed in the Gemini API docs (ai.google.dev).
 * Suggestions only: the user can type any other model ID in the app.
 */
export const IMAGE_MODELS: ImageModelOption[] = [
  { id: 'gemini-nano-banana-3', label: 'Nano Banana 3' },
  { id: 'gemini-3.1-flash-image', label: 'Nano Banana 2' },
  { id: 'gemini-3-pro-image', label: 'Nano Banana Pro' },
];

export const DEFAULT_IMAGE_MODEL = IMAGE_MODELS[0].id;

/** Human label for a model ID, or the raw ID when it is not a known one. */
export function imageModelLabel(id: string): string {
  return IMAGE_MODELS.find((m) => m.id === id)?.label ?? id;
}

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
