// El visor superior és una càmera de Phaser amb el seu propi rectangle a la pantalla: mira una zona
// llunyana del món (x >= 1000) on viu el seu contingut, així la càmera el retalla sola. La classe
// guarda els objectes del visor (sprites, textos) amb identificador estable i els reaprofita.
import * as Phaser from 'phaser';
import { COL, TOP_H, W, Z, estilText, hashN, posaCamera } from './Estil';
import { TEX } from './VectorArt';
import { pxPerUnitat } from './Sprites';
import { FK, CICLE_PUBLIC } from './Fons';
import { TSUBASA } from '../look';

export type FonsTipus = 'pista' | 'linies' | 'color';
/** Marge extra dels fons a cada costat perquè una càmera girada o ampliada mai ensenyi vores buides. */
export const PAD = 260;
/** Càmera de la vista: gir (graus), ampliació i desplaçament del punt de mira respecte al centre. */
export interface Cam { roll: number; zoom: number; dx: number; dy: number }

const TERRA_Y = 186;
/** Paral·laxi de l'aspecte Tsubasa respecte al terra que trepitja el jugador (1): grades/públic molt lents, tanca lenta, parquet ràpid. */
const RITME_PARET = 0.15, RITME_TANCA = 0.4;
export class PanelSlot {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  readonly ox: number;
  w = W; h = TOP_H;
  readonly gBack: Phaser.GameObjects.Graphics;
  readonly gFront: Phaser.GameObjects.Graphics;
  /** Capa per sobre de tot (sprites i textos): els fotogrames d'impacte invertits, que han de cobrir el quadre sencer. */
  readonly gTop: Phaser.GameObjects.Graphics;
  private objs = new Map<string, any>();
  private fonsObj: Record<string, any>;
  /** Terra en perspectiva: franges d'alçada creixent (la fusta s'ensanxa cap a la càmera) i que es desplacen més de pressa com més a prop. */
  private bandes: Phaser.GameObjects.TileSprite[] = [];
  /** Per franja de terra (aspecte Tsubasa): escala de la textura i ritme de desplaçament respecte a la línia dels peus (1 = el jugador). */
  private bandaSc: number[] = []; private bandaRitme: number[] = [];
  private gTerra?: Phaser.GameObjects.Graphics;
  private distMoguda = 0; private ultScroll: number | null = null;   // distància recorreguda (el terra sempre baixa cap a l'espectador quan hi ha moviment)
  private terraCv?: HTMLCanvasElement; private terraTex?: any;
  private cr: Cam = { roll: 0, zoom: 1, dx: 0, dy: 0 };

  constructor(private scene: Phaser.Scene, idx: number) {
    this.ox = 1000 + idx * 400;
    this.cam = scene.cameras.add(0, 0, 10, 10);
    this.cam.setBackgroundColor(0x000000);
    this.gBack = scene.add.graphics().setDepth(-40);
    this.gFront = scene.add.graphics().setDepth(100);
    this.gTop = scene.add.graphics().setDepth(5000);
    const o = this.ox, mk = (clau: string, y: number, h: number, z: number) => scene.add.tileSprite(o - PAD, y, W + 2 * PAD, h, clau).setOrigin(0).setDepth(z).setTileScale(1 / FK, 1 / FK);
    // els fons s'estenen PAD píxels a cada costat (i amunt/avall) per poder girar i ampliar la càmera
    this.fonsObj = { linies: mk('fons_linies', -PAD, TOP_H + 2 * PAD, -95), paret: mk('fons_paret', -PAD, 130 + PAD, -90), tanca: mk('fons_tanca', 130, 56, -89), };
    if (TSUBASA) { // càmera fixa: sense marge extra. Grades a dalt (0..112), tanca baixa (112..140) i el terra a partir de 140
      this.fonsObj.paret.destroy(); this.fonsObj.tanca.destroy();
      this.fonsObj.paret = scene.add.tileSprite(o - PAD, 0, W + 2 * PAD, 112, 'fons_paret').setOrigin(0).setDepth(-90).setTileScale(1 / FK, (112 / 130) / FK);
      this.fonsObj.tanca = scene.add.tileSprite(o - PAD, 112, W + 2 * PAD, 30, 'fons_tanca').setOrigin(0).setDepth(-89).setTileScale(1 / FK, (28 / 56) / FK);   // 2 px de més per sota: el terra els tapa i no hi queda cap forat negre
    }
    if (TSUBASA) {
      // parquet dibuixat amb codi (sense textura: no hi ha moiré): vegeu dibuixaParquet()
      this.gTerra = scene.add.graphics().setDepth(-88);
    } else if (scene.textures.exists('fons_terra_pla')) {
      this.terraCv = document.createElement('canvas'); this.terraCv.width = W + 2 * PAD; this.terraCv.height = TOP_H + PAD - TERRA_Y;
      this.terraTex = scene.textures.addCanvas('terra_proj' + idx, this.terraCv) as any;
      this.fonsObj.terra = scene.add.image(o - PAD, TERRA_Y, 'terra_proj' + idx).setOrigin(0).setDepth(-88);
    } else { let y = 186; for (let i = 0; i < 7; i++) { const h = 10 * Math.pow(1.45, i) + (i === 6 ? PAD : 0), sc = (4 * Math.pow(1.45, i)) / 25; const t = mk('fons_terra', y, h, -88).setTileScale(sc / FK, sc / FK); this.bandes.push(t); y += h; } }
    this.fonsObj.paret.tilePositionY = TSUBASA ? 0 : ((PAD % 130)) * FK;
    this.rect(0, 0, W, TOP_H);
  }

