// Menú tàctic JRPG vectorial, estil manga esportiu: panell esquerre amb el jugador (sense cares: el
// seu cos sencer) i la seva energia, i panell dret amb la llista d'opcions (fila seleccionada amb
// una barra en diagonal, cost d'energia i ajuda de l'opció). Mostra només el MODEL que construeix el
// nucli (core/MenuModels.ts); no decideix res de la partida.
import * as Phaser from 'phaser';
import { COL, FONT_UI, COLOR_CAT, MARGE, BAIX_Y, estilText, finestra, barra } from './Estil';
import { state } from '../core/rt';
import { botonsMenu, menuActual, escullBoto } from '../core/MenuModels';
import { emet } from '../core/MatchEngine';
import { efectiva } from '../core/consultes';
import { T } from '../i18n/ca';
import { spriteJugador, TEX } from './VectorArt';
import { ajustaSprite } from './Sprites';

/** Disposició dins la zona segura (MARGE a cada costat, a 22 px del baix): panell del jugador a l'esquerra i llista d'opcions a la dreta. */
/** Distància dels quadres a les vores de la pantalla (el text segueix a MARGE) i allargament cap avall. */
const EXT = 6, EXT_B = 16;
const XL = MARGE, WL = 110, X0 = XL + WL + 4, Y0 = BAIX_Y, WF = 360 - MARGE - X0, HF = 230, YF = 50;

