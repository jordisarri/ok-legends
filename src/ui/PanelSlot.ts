// Un "quadre" de manga: una càmera de Phaser amb el seu propi rectangle a la pantalla. Cada quadre
// mira una zona llunyana del món (x >= 1000) on viu el seu contingut, així la càmera el retalla sola.
// Això permet composar el visor superior com un còmic: diversos quadres, cadascun amb el seu pla.
import * as Phaser from 'phaser';
import { COL, TOP_H, W, estilText } from './Estil';
import { ORIGEN } from './Art';

export type FonsTipus = 'pista' | 'linies' | 'radial' | 'color';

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
    this.cam = scene.cameras.add(0, 0, W, TOP_H);
    this.cam.setScroll(this.ox, 0); this.cam.setBackgroundColor(0x000000);
    this.gBack = scene.add.graphics().setDepth(-40);
    this.gFront = scene.add.graphics().setDepth(100);
    const o = this.ox;
    this.fonsObj = {
      linies: scene.add.tileSprite(o, 0, W, TOP_H, 'fons_linies').setOrigin(0).setDepth(-95),
      radial: scene.add.image(o + W / 2, TOP_H / 2, 'fons_radial').setDepth(-95),
      paret: scene.add.tileSprite(o, 0, W, 130, 'fons_paret').setOrigin(0).setDepth(-90),
      tanca: scene.add.tileSprite(o, 130, W, 56, 'fons_tanca').setOrigin(0).setDepth(-89),
      terra: scene.add.tileSprite(o, 186, W, 190, 'fons_terra').setOrigin(0).setDepth(-88),
    };
  }

  /** Col·loca i mida el quadre a la pantalla. */
  rect(x: number, y: number, w: number, h: number): void {
    this.cam.setViewport(x, y, w, h); this.w = w; this.h = h; (this.cam as any).visible = true;
  }
  amaga(): void { (this.cam as any).visible = false; }
  /** Moviment de càmera (sacsejada o zoom) sobre el quadre. */
  mou(dx: number, dy: number, zoom = 1): void { this.cam.setScroll(this.ox + dx, dy); this.cam.setZoom(zoom); }

  /** Comença el fotograma: tot s'amaga i es torna a mostrar només el que cal. */
  comenca(): void {
    for (const o of this.objs.values()) o.setVisible(false);
    for (const k in this.fonsObj) this.fonsObj[k].setVisible(false);
    this.gBack.clear(); this.gFront.clear();
  }

  /** Fons del quadre: pavelló amb pista, línies de velocitat, raigs o un color pla. */
  fons(tipus: FonsTipus, p: { scroll?: number; rot?: number; color?: number } = {}): void {
    const F = this.fonsObj;
    if (tipus === 'pista') {
      F.paret.setVisible(true); F.tanca.setVisible(true); F.terra.setVisible(true);
      F.terra.setPosition(this.ox, this.h * 0.52).setSize(W, this.h * 0.5); F.tanca.setPosition(this.ox, this.h * 0.52 - 56 + 4);
      F.paret.setPosition(this.ox, this.h * 0.52 - 56 + 4 - 130).setSize(W, 130);
      const s = p.scroll || 0; F.paret.tilePositionX = s * 0.2; F.tanca.tilePositionX = s * 0.6; F.terra.tilePositionX = s;
    } else if (tipus === 'linies') {
      F.linies.setVisible(true).setSize(this.w, this.h); F.linies.tilePositionX = p.scroll || 0;
    } else if (tipus === 'radial') {
      F.radial.setVisible(true).setPosition(this.ox + this.w / 2, this.h / 2).setRotation(p.rot || 0);
    } else { this.gBack.fillStyle(p.color ?? 0x000000, 1); this.gBack.fillRect(this.ox, 0, this.w, this.h); }
  }

  /** Sprite o imatge amb identificador estable (es reaprofita entre fotogrames). */
  sprite(id: string, clau: string, frame: number | undefined, x: number, y: number, o: any = {}): any {
    let s = this.objs.get(id);
    if (!s) { s = this.scene.add.sprite(0, 0, clau, frame); this.objs.set(id, s); }
    s.setTexture(clau, frame); s.setVisible(true);
    s.setPosition(Math.round(this.ox + x), Math.round(y));
    s.setOrigin(o.ox ?? ORIGEN.x, o.oy ?? ORIGEN.y);
    s.setScale((o.flip ? -1 : 1) * (o.sx ?? o.s ?? 1), o.sy ?? o.s ?? 1);
    s.setAngle(o.angle ?? 0); s.setAlpha(o.alpha ?? 1); s.setDepth(o.z ?? 10);
    if (o.tint != null) s.setTint(o.tint); else s.clearTint();
    return s;
  }
  /** Imatge fixa (retrat, pose, bola): origen al centre per defecte. */
  imatge(id: string, clau: string, x: number, y: number, o: any = {}): any {
    return this.sprite(id, clau, undefined, x, y, { ox: 0.5, oy: 0.5, ...o });
  }
  text(id: string, s: string, x: number, y: number, mida: number, color: string = COL.blanc, o: any = {}): any {
    let t = this.objs.get(id);
    if (!t) { t = this.scene.add.text(0, 0, '', estilText(mida, color)); this.objs.set(id, t); }
    t.setStyle(estilText(mida, color, o.estil || {})); t.setText(s); t.setVisible(true);
    t.setOrigin(o.ox ?? 0.5, o.oy ?? 0.5); t.setPosition(Math.round(this.ox + x), Math.round(y));
    t.setDepth(o.z ?? 200); t.setAngle(o.angle ?? 0); t.setScale(o.s ?? 1); t.setAlpha(o.alpha ?? 1);
    return t;
  }
}