  /** Col·loca i mida el quadre a la pantalla (coordenades lògiques). */
  rect(x: number, y: number, w: number, h: number): void { this.w = w; this.h = h; this.rx = x; this.ry = y; posaCamera(this.cam, x, y, w, h, this.ox, 0); }
  private rx = 0; private ry = 0;
  /** Punt del visor (coordenades lògiques de l'escena) → coordenades lògiques de la pantalla, per als efectes de Juice. No té en compte el gir. */
  aPantalla(x: number, y: number): { x: number; y: number } {
    const c = this.cr; return { x: this.rx + this.w / 2 + (x - this.w / 2 - c.dx) * c.zoom, y: this.ry + this.h / 2 + (y - this.h / 2 - c.dy) * c.zoom };
  }
  /**
   * Càmera d'aquest fotograma: gir `roll` (graus), ampliació `zoom` i punt de mira (`dx`, `dy` respecte al centre).
   * Es torna a posar al neutre a cada `comenca()`, així cada escena declara la seva perspectiva.
   */
  camera(o: Partial<Cam>): void { if (TSUBASA) { this.cr = { roll: 0, zoom: 1, dx: 0, dy: 0 }; return; } this.cr = { roll: o.roll ?? 0, zoom: o.zoom ?? 1, dx: o.dx ?? 0, dy: o.dy ?? 0 }; }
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
    for (const b of this.bandes) b.setVisible(false);
    this.gTerra?.clear().setVisible(false);
    this.gBack.clear(); this.gFront.clear(); this.gTop.clear();
  }

  /** Fons: pavelló amb pista (per defecte), línies de velocitat (només xuts especials) o color pla. */
  /**
   * `scroll`: desplaçament lateral en píxels de pantalla a la línia dels peus (el parquet hi va a ritme 1, la tanca i el públic més lents).
   * `flux` (aspecte Tsubasa): desplaçament vertical del parquet a la línia dels peus (positiu = el terra puja: la càmera avança cap al fons
   * o segueix el jugador que s'apropa); fa fluir el terra quan el moviment és en diagonal o cap a la càmera.
   */
  fons(tipus: FonsTipus, p: { scroll?: number; color?: number; public_ms?: number; avanc?: number; flux?: number } = {}): void {
    const F = this.fonsObj;
    if (tipus === 'pista') {
      { const k = CICLE_PUBLIC[Math.floor(this.scene.time.now / (p.public_ms ?? 500)) % CICLE_PUBLIC.length], clau = 'fons_paret' + k; if (this.scene.textures.exists(clau) && F.paret.texture.key !== clau) F.paret.setTexture(clau); }
      if (F.terra) { F.terra.setVisible(true); { const sc = p.scroll || 0; if (this.ultScroll !== null) { const dd = Math.abs(sc - this.ultScroll); if (dd < 120) this.distMoguda += dd; } this.ultScroll = sc; this.projectaTerra(sc, p.avanc ?? this.distMoguda); } }
      F.paret.setVisible(true); F.tanca.setVisible(true); for (const b of this.bandes) b.setVisible(true);
      const s = p.scroll || 0;
      if (TSUBASA && this.gTerra) {
        F.paret.tilePositionX = (s * RITME_PARET - PAD) * FK; F.tanca.tilePositionX = (s * RITME_TANCA - PAD) * FK;
        this.dibuixaParquet(s, p.flux || 0);
      } else { F.paret.tilePositionX = (s * 0.2 - PAD) * FK; F.tanca.tilePositionX = (s * 0.6 - PAD) * FK; for (const b of this.bandes) b.tilePositionX = TSUBASA ? s * 2.2 : (s - PAD) * FK; } // el desplaçament en pantalla és proporcional a l'escala de cada franja: paral·laxi de perspectiva
    } else if (tipus === 'linies') { F.linies.setVisible(true); F.linies.tilePositionX = ((p.scroll || 0) - PAD) * FK; }
    else { this.gBack.fillStyle(p.color ?? 0x0a0f2c, 1); this.gBack.fillRect(this.ox - PAD, -PAD, this.w + 2 * PAD, this.h + 2 * PAD); }
  }

  /**
   * Terra en perspectiva (estil mode 7): el parquet pla es mostra fila a fila, cada fila amb l'escala de la seva profunditat. Les files baixes
   * (a prop) van més de pressa que les altes, i el terra baixa cap a l'espectador a mesura que `avanc` (unitats) creix. `lat` el desplaça als costats.
   */
  private projectaTerra(lat: number, avanc: number): void {
    const cv = this.terraCv; if (!cv) return;
    const mips = [0, 1, 2, 3, 4, 5].map(l => this.scene.textures.get('fons_terra_pla' + (l || '')).getSourceImage() as HTMLCanvasElement);
    const c = cv.getContext('2d') as CanvasRenderingContext2D, N0 = mips[0].width, Wc = cv.width, yh = TERRA_Y - 110, yb = TOP_H, K0 = 1.7, db = yb - yh, B = 0.45 * K0 * db * db;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    for (let r = 0; r < cv.height; r++) {
      const d = TERRA_Y + r - yh, sw0 = Wc * K0 * db / d, L = Math.max(0, Math.min(5, Math.floor(Math.log2(Math.max(sw0 / Wc, B / (d * d)))))), src = mips[L], N = src.width, f = N / N0;
      const sw = sw0 * f, v = (((B / d + avanc * K0 * 0.6) % N0) + N0) % N0 * f, hh = Math.max(1, Math.min(24, Math.round(B / (d * d) * f)));
      let sx = ((((N / 2 - sw / 2 + lat * 0.35 * K0 * db / d * f) % N) + N) % N), resta = sw, dx = 0; const esc = Wc / sw;
      while (resta > 0.01) { const sxi = Math.floor(sx), take = Math.min(resta, N - sxi), ti = Math.max(1, Math.min(N - sxi, Math.round(take))); c.drawImage(src, sxi, Math.floor(Math.min(v, N - hh)), ti, hh, Math.round(dx), r, Math.max(1, Math.round((dx + ti * esc)) - Math.round(dx)), 1); dx += ti * esc; resta -= ti; sx = (sxi + ti) % N; }
    }
    const g = c.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(70,35,10,.3)'); g.addColorStop(1, 'rgba(70,35,10,0)'); c.fillStyle = g; c.fillRect(0, 0, Wc, 70);
    this.terraTex?.refresh();
  }

  /**
   * Parquet en perspectiva dibuixat amb rectangles (aspecte Tsubasa): files de llistons horitzontals que s'eixamplen cap a la càmera
   * (cada fila un 13 % més alta), juntes desfasades, tons de mel per llistó i juntes que s'esvaeixen al fons (sense moiré). `s` és el
   * desplaçament lateral (px a la línia dels peus) i `flux` el vertical; cada fila es mou al seu ritme de perspectiva (1 a la línia dels peus).
   */
  private dibuixaParquet(s: number, flux: number): void {
    const g = this.gTerra as Phaser.GameObjects.Graphics; g.clear().setVisible(true);
    const Y0 = 140, Q = 1.13, H0 = 3.2, YP = 290, x0 = this.ox - 8, x1 = this.ox + W + 8;
    const alt = (u: number): number => H0 * Math.pow(Q, u);                               // alçada de la fila u (u real: fila + fase)
    const yDe = (u: number): number => Y0 + H0 * (Math.pow(Q, u) - 1) / (Q - 1);          // y de la vora de dalt de la fila u
    const uP = Math.log(1 + (YP - Y0) * (Q - 1) / H0) / Math.log(Q), hP = alt(uP);          // fila de la línia dels peus
    const fase = flux / hP, fi = Math.floor(fase), ff = fase - fi;                            // el terra flueix en vertical: les files avancen
    const TONS = [0xe8a95c, 0xdc9a4d, 0xf0b76b, 0xe2a256, 0xd6924a, 0xedb265];
    g.fillStyle(0xdf9f55, 1); g.fillRect(x0, Y0, x1 - x0, TOP_H - Y0 + 2);
    for (let j = -1; ; j++) {
      const u = j + 1 - ff, ya = yDe(Math.max(0, u)), yb = yDe(u + 1); if (ya >= TOP_H) break; if (yb <= Y0) continue;
      const h = yb - ya, fila = j - fi, k = h / hP, ritme = RITME_TANCA + (1 - RITME_TANCA) * Math.min(1.6, k);
      const L = 160 * k, desf = hashN(fila * 7.31) * L, pivot = W / 2, off = s * ritme + desf;   // llargada del llistó i desfasament de la fila; els llistons creixen des del centre (no des de la vora: sinó llisquen de costat en avançar cap a la càmera)
      const ini = Math.floor((x0 - this.ox - pivot + off) / L);
      const juntaA = Math.max(0, Math.min(1, (h - 2.5) / 6));                                // al fons les juntes s'esvaeixen (si no, moiré)
      for (let n = ini; ; n++) {
        const xa = this.ox + pivot + n * L - off; if (xa > x1) break;
        g.fillStyle(TONS[Math.floor(hashN(fila * 13.7 + n * 3.1) * TONS.length)], 1); g.fillRect(xa, ya, L + 1, h + 0.6);
        if (juntaA > 0) { g.fillStyle(0x8a4f22, 0.55 * juntaA); g.fillRect(xa, ya, Math.max(1, k * 1.2), h); }
      }
      if (h > 4) { g.fillStyle(0xffffff, 0.10 * juntaA); g.fillRect(x0, ya + 1, x1 - x0, Math.max(1, h * 0.12)); }   // brillantor de la vora
      g.fillStyle(0x7a4219, 0.35 + 0.25 * juntaA); g.fillRect(x0, ya, x1 - x0, Math.max(0.6, k * 0.9));          // junta entre files
    }
    g.fillStyle(0x3a1c08, 0.18); g.fillRect(x0, Y0, x1 - x0, 10);                             // ombra de la tanca sobre el terra
  }

  /**
   * Ratlles de velocitat al fons (estil anime): línies horitzontals clares que passen en sentit contrari al moviment, més llargues i ràpides com més a prop
   * de la càmera (part baixa del terra). `v` unitats/s, `dir` +1 si l'acció avança cap a la dreta. Es dibuixen darrere dels sprites.
   */
  ratlles(v: number, dir: number, t: number): void {
    const g = this.gBack, o = this.ox, ample = W + 320, ink = Math.min(1, v / 160);
    for (let i = 0; i < 18; i++) {
      const yy = 192 + hashN(i * 3.1) * 190, f = (yy - 186) / 190, vel = v * (0.35 + f * 1.5), llarg = (26 + hashN(i * 7.7) * 90) * (0.5 + f) * ink;
      const x = (((hashN(i * 1.9) * ample - dir * t * vel) % ample) + ample) % ample - 160;
      g.lineStyle(1 + 2.2 * f, 0xffffff, (0.14 + 0.16 * f) * ink); g.lineBetween(o + x, yy, o + x + llarg, yy);
    }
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