export class TacticalMenu {
  private g: Phaser.GameObjects.Graphics;
  private actual: any = null;
  private fila: Phaser.GameObjects.Text[] = [];
  private cost: Phaser.GameObjects.Text[] = [];
  private cap: Phaser.GameObjects.Text[] = [];
  private ajuda: Phaser.GameObjects.Text;
  private esq: Phaser.GameObjects.Text[] = [];
  private cos: Phaser.GameObjects.Image;
  /** Estadístiques del jugador (esquerra) comparades amb les del rival (dreta): 3 textos per fila + capçalera. */
  private est: Phaser.GameObjects.Text[] = [];
  private sel = 0;
  private t = 0;
  private visible = false;
  /** Alçada de cada fila: 36 px fins a 5 opcions; amb 6, 32 px perquè hi càpiguen. */
  private fh = 36;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.ajuda = scene.add.text(0, 0, '', estilText(7, COL.gris)).setVisible(false);
    this.esq = [0, 1, 2, 3, 4].map(() => scene.add.text(0, 0, '', estilText(8, COL.blanc)).setDepth(90));
    this.est = Array.from({ length: 19 }, (_, i) => scene.add.text(0, 0, '', estilText(i === 18 ? 7 : (i % 3 === 0 ? 6 : 12), COL.blanc)).setDepth(90));
    this.cos = scene.add.image(0, 0, 'fons_color').setDepth(90).setVisible(false);
    this.mostra(false);
  }

  mostra(v: boolean): void {
    this.visible = v; this.g.setVisible(v); this.ajuda.setVisible(v); this.cos.setVisible(v);
    for (const t of [...this.esq, ...this.est, ...this.fila, ...this.cost, ...this.cap]) t.setVisible(v);
  }

  private reconstrueix(m: any): void {
    for (const t of [...this.fila, ...this.cost, ...this.cap]) t.destroy();
    this.fila = []; this.cost = []; this.cap = [];
    const items = botonsMenu(m); this.fh = items.length > 5 ? 32 : 36; const FILA = this.fh;
    this.cap.push(this.scene.add.text(X0 + 14, Y0 + 12, (m.title || '').toUpperCase(), estilText(16, COL.blanc, { fontFamily: FONT_UI, fontStyle: 'bold', fontSize: '24px', strokeThickness: 4 })).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 14, Y0 + 38, m.sub || '', estilText(8, COL.groc)).setDepth(90));
    items.forEach((it: any, i: number) => {
      const y = Y0 + YF + i * FILA;
      this.fila.push(this.scene.add.text(X0 + 28, y + 7, String(it.label), estilText(10, it.enabled === false ? '#6f77a0' : COL.blanc)).setDepth(90));
      if (it.pron) { const n = it.pron.nivell; this.cap.push(this.scene.add.text(X0 + WF - 50, y + 8, ['▲', '◆', '●'][n], estilText(8, [COL.roig, COL.groc, COL.verd][n])).setOrigin(1, 0).setDepth(90).setData('fila', i)); }   // pronòstic: vermell difícil, groc igualat, verd favorable
      const c = /Energia (\d+)/.exec(it.sub || '');
      this.cost.push(this.scene.add.text(X0 + WF - 14, y + 8, c ? c[1] : '', estilText(8, it.enabled === false ? '#a0485a' : COL.groc)).setOrigin(1, 0).setDepth(90));
    });
    this.sel = Math.max(0, items.findIndex((it: any) => it.enabled !== false));
    this.t = 0;
  }

  /** Cada fotograma: dibuixa el menú actual. */
  dibuixa(dt: number): void {
    const m = menuActual();
    if (state.mode !== 'DUEL' || !m || state.eligeixCompany) { if (this.visible) this.mostra(false); return; }
    if (!this.visible) this.mostra(true);
    if (this.actual !== m) { this.actual = m; this.reconstrueix(m); }
    this.t += dt;
    const FILA = this.fh, items = botonsMenu(m), g = this.g, col = COLOR_CAT[m.accent || ''], desl = Math.round((1 - Math.min(1, this.t / 0.18)) * 90);
    g.clear(); g.setPosition(0, desl);
    finestra(g, EXT, Y0, WL + XL - EXT, HF + EXT_B, col); finestra(g, X0, Y0, WF + MARGE - EXT, HF + EXT_B, col); // els quadres arriben a EXT px de les vores; el text queda dins la zona segura
    // fila seleccionada a l'estil Tsubasa: cursor ▶ blanc que batega davant del text (groc) i una línia fina a sota, sense barra de color
    const ys = Y0 + YF + this.sel * FILA, bat = Math.sin(this.t * 9) * 2;
    g.fillStyle(0xffffff, 1); g.fillTriangle(X0 + 10 + bat, ys + 8, X0 + 10 + bat, ys + FILA - 11, X0 + 20 + bat, ys + (FILA - 3) / 2);
    g.lineStyle(2, col, 0.9); g.lineBetween(X0 + 26, ys + FILA - 4, X0 + WF - 12, ys + FILA - 4);
    items.forEach((it: any, i: number) => {
      const f = this.fila[i], c = this.cost[i], sel = i === this.sel, en = it.enabled !== false;
      f?.setPosition(X0 + 28, Y0 + YF + i * FILA + 7 + desl); c?.setPosition(X0 + WF - 14, Y0 + YF + i * FILA + 8 + desl);
      const clau = `${sel}${en}`; // els colors i el contorn només es refresquen quan canvia la fila (cada canvi repinta el text)
      if (f && (f as any)._k !== clau) {
        (f as any)._k = clau; f.setColor(sel ? '#ffe14a' : (en ? '#ffffff' : '#6f77a0')).setStroke('#0a0f24', 3);
        c?.setColor(sel ? '#ffffff' : (en ? '#ffe14a' : '#a0485a')).setStroke('#0a0f24', 3);
      }
    });
    this.cap.forEach((t, i) => { const f = t.getData('fila'); if (f != null) t.setPosition(X0 + WF - 50, Y0 + YF + f * FILA + 8 + desl); else t.setPosition(X0 + 14, Y0 + [12, 38][i] + desl); });
    // panell esquerre: el jugador que actua, de cos sencer (mai la cara), amb nom, rol i energia
    const p = m.actor;
    if (p) {
      this.cos.setVisible(false);                                   // sense imatge del jugador: ja es veu a dalt i és sempre la mateixa
      this.esq[0].setText(String(p.name).toUpperCase().slice(0, 10)).setPosition(XL + 8, Y0 + 22 + desl);
      this.esq[1].setText(T.energy.toUpperCase()).setPosition(XL + 8, Y0 + 44 + desl).setColor(COL.blau);
      barra(g, XL + 8, Y0 + 58, WL - 16, 9, p.stamina / p.maxStamina);
            this.estadistiques(p, m, desl);
    }
  }

  /** Les estadístiques del jugador sota l'energia, en paraules clares. A la dreta, el que ha de superar el rival
   *  (si atacas: la seva defensa o la seva parada; si defenses: el seu nivell d'atac). Verd = guanyes, vermell = perds. */
  private estadistiques(p: any, m: any, desl: number): void {
    const d = state.duel, atac = !!d && d.att === p, rival = d && atac ? d.def : (d && d.def === p ? d.att : null);
    const v = (j: any, k: string) => efectiva(j, k);
    const defensa = (j: any) => (v(j, 'ENT') + v(j, 'BLQ')) / 2, parada = (j: any) => (v(j, 'BLC') + v(j, 'DES')) / 2;
    const atacNivell = (j: any) => (v(j, 'REG') + v(j, 'PAS') + v(j, 'XUT')) / 3;
    const contra = (j: any) => (j.keeper ? parada(j) : defensa(j));
    type Fila = [string, number, number | null];
    let files: Fila[];
    if (p.keeper) files = [[T.estad.parada, parada(p), rival ? v(rival, 'XUT') : null], [T.estad.reflexos, v(p, 'DES'), rival ? v(rival, 'XUT') : null]];
    else files = atac
      ? [[T.estad.velocitat, v(p, 'PAT'), rival ? v(rival, 'PAT') : null], [T.estad.regat, v(p, 'REG'), rival ? contra(rival) : null], [T.estad.passada, v(p, 'PAS'), rival ? contra(rival) : null], [T.estad.xut, v(p, 'XUT'), rival ? contra(rival) : null]]
      : [[T.estad.velocitat, v(p, 'PAT'), rival ? v(rival, 'PAT') : null], [T.estad.defensa, defensa(p), rival ? atacNivell(rival) : null]];
    // capçalera de columnes: «TU» (el jugador que actua) i el nom del rival, damunt dels seus números
    this.esq[2].setText(rival ? 'TU' : '').setColor(COL.blau).setOrigin(1, 0).setPosition(XL + 54, Y0 + 80 + desl);
    this.est[18].setText(rival ? rival.name.toUpperCase().slice(0, 8) : '').setColor(COL.groc).setOrigin(1, 0).setPosition(XL + WL - 8, Y0 + 80 + desl);
    this.est.forEach((t, i) => { if (i < 18) t.setText(''); });
    files.forEach(([nom, mine, theirs], i) => {
      const y = Y0 + 96 + i * 30 + desl, a = Math.round(mine), b = theirs == null ? null : Math.round(theirs);
      const colA = b == null ? COL.blanc : a > b ? COL.verd : a < b ? COL.roig : COL.blanc, colB = b == null ? COL.blanc : b > a ? COL.verd : b < a ? COL.roig : COL.blanc;   // cada número en verd si guanya i en vermell si perd (també el del rival)
      this.est[i * 3].setText(nom).setColor(COL.gris).setOrigin(0, 0).setPosition(XL + 8, y);
      this.est[i * 3 + 1].setText(String(a)).setColor(colA).setOrigin(1, 0).setPosition(XL + 54, y + 9);
      this.est[i * 3 + 2].setText(b == null ? '' : String(b)).setColor(colB).setOrigin(1, 0).setPosition(XL + WL - 8, y + 9);
    });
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
    const items = botonsMenu(m), FILA = this.fh;
    for (let i = 0; i < items.length; i++) { const yy = Y0 + YF + i * FILA; if (x >= X0 && x <= X0 + WF && y >= yy - 1 && y <= yy + FILA) { this.sel = i; escullBoto(items[i], i); return true; } }
    return false;
  }
}
