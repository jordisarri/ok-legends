// El visor superior és una càmera de Phaser amb el seu propi rectangle a la pantalla: mira una zona
// llunyana del món (x >= 1000) on viu el seu contingut, així la càmera el retalla sola. La classe
// guarda els objectes del visor (sprites, textos) amb identificador estable i els reaprofita.
import * as Phaser from 'phaser';
import { COL, TOP_H, W, Z, estilText, posaCamera } from './Estil';
import { TEX } from './VectorArt';
import { pxPerUnitat } from './Sprites';
import { FK } from './Fons';

export type FonsTipus = 'pista' | 'linies' | 'color';
/** Marge extra dels fons a cada costat perquè una càmera girada o ampliada mai ensenyi vores buides. */
export const PAD = 260;
/** Càmera de la vista: gir (graus), ampliació i desplaçament del punt de mira respecte al centre. */
export interface Cam { roll: number; zoom: number; dx: number; dy: number }

export class PanelSlot {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  readonly ox: number;
  w = W; h = TOP_H;
  readonly gBack: Phaser.GameObjects.Graphics;
  readonly gFront: Phaser.GameObjects.Graphics;
  private objs = new Map<string, any>();
  private fonsObj: Record<string, any>;
  private cr: Cam = { roll: 0, zoom: 1, dx: 0, dy: 0 };

  constructor(private scene: Phaser.Scene, idx: number) {
    this.ox = 1000 + idx * 400;
    this.cam = scene.cameras.add(0, 0, 10, 10);
    this.cam.setBackgroundColor(0x000000);
    this.gBack = scene.add.graphics().setDepth(-40);
    this.gFront = scene.add.graphics().setDepth(100);
    const o = this.ox, mk = (clau: string, y: number, h: number, z: number) => scene.add.tileSprite(o - PAD, y, W + 2 * PAD, h, clau).setOrigin(0).setDepth(z).setTileScale(1 / FK, 1 / FK);
    // els fons s'estenen PAD píxels a cada costat (i amunt/avall) per poder girar i ampliar la càmera
    this.fonsObj = { linies: mk('fons_linies', -PAD, TOP_H + 2 * PAD, -95), paret: mk('fons_paret', -PAD, 130 + PAD, -90), tanca: mk('fons_tanca', 130, 56, -89), terra: mk('fons_terra', 186, 190 + PAD, -88) };
    this.fonsObj.paret.tilePositionY = ((PAD % 130)) * FK;
    this.rect(0, 0, W, TOP_H);
  }

  /** Col·loca i mida el quadre a la pantalla (coordenades lògiques). */
  rect(x: number, y: number, w: number, h: number): void { this.w = w; this.h = h; posaCamera(this.cam, x, y, w, h, this.ox, 0); }
  /**
   * Càmera d'aquest fotograma: gir `roll` (graus), ampliació `zoom` i punt de mira (`dx`, `dy` respecte al centre).
   * Es torna a posar al neutre a cada `comenca()`, així cada escena declara la seva perspectiva.
   */
  camera(o: Partial<Cam>): void { this.cr = { roll: o.roll ?? 0, zoom: o.zoom ?? 1, dx: o.dx ?? 0, dy: o.dy ?? 0 }; }
  /** Aplica la càmera i la petita sacsejada (dx, dy) del fotograma. */
  mou(dx: number, dy: number): void {
    const c = this.cr;
    this.cam.setZoom(Z * c.zoom); this.cam.setRotation(c.roll * Math.PI / 180);
    this.cam.setScroll(this.ox + this.w / 2 + c.dx + dx - this.w * Z / 2, this.h / 2 + c.dy + dy - this.h * Z / 2);
  }

  comenca(): void {
    this.cr = { roll: 0, zoom: 1, dx: 0, dy: 0 };
    for (const o of this.objs.values()) o.setVisible(false);
    for (const k in this.fonsObj) this.fonsObj[k].setVisible(false);
    this.gBack.clear(); this.gFront.clear();
  }

  /** Fons: pavelló amb pista (per defecte), línies de velocitat (només xuts especials) o color pla. */
  fons(tipus: FonsTipus, p: { scroll?: number; color?: number } = {}): void {
    const F = this.fonsObj;
    if (tipus === 'pista') {
      F.paret.setVisible(true); F.tanca.setVisible(true); F.terra.setVisible(true);
      const s = p.scroll || 0; F.paret.tilePositionX = (s * 0.2 - PAD) * FK; F.tanca.tilePositionX = (s * 0.6 - PAD) * FK; F.terra.tilePositionX = (s - PAD) * FK;
    } else if (tipus === 'linies') { F.linies.setVisible(true); F.linies.tilePositionX = ((p.scroll || 0) - PAD) * FK; }
    else { this.gBack.fillStyle(p.color ?? 0x0a0f2c, 1); this.gBack.fillRect(this.ox - PAD, -PAD, this.w + 2 * PAD, this.h + 2 * PAD); }
  }

  /** Sprite amb identificador estable; `s` és el factor sobre la mida lògica (les textures van a TEX vegades). */
  sprite(id: string, clau: string, frame: number | undefined, x: number, y: number, o: any = {}): any {
    let s = this.objs.get(id);
    if (!s) { s = this.scene.add.sprite(0, 0, clau, frame); this.objs.set(id, s); }
    s.setTexture(clau, frame); s.setVisible(true);
    s.setPosition(this.ox + x, y);
    s.setOrigin(o.ox ?? 0.42, o.oy ?? 0.93);
    const u = pxPerUnitat(this.scene, clau, TEX), k = (o.sx ?? o.s ?? 1) / u;
    s.setScale((o.flip ? -1 : 1) * k, (o.sy ?? o.s ?? 1) / u);
    s.setAngle(o.angle ?? 0); s.setAlpha(o.alpha ?? 1); s.setDepth(o.z ?? 10);
    return s;
  }
  text(id: string, s: string, x: number, y: number, mida: number, color: string = COL.blanc, o: any = {}): any {
    let t = this.objs.get(id);
    if (!t) { t = this.scene.add.text(0, 0, '', estilText(mida, color)); this.objs.set(id, t); }
    t.setStyle(estilText(mida, color, o.estil || {})); t.setText(s); t.setVisible(true);
    t.setOrigin(o.ox ?? 0.5, o.oy ?? 0.5); t.setPosition(this.ox + x, y);
    t.setDepth(o.z ?? 200); t.setAngle(o.angle ?? 0); t.setScale(o.s ?? 1); t.setAlpha(o.alpha ?? 1);
    return t;
  }
}
