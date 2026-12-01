// "Game juice" estil anime: sacsejada, hit-stop, flaixos, fotograma d'impacte, partícules de
// píxels, ones expansives, textos que apareixen amb rebot i vibració. Té una càmera pròpia a
// pantalla completa (món x = 3000) que dibuixa per sobre de tot. Tot és cosmètic i fa servir el seu
// propi atzar (mai el del joc). Converteix els esdeveniments del nucli (state.fxq) en efectes.
import * as Phaser from 'phaser';
import { COL, H, W, estilText, rebot } from './Estil';
import { so } from './Sfx';
import { ptRadar } from './BottomRadarView';

const FX0 = 3000;
let ll = 987654321;
const fr = () => { ll = (ll * 1664525 + 1013904223) >>> 0; return ll / 4294967296; };
const rang = (a: number, b: number) => a + (b - a) * fr();

interface Part { x: number; y: number; vx: number; vy: number; g: number; t: number; vida: number; col: number; mida: number; forma: string }
interface Anell { x: number; y: number; r: number; max: number; col: number; w: number; t: number }
interface Pop { txt: Phaser.GameObjects.Text; t: number; vida: number; y0: number }

export class Juice {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  /** Desplaçament de sacsejada que s'aplica a totes les càmeres del joc. */
  off = { x: 0, y: 0 };
  /** Segons de congelació (hit-stop) que queden: la simulació no avança. */
  parada = 0;
  zoom = 0;
  private tremolor = 0; private flaix = 0; private impacte = 0;
  private g: Phaser.GameObjects.Graphics;
  private rectFlaix: Phaser.GameObjects.Rectangle;
  private part: Part[] = []; private anells: Anell[] = []; private pops: Pop[] = [];
  private pool: Phaser.GameObjects.Text[] = [];

