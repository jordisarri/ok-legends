// Menú tàctic JRPG vectorial, estil manga esportiu: panell esquerre amb el jugador (sense cares: el
// seu cos sencer) i la seva energia, i panell dret amb la llista d'opcions (fila seleccionada amb
// una barra en diagonal, cost d'energia i ajuda de l'opció). Mostra només el MODEL que construeix el
// nucli (core/MenuModels.ts); no decideix res de la partida.
import * as Phaser from 'phaser';
import { COL, COLOR_CAT, estilText, finestra, barra } from './Estil';
import { state } from '../core/rt';
import { botonsMenu, menuActual, escullBoto } from '../core/MenuModels';
import { emet } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { spriteJugador, TEX } from './VectorArt';

const FILA = 23, X0 = 108, Y0 = 356, WF = 248, HF = 280;

export class TacticalMenu {
  private g: Phaser.GameObjects.Graphics;
  private actual: any = null;
  private fila: Phaser.GameObjects.Text[] = [];
  private cost: Phaser.GameObjects.Text[] = [];
  private cap: Phaser.GameObjects.Text[] = [];
  private ajuda: Phaser.GameObjects.Text;
  private esq: Phaser.GameObjects.Text[] = [];
  private cos: Phaser.GameObjects.Image;
  private sel = 0;
  private t = 0;
  private visible = false;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.ajuda = scene.add.text(X0 + 10, Y0 + HF - 34, '', estilText(7, COL.gris, { wordWrap: { width: WF - 20 }, lineSpacing: 2 })).setDepth(90);
    this.esq = [0, 1, 2, 3, 4].map(() => scene.add.text(0, 0, '', estilText(8, COL.blanc)).setDepth(90));
    this.cos = scene.add.image(0, 0, 'fons_color').setDepth(90).setVisible(false);
    this.mostra(false);
  }

  mostra(v: boolean): void {
    this.visible = v; this.g.setVisible(v); this.ajuda.setVisible(v); this.cos.setVisible(v);
    for (const t of [...this.esq, ...this.fila, ...this.cost, ...this.cap]) t.setVisible(v);
  }

  private reconstrueix(m: any): void {
    for (const t of [...this.fila, ...this.cost, ...this.cap]) t.destroy();
    this.fila = []; this.cost = []; this.cap = [];
    const items = botonsMenu(m);
    this.cap.push(this.scene.add.text(X0 + 12, Y0 + 12, (m.headline || '').toUpperCase(), estilText(7, '#' + (COLOR_CAT[m.accent || ''] as number).toString(16).padStart(6, '0'))).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 12, Y0 + 24, (m.title || '').toUpperCase(), estilText(16, COL.blanc, { fontSize: '20px', strokeThickness: 4 })).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 12, Y0 + 53, m.sub || '', estilText(7, m.subHot ? COL.groc : COL.gris)).setDepth(90));
    items.forEach((it: any, i: number) => {
      const y = Y0 + 72 + i * FILA;
      this.fila.push(this.scene.add.text(X0 + 26, y + 4, String(it.label), estilText(8, it.enabled === false ? '#6f77a0' : COL.blanc)).setDepth(90));
      const c = /Energia (\d+)/.exec(it.sub || '');
      this.cost.push(this.scene.add.text(X0 + WF - 12, y + 4, c ? c[1] : '', estilText(8, it.enabled === false ? '#a0485a' : COL.groc)).setOrigin(1, 0).setDepth(90));
    });
    this.sel = Math.max(0, items.findIndex((it: any) => it.enabled !== false));
    this.t = 0;
  }

  /** Cada fotograma: dibuixa el menú actual. */
  dibuixa(dt: number): void {
    const m = menuActual();
    if (state.mode !== 'DUEL' || !m) { if (this.visible) this.mostra(false); return; }
    if (!this.visible) this.mostra(true);
    if (this.actual !== m) { this.actual = m; this.reconstrueix(m); }
    this.t += dt;
    const items = botonsMenu(m), g = this.g, col = COLOR_CAT[m.accent || ''], desl = Math.round((1 - Math.min(1, this.t / 0.18)) * 90);
    g.clear(); g.setPosition(0, desl);
    finestra(g, 4, Y0, 100, HF, col); finestra(g, X0, Y0, WF, HF, col);
    // fila seleccionada: barra de color en diagonal (paral·lelogram)
    const ys = Y0 + 72 + this.sel * FILA, a = Math.floor(this.t * 6) % 2 ? 1 : 0.85;
    g.fillStyle(col, a); g.fillPoints([{ x: X0 + 8, y: ys }, { x: X0 + WF - 6, y: ys }, { x: X0 + WF - 14, y: ys + FILA - 3 }, { x: X0 + 8, y: ys + FILA - 3 }] as any, true);
    g.fillStyle(0x0a0f24, 1); g.fillTriangle(X0 + 12, ys + 5, X0 + 12, ys + FILA - 8, X0 + 20, ys + (FILA - 3) / 2);
    items.forEach((it: any, i: number) => {
      this.fila[i]?.setPosition(X0 + 26, Y0 + 72 + i * FILA + 4 + desl).setColor(i === this.sel ? '#0a0f24' : (it.enabled === false ? '#6f77a0' : '#ffffff')).setStroke(i === this.sel ? '#ffffff' : '#0a0f24', i === this.sel ? 1 : 3);
      this.cost[i]?.setPosition(X0 + WF - 12, Y0 + 72 + i * FILA + 4 + desl).setColor(i === this.sel ? '#0a0f24' : (it.enabled === false ? '#a0485a' : '#ffe14a'));
    });
    this.cap.forEach((t, i) => t.setPosition(X0 + 12, Y0 + [12, 24, 53][i] + desl));
    const it = items[this.sel];
    this.ajuda.setText(it ? (it.sub || '').replace(/^Energia \d+ · /, '') : '').setPosition(X0 + 10, Y0 + HF - 34 + desl);
    // panell esquerre: el jugador que actua, de cos sencer (mai la cara), amb nom, rol i energia
    const p = m.actor;
    if (p) {
      this.cos.setTexture(spriteJugador(this.scene, p, state.teams[p.team].kit, p.keeper ? 'k_idle' : 'idle')).setOrigin(0.42, 0.93).setScale(2.0 / TEX).setPosition(46, Y0 + 106 + desl).setVisible(true);
      this.esq[0].setText(String(p.name).toUpperCase()).setPosition(12, Y0 + 118 + desl); this.esq[1].setText(`#${p.number}  ${T.roles[p.role].toUpperCase()}`).setPosition(12, Y0 + 134 + desl).setColor(COL.gris);
      this.esq[2].setText(T.energy.toUpperCase()).setPosition(12, Y0 + 160 + desl).setColor(COL.blau);
      barra(g, 12, Y0 + 172, 82, 8, p.stamina / p.maxStamina);
      this.esq[3].setText(`${Math.round(p.stamina)}/${p.maxStamina}`).setPosition(12, Y0 + 190 + desl);
    }
  }

  /** Mou el cursor (-1 amunt, +1 avall) saltant les opcions sense energia. */
  mou(d: number): void {
    const m = menuActual(); if (!m) return; const n = botonsMenu(m).length; let s = this.sel;
    for (let i = 0; i < n; i++) { s = (s + d + n) % n; if (botonsMenu(m)[s].enabled !== false) break; }
    if (s !== this.sel) { this.sel = s; emet('MENU_OBRE'); }
  }
  /** Confirma l'opció seleccionada (Enter o Espai). */
  confirma(): void { const m = menuActual(); if (m && state.introT <= 0) escullBoto(botonsMenu(m)[this.sel], this.sel); }
  /** Tocar una fila la tria i la confirma d'un sol toc. */
  toc(x: number, y: number): boolean {
    const m = menuActual(); if (!m || state.introT > 0) return false;
    const items = botonsMenu(m);
    for (let i = 0; i < items.length; i++) { const yy = Y0 + 72 + i * FILA; if (x >= X0 && x <= X0 + WF && y >= yy - 1 && y <= yy + FILA) { this.sel = i; escullBoto(items[i], i); return true; } }
    return false;
  }
}
