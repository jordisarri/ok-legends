// El visor superior és una càmera de Phaser amb el seu propi rectangle a la pantalla: mira una zona
// llunyana del món (x >= 1000) on viu el seu contingut, així la càmera el retalla sola. La classe
// guarda els objectes del visor (sprites, textos) amb identificador estable i els reaprofita.
import * as Phaser from 'phaser';
import { COL, TOP_H, W, estilText, posaCamera } from './Estil';
import { TEX } from './VectorArt';
import { FK } from './Fons';

export type FonsTipus = 'pista' | 'linies' | 'color';

export class PanelSlot {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  readonly ox: number;
  w = W; h = TOP_H;
  readonly gBack: Phaser.GameObjects.Graphics;
  readonly gFront: Phaser.GameObjects.Graphics;
  private objs = new Map<string, any>();
  private fonsObj: Record<string, any>;

  constructor(private scene: Phaser.Scene, idx: number) {
    this.ox = 1000 + idx * 400;
    this.cam = scene.cameras.add(0, 0, 10, 10);
    this.cam.setBackgroundColor(0x000000);
    this.gBack = scene.add.graphics().setDepth(-40);
    this.gFront = scene.add.graphics().setDepth(100);
    const o = this.ox, mk = (clau: string, y: number, h: number, z: number) => scene.add.tileSprite(o, y, W, h, clau).setOrigin(0).setDepth(z).setTileScale(1 / FK, 1 / FK);
    this.fonsObj = { linies: mk('fons_linies', 0, TOP_H, -95), paret: mk('fons_paret', 0, 130, -90), tanca: mk('fons_tanca', 130, 56, -89), terra: mk('fons_terra', 186, 190, -88) };
    this.rect(0, 0, W, TOP_H);
  }

  /** Col·loca i mida el quadre a la pantalla (coordenades lògiques). */
  rect(x: number, y: number, w: number, h: number): void { this.w = w; this.h = h; posaCamera(this.cam, x, y, w, h, this.ox, 0); }
  /** Moviment de càmera (petita sacsejada). */
  mou(dx: number, dy: number): void { this.cam.setScroll(this.ox + dx - this.w / 2, dy - this.h / 2); }

  comenca(): void {
    for (const o of this.objs.values()) o.setVisible(false);
    for (const k in this.fonsObj) this.fonsObj[k].setVisible(false);
    this.gBack.clear(); this.gFront.clear();
  }

  /** Fons: pavelló amb pista (per defecte), línies de velocitat (només xuts especials) o color pla. */
  fons(tipus: FonsTipus, p: { scroll?: number; color?: number } = {}): void {
    const F = this.fonsObj;
    if (tipus === 'pista') {
      F.paret.setVisible(true); F.tanca.setVisible(true); F.terra.setVisible(true);
      const s = p.scroll || 0; F.paret.tilePositionX = s * 0.2 * FK; F.tanca.tilePositionX = s * 0.6 * FK; F.terra.tilePositionX = s * FK;
    } else if (tipus === 'linies') { F.linies.setVisible(true); F.linies.tilePositionX = (p.scroll || 0) * FK; }
    else { this.gBack.fillStyle(p.color ?? 0x0a0f2c, 1); this.gBack.fillRect(this.ox, 0, this.w, this.h); }
  }

  /** Sprite amb identificador estable; `s` és el factor sobre la mida lògica (les textures van a TEX vegades). */
  sprite(id: string, clau: string, frame: number | undefined, x: number, y: number, o: any = {}): any {
    let s = this.objs.get(id);
    if (!s) { s = this.scene.add.sprite(0, 0, clau, frame); this.objs.set(id, s); }
    s.setTexture(clau, frame); s.setVisible(true);
    s.setPosition(this.ox + x, y);
    s.setOrigin(o.ox ?? 0.42, o.oy ?? 0.93);
    const k = (o.sx ?? o.s ?? 1) / TEX;
    s.setScale((o.flip ? -1 : 1) * k, (o.sy ?? o.s ?? 1) / TEX);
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
