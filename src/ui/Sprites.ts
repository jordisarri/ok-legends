// Imatges PNG del joc que no són jugadors: fons del pavelló, porteries i xarxa (assets/art/manga), efectes, àrbitre i comentarista.
// Els jugadors són l'art nou (ArtNou.ts, ArtAlpicat.ts, ArtComodins.ts) i les cares dels primers plans, els retrats (ArtRetrats.ts).
// L'art antic dels jugadors (poses manga, caps, cares genèriques) és a arxiu/art-antic i no entra al joc.
// Els PNG de 512 x 512 duen els peus a la línia base (92%) i el dibuix centrat; el joc els tracta com a quadres de 56 x 56 unitats lògiques.
import * as Phaser from 'phaser';
import { puntaMitjana } from './ArtNou';
import { texturaRetrat } from './ArtRetrats';

/** URL de cada PNG: «porteria_34», «fons_pavello»... (Vite els resol i els empaqueta). */
const FITXERS = import.meta.glob('../../assets/art/manga/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const IMATGES: Record<string, string> = {};
for (const [cami, url] of Object.entries(FITXERS)) { const nom = (cami.split('/').pop() as string).replace('.png', ''); IMATGES[cami.includes('/fons/') ? 'fons_' + nom : nom] = url; }

/** Mida lògica d'un quadre PNG i píxels de PNG per unitat lògica. */
export const QUADRE = 56, PX = 512 / QUADRE;
/** Línia base dels peus dins del quadre (fracció de l'alçada). */
export const BASE = 0.92;

/** Desplaçament de la pilota respecte a l'origen del sprite (peus, centre), en unitats lògiques; `cara` +1 mira a la dreta. */
export function puntaEstic(pose: string, cara = 1): { x: number; y: number } {
  return puntaMitjana(pose, cara) ?? { x: 22 * cara, y: -1.5 };   // la punta mesurada a l'art nou; sense, davant dels patins
}

/** Fulls de parla (8 quadres de 128 px) del comentarista i l'àrbitre: bust en estil manga amb la boca que s'obre i es tanca. */
const FULLS_PARLA = import.meta.glob('../../assets/art/narrador/*_parla.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Poses de primer pla de l'àrbitre (assets/art/arbitre/<nom>.png): `arbitre_<nom>`. */
const FITXERS_ARBITRE = import.meta.glob('../../assets/art/arbitre/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Efectes de primer pla (assets/art/efectes/<nom>.png): `efecte_<nom>`. */
const FITXERS_EFECTES = import.meta.glob('../../assets/art/efectes/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const nomFitxer = (cami: string, treu = '.png'): string => (cami.split('/').pop() as string).replace(treu, '');

/** Cara d'un jugador en un primer pla: el retrat de l'art nou (`nom` de `nomRetrat`), o null si no en té. */
export function texturaExpressio(scene: Phaser.Scene, nom: string, kit: { shirt: string; shorts: string; sock: string; keeper: string }): string | null {
  return nom.startsWith('retrat:') ? texturaRetrat(scene, nom, kit) : null;
}
/** Afegeix al carregador de Phaser tots els PNG (es crida a BootScene.preload). */
export function carregaImatges(loader: Phaser.Loader.LoaderPlugin): void {
  for (const [cami, url] of Object.entries(FITXERS_EFECTES)) loader.image('efecte_' + nomFitxer(cami), url);
  for (const [cami, url] of Object.entries(FITXERS_ARBITRE)) loader.image('arbitre_' + nomFitxer(cami), url);
  for (const [cami, url] of Object.entries(FULLS_PARLA)) loader.spritesheet('parla_' + nomFitxer(cami, '_parla.png'), url, { frameWidth: 128, frameHeight: 128 });
  for (const [nom, url] of Object.entries(IMATGES)) loader.image('png_' + nom, url);
}

/** Píxels de textura per unitat lògica d'una textura (els PNG i els vectors en tenen de diferents). */
export function pxPerUnitat(scene: Phaser.Scene, clau: string, perDefecte: number): number { return ((scene.textures.get(clau) as any)?.customData?.u as number) ?? perDefecte; }

/** Textura (sense recolorar) d'un fons PNG ja carregat, o null. */
export function fonsPng(scene: Phaser.Scene, nom: string): HTMLImageElement | null {
  const clau = 'png_fons_' + nom; return scene.textures.exists(clau) ? (scene.textures.get(clau).getSourceImage() as HTMLImageElement) : null;
}

/** Posa l'origen i l'escala d'un sprite solt (portada, menú) segons la textura. `escala` és el factor sobre la mida lògica. */
export function ajustaSprite(scene: Phaser.Scene, spr: Phaser.GameObjects.Image, clau: string, escala: number, tex: number): void {
  const cd = ((scene.textures.get(clau) as any).customData || {}) as { u?: number; ox?: number; oy?: number };
  spr.setOrigin(cd.ox ?? 0.42, cd.oy ?? 0.93).setScale(escala / (cd.u ?? tex));
}

/** Dóna a les textures PNG sense recolorar (porteries, xarxa) les dades d'escala i origen (cridar un cop carregades, a BootScene.create). */
export function preparaTextures(scene: Phaser.Scene): void {
  for (const nom of Object.keys(IMATGES)) { if (nom.startsWith('fons_')) continue; const t = scene.textures.get('png_' + nom) as any; if (t && t.key !== '__MISSING') t.customData = { u: 512 / QUADRE, ox: 0.5, oy: BASE }; }
}