  constructor(private scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, W, H); this.cam.setScroll(FX0, 0);
    this.g = scene.add.graphics().setDepth(1);
    this.rectFlaix = scene.add.rectangle(FX0, 0, W, H, 0xffffff, 0).setOrigin(0).setDepth(2);
  }

  tremola(a: number): void { this.tremolor = Math.min(14, Math.max(this.tremolor, a)); }
  flaixa(col: number, a: number): void { this.flaix = a; this.rectFlaix.setFillStyle(col, 1); }
  congela(s: number): void { this.parada = Math.max(this.parada, s); }
  fotogramaImpacte(): void { this.impacte = 0.07; }
  vibra(ms: number | number[]): void { try { if (navigator.vibrate && (navigator as any).userActivation?.hasBeenActive) navigator.vibrate(ms as any); } catch { /* sense vibració */ } }
  anell(x: number, y: number, col = 0xffffff, max = 60, w = 3): void { this.anells.push({ x, y, r: 3, max, col, w, t: 0 }); }
  textFlotant(s: string, x: number, y: number, col: string = COL.blanc, mida = 8, vida = 1): void {
    const t = this.pool.pop() ?? this.scene.add.text(0, 0, '', estilText(mida, col)).setOrigin(0.5).setDepth(3);
    t.setStyle(estilText(mida, col)); t.setText(s); t.setPosition(FX0 + x, y).setVisible(true).setScale(0.1);
    this.pops.push({ txt: t, t: 0, vida, y0: y });
  }
  /** Ràfega de partícules quadrades (píxels). forma: 'xispa' | 'estrella' | 'confeti' | 'pols'. */
  esclat(x: number, y: number, n: number, o: { cols?: number[]; col?: number; vmin?: number; vmax?: number; g?: number; vida?: number; angle?: number; obertura?: number; forma?: string; mida?: number } = {}): void {
    for (let i = 0; i < n; i++) {
      const a = o.angle == null ? rang(0, Math.PI * 2) : o.angle + rang(-(o.obertura ?? 0.6), o.obertura ?? 0.6), v = rang(o.vmin ?? 40, o.vmax ?? 140);
      this.part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 160, t: 0, vida: rang(o.vida ?? 0.5, (o.vida ?? 0.5) * 1.6),
        col: o.cols ? o.cols[Math.floor(fr() * o.cols.length)] : (o.col ?? 0xffe14a), mida: o.mida ?? (fr() < 0.5 ? 2 : 3), forma: o.forma ?? 'xispa' });
    }
  }
  /** Línies de concentració de manga a 12 fps (animació "a dos", com l'anime). */
  tira(): void { /* les línies es dibuixen als quadres (PanelSlot): aquí no cal res */ }

  update(dt: number, temps: number): void {
    this.tremolor = Math.max(0, this.tremolor - dt * 22); this.flaix = Math.max(0, this.flaix - dt * 2.8);
    this.impacte = Math.max(0, this.impacte - dt); this.zoom *= Math.pow(0.0006, dt);
    this.off.x = this.tremolor > 0.4 ? Math.round((fr() - 0.5) * this.tremolor) : 0;
    this.off.y = this.tremolor > 0.4 ? Math.round((fr() - 0.5) * this.tremolor) : 0;
    this.rectFlaix.setAlpha(this.impacte > 0 ? (Math.floor(temps * 60) % 2 ? 1 : 0.9) : Math.min(1, this.flaix));
    if (this.impacte > 0) this.rectFlaix.setFillStyle(Math.floor(temps * 60) % 2 ? 0x000000 : 0xffffff, 1);
    const g = this.g; g.clear();
    for (const p of this.part) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - Math.min(1, dt * 0.6); }
    this.part = this.part.filter(p => p.t < p.vida);
    for (const p of this.part) {
      const k = 1 - p.t / p.vida; g.fillStyle(p.col, Math.min(1, k * 1.6));
      const m = Math.max(1, Math.round(p.mida * (p.forma === 'pols' ? 1.5 - k : 0.5 + k * 0.7)));
      if (p.forma === 'estrella') { g.fillRect(FX0 + Math.round(p.x) - m, Math.round(p.y), m * 2 + 1, 1); g.fillRect(FX0 + Math.round(p.x), Math.round(p.y) - m, 1, m * 2 + 1); }
      else g.fillRect(FX0 + Math.round(p.x), Math.round(p.y), m, m);
    }
    for (const a of this.anells) { a.t += dt; a.r += (a.max - a.r) * Math.min(1, dt * 8); const k = a.t / 0.5; g.lineStyle(Math.max(1, Math.round(a.w * (1 - k))), a.col, 1 - k); g.strokeCircle(FX0 + a.x, a.y, a.r); }
    this.anells = this.anells.filter(a => a.t < 0.5);
    for (const p of this.pops) { p.t += dt; const k = p.t / p.vida; p.txt.setScale(rebot(Math.min(1, p.t * 6))); p.txt.setPosition(p.txt.x, p.y0 - 16 * k); p.txt.setAlpha(1 - Math.pow(k, 4)); }
    for (const p of this.pops) if (p.t >= p.vida) { p.txt.setVisible(false); this.pool.push(p.txt); }
    this.pops = this.pops.filter(p => p.t < p.vida);
  }

  /** Converteix la cua d'esdeveniments del nucli en efectes visuals i sons. */
  consumeix(cua: any[]): void {
    for (const e of cua) {
      switch (e.t) {
        case 'DUEL': so('alerta'); this.tremola(5); this.flaixa(0xffffff, 0.55); this.congela(0.09); this.anell(W / 2, H / 2, 0xffd23f, 190, 6); this.vibra(40); break;
        case 'JUGADA': so('whoosh'); break;
        case 'PASSADA': { so('whoosh'); const a = ptRadar(e.from.x, e.from.y); this.anell(a.x, a.y, e.bank ? 0xffd23f : 0x7dff9a, 24, 2); } break;
        case 'REBOT_TANCA': { const p = ptRadar(e.x, e.y); so('fusta'); this.esclat(p.x, p.y, 6, { col: 0xffe9a8, vmin: 30, vmax: 100, vida: 0.3, g: 0 }); this.tremola(Math.min(3, e.v * 0.3)); } break;
        case 'RECOLLIDA': { const p = ptRadar(e.p.x, e.p.y); this.anell(p.x, p.y, 0xffffff, 16, 2); so('pop'); if (e.robada) { this.textFlotant('ROBADA!', p.x, p.y - 12, COL.groc, 8); this.tremola(3); } } break;
        case 'ROBADA': { const p = ptRadar(e.p.x, e.p.y); this.esclat(p.x, p.y, 8, { col: 0xffd23f, vida: 0.4 }); } break;
        case 'CONTROL': { const p = ptRadar(e.p.x, e.p.y); this.anell(p.x, p.y, 0x35c4ff, 18, 2); } break;
        case 'SACADA': so('xiulet'); break;
        case 'GOL': so('gol'); this.tremola(12); this.flaixa(0xffffff, 0.95); this.congela(0.14); this.zoom = 0.06; this.vibra([80, 40, 120]);
          this.esclat(W / 2, 120, 90, { forma: 'confeti', cols: [0xd7263d, 0xf2c200, 0x35c4ff, 0x7dff9a, 0xffffff, 0xff9ff3], vmin: 80, vmax: 320, g: 260, vida: 2.2, angle: -Math.PI / 2, obertura: 1.4, mida: 3 }); break;
        case 'GOL_ANULAT': so('buzzer'); this.tremola(7); this.flaixa(0xffcf33, 0.5); break;
        case 'ATURADA': so('parada'); this.tremola(7); break;
        case 'REBOT_VIU': so('estrelles'); { const p = ptRadar(e.x, e.y); this.esclat(p.x, p.y, 12, { forma: 'estrella', cols: [0xffd23f, 0xffffff], vida: 0.8, g: 0, mida: 3 }); this.anell(p.x, p.y, 0xffd23f, 34, 3); } break;
        case 'FALTA': so('xiulet'); this.flaixa(0xffd23f, 0.4); this.tremola(5); this.vibra(60); break;
        case 'BANNER': so(e.clau === 'anul' ? 'buzzer' : 'xiulet'); this.tremola(4); break;
        case 'PART': case 'FINAL': so('xiulet'); break;
        case 'MENU_OBRE': so('clic'); break; case 'MENU_ENRERE': so('enrere'); break; case 'MENU_NO': so('no'); this.tremola(2); break;
        case 'MENU_TRIA': so('clic'); this.vibra(12); break; case 'TACTICA': so('ding'); break;
        case 'PENAL': case 'LLIURE_DIRECTE': so('xiulet'); break;
        default: break;
      }
    }
  }
}
