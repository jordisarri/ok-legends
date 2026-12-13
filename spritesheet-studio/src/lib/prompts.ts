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
    `[CHARACTER MODEL SHEET]`,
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
    `[KEY POSE 512x512 BASE FRAME]`,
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
