// Menú tàctic JRPG estil Super Nintendo: finestra esquerra amb el retrat i l'energia del jugador i
// finestra dreta amb la llista d'opcions (cursor, cost d'energia i ajuda de l'opció triada).
// Mostra només el MODEL que construeix el nucli (core/MenuModels.ts); no decideix res de la partida.
import * as Phaser from 'phaser';
import { COL, COLOR_CAT, estilText, finestra, barra, rebot } from './Estil';
import { state } from '../core/rt';
import { botonsMenu, menuActual, escullBoto } from '../core/MenuModels';
import { emet } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';

const FILA = 22, X0 = 108, Y0 = 356, WF = 248, HF = 280;

export class TacticalMenu {
  private g: Phaser.GameObjects.Graphics;
  private actual: any = null;
  private fila: Phaser.GameObjects.Text[] = [];
  private cost: Phaser.GameObjects.Text[] = [];
  private cap: Phaser.GameObjects.Text[] = [];
  private ajuda: Phaser.GameObjects.Text;
  private esq: Phaser.GameObjects.Text[] = [];
  private retrat: Phaser.GameObjects.Image;
  private sel = 0;
  private t = 0;
  private visible = false;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.ajuda = scene.add.text(X0 + 8, Y0 + HF - 36, '', estilText(8, COL.blanc, { wordWrap: { width: WF - 16 }, lineSpacing: 4 })).setDepth(90);
    this.esq = [0, 1, 2, 3, 4, 5].map(() => scene.add.text(0, 0, '', estilText(8, COL.blanc)).setDepth(90));
    this.retrat = scene.add.image(0, 0, 'pixel').setDepth(90).setVisible(false);
    this.mostra(false);
  }

  mostra(v: boolean): void {
    this.visible = v; this.g.setVisible(v); this.ajuda.setVisible(v); this.retrat.setVisible(v);
    this.esq.forEach(t => t.setVisible(v)); this.fila.forEach(t => t.setVisible(v)); this.cost.forEach(t => t.setVisible(v)); this.cap.forEach(t => t.setVisible(v));
  }

  private reconstrueix(m: any): void {
    for (const t of [...this.fila, ...this.cost, ...this.cap]) t.destroy();
    this.fila = []; this.cost = []; this.cap = [];
    const items = botonsMenu(m);
    this.cap.push(this.scene.add.text(X0 + 8, Y0 + 8, (m.headline || '').toUpperCase().slice(0, 28), estilText(8, '#' + (COLOR_CAT[m.accent || ''] as number).toString(16).padStart(6, '0'))).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 8, Y0 + 22, (m.title || '').toUpperCase().slice(0, 28), estilText(8, COL.blanc)).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 8, Y0 + 36, (m.sub || '').slice(0, 28), estilText(8, m.subHot ? COL.groc : COL.gris)).setDepth(90));
    items.forEach((it: any, i: number) => {
      const y = Y0 + 54 + i * FILA;
      this.fila.push(this.scene.add.text(X0 + 22, y + 3, String(it.label).slice(0, 24), estilText(8, it.enabled === false ? '#6f77a0' : COL.blanc)).setDepth(90));
      const c = /Energia (\d+)/.exec(it.sub || '');
      this.cost.push(this.scene.add.text(X0 + WF - 8, y + 3, c ? c[1] : '', estilText(8, it.enabled === false ? '#a0485a' : COL.groc)).setOrigin(1, 0).setDepth(90));
    });
    this.sel = Math.max(0, items.findIndex((it: any) => it.enabled !== false));
    this.t = 0;
  }

  /** Cada fotograma: dibuixa el menú actual. Retorna quin retrat/actor cal mostrar. */
  dibuixa(dt: number): void {
    const m = menuActual();
    if (state.mode !== 'DUEL' || !m) { if (this.visible) this.mostra(false); return; }
    if (!this.visible) this.mostra(true);
    if (this.actual !== m) { this.actual = m; this.reconstrueix(m); }
    this.t += dt;
    const items = botonsMenu(m), g = this.g, col = COLOR_CAT[m.accent || ''], desl = Math.round((1 - Math.min(1, this.t / 0.18)) * 120);
    g.clear(); g.setPosition(0, desl);
    finestra(g, 4, Y0, 100, HF, col); finestra(g, X0, Y0, WF, HF, col);
    // fila seleccionada: barra de color amb parpelleig
    const ys = Y0 + 54 + this.sel * FILA;
    g.fillStyle(col, Math.floor(this.t * 8) % 2 ? 0.95 : 0.7); g.fillRect(X0 + 6, ys, WF - 12, FILA - 2);
    g.fillStyle(0x000000, 1); g.fillTriangle(X0 + 8, ys + 5, X0 + 8, ys + 15, X0 + 16, ys + 10);
    items.forEach((it: any, i: number) => { this.fila[i]?.setPosition(X0 + 22, Y0 + 54 + i * FILA + 3 + desl).setColor(i === this.sel ? '#14121f' : (it.enabled === false ? '#6f77a0' : '#ffffff')).setStroke(i === this.sel ? '#ffffff' : '#000000', 2); this.cost[i]?.setPosition(X0 + WF - 8, Y0 + 54 + i * FILA + 3 + desl); });
    this.cap.forEach((t, i) => t.setPosition(X0 + 8, Y0 + 8 + i * 14 + desl));
    const it = items[this.sel];
    this.ajuda.setText(it ? (it.sub || '').replace(/^Energia \d+ · /, '') : '').setPosition(X0 + 8, Y0 + HF - 36 + desl);
    // finestra esquerra: retrat, nom, rol i energia de qui actua
    const a = m.actor;
    if (a) {
      const clau = (a.team === 0 ? (a.keeper ? 'porter' : 'alpicat') : (a.keeper ? 'porter' : 'rival')) + '_portrait_g';
      if (this.scene.textures.exists(clau)) this.retrat.setTexture(clau).setScale(0.75).setPosition(54, Y0 + 56 + desl).setVisible(true).setTint(a.team === 1 && a.keeper ? 0x9fe0ff : 0xffffff);
      this.esq[0].setText(String(a.name).toUpperCase()).setPosition(10, Y0 + 112 + desl); this.esq[1].setText(`#${a.number}`).setPosition(10, Y0 + 128 + desl);
      this.esq[2].setText(T.roles[a.role].toUpperCase().slice(0, 11)).setPosition(10, Y0 + 144 + desl).setColor(COL.gris);
      this.esq[3].setText(T.energy.toUpperCase()).setPosition(10, Y0 + 168 + desl).setColor(COL.blau);
      this.esq[4].setText(`${Math.round(a.stamina)}/${a.maxStamina}`).setPosition(10, Y0 + 194 + desl);
      barra(g, 10, Y0 + 182, 88, 8, a.stamina / a.maxStamina);
      this.esq[5].setText('').setPosition(10, Y0 + 218 + desl);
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
    for (let i = 0; i < items.length; i++) { const yy = Y0 + 54 + i * FILA; if (x >= X0 && x <= X0 + WF && y >= yy - 2 && y <= yy + FILA) { this.sel = i; escullBoto(items[i], i); return true; } }
    return false;
  }
}
