// Art propi de l'Alpicat (assets/art/alpicat/export, generat amb spritesheet-studio): cada jugador té la seva cara, el seu cos i
// l'equipació vermella i negra ja pintada. Es fa servir a la vista de joc (no a les cinemàtiques, que tenen animacions pròpies) quan
// l'equip porta la primera equipació per defecte; si l'usuari canvia els colors, es torna a l'art recolorable.
import * as Phaser from 'phaser';
import { KITS } from '../data/equipament';
import { triaFotograma, texturaFotograma, puntaFotograma, registraPuntes } from './ArtNou';

/** Atles exportats: `<id>.png` + `<id>.json` (JSON hash amb pivot als peus i `anchors.punta`). */
// També La Tempesta a cara descoberta (assets/art/tempesta/export): equipació negra pintada, un atles per jugador (camp `art` de data/equips.json).
const PNGS = import.meta.glob(['../../assets/art/alpicat/export/*.png', '../../assets/art/tempesta/export/*.png', '../../assets/art/llista/export/*.png'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const JSONS = import.meta.glob(['../../assets/art/alpicat/export/*.json', '../../assets/art/tempesta/export/*.json', '../../assets/art/llista/export/*.json'], { eager: true, import: 'default' }) as Record<string, any>;

/** Atles de cada jugador (per id: arnau, pol, teo, kenneth, adam; ciclo, llamp, tro, boira, gebre). */
const ATLES: Record<string, { png: string; json: any }> = {};
for (const [cami, url] of Object.entries(PNGS)) {
  const id = (cami.split('/').pop() as string).replace('.png', ''), json = JSONS[cami.replace('.png', '.json')];
  if (json?.frames) { ATLES[id] = { png: url, json }; registraPuntes(id, json.frames); }
}

/** Carrega els atles (BootScene.preload, via carregaImatges). */
export function carregaAlpicat(loader: Phaser.Loader.LoaderPlugin): void {
  for (const [id, a] of Object.entries(ATLES)) loader.atlas(`alp_${id}`, a.png, a.json);
}

/** Id de l'art de l'Alpicat d'un jugador, o null si no en té (o no és el moment de fer-lo servir). */
function quiAlpicat(p: any, kit: any): string | null {
  if (p?.art) return ATLES[p.art] ? p.art : null;   // un jugador amb art propi (La Tempesta), sigui de l'equip que sigui
  if (!p || p.team !== 0) return null;
  if ((kit?.shirt ?? '').toLowerCase() !== KITS.home.shirt) return null;   // l'art porta l'equipació titular pintada: amb altres colors, l'art recolorable
  const id = String(p.name ?? '').toLowerCase();
  return ATLES[id] ? id : null;
}

/** Fotograma de l'atles per a una pose, o null. */
function fotograma(id: string, p: any, pose: string): string | null {
  return triaFotograma(id, ATLES[id].json.frames, pose, !!p.keeper);
}

/** Textura d'un jugador de l'Alpicat en una pose, o null si s'ha de dibuixar amb l'art de sempre. */
export function texturaAlpicat(scene: Phaser.Scene, p: any, kit: any, pose: string): string | null {
  const id = quiAlpicat(p, kit); if (!id) return null;
  const nom = fotograma(id, p, pose); if (!nom || !scene.textures.exists(`alp_${id}`)) return null;
  return texturaFotograma(scene, `alp_${id}`, ATLES[id].json.frames[nom], `alpf_${nom}`);
}

/** Punta de l'estic (on va la pilota) d'un jugador de l'Alpicat, com `puntaEstic`; null si no fa servir aquest art. */
export function puntaAlpicat(p: any, kit: any, pose: string, cara = 1): { x: number; y: number } | null {
  const id = quiAlpicat(p, kit); if (!id) return null;
  const nom = fotograma(id, p, pose);
  return nom ? puntaFotograma(ATLES[id].json.frames[nom], cara) : null;
}
