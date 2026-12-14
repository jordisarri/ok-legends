// Menú tàctic, estil «la tanca del pavelló» (ui/Fusta.ts): panell esquerre de taulons amb el jugador (placa amb el dorsal, nom,
// energia amb el cost de l'opció triada i les estadístiques contra el rival) i panell dret amb la llista d'opcions: cada fila és un
// tauló amb un rètol pintat del color de la categoria, el pronòstic en una placa crema i el cost d'energia; la triada té la vora groga.
// Entra i surt amb un lliscament suau. Mostra només el MODEL que construeix el nucli (core/MenuModels.ts); no decideix res de la partida.
import * as Phaser from 'phaser';
import { COL, TEXT_MIN, COLOR_CAT, MARGE, BAIX_Y, PAL, FONT_TITOL, estilUI, finestra, barra, barraCost, franja, barreja, surt, cssDe, fp } from './Estil';
import { FUSTA, PINTURA, TINTA, taulo, retol, placa, voraTriada } from './Fusta';
import { state } from '../core/rt';
import { botonsMenu, menuActual, escullBoto } from '../core/MenuModels';
import { emet } from '../core/MatchEngine';
import { efectiva } from '../core/consultes';
import { T } from '../i18n/ca';
import { spriteJugador, TEX } from './VectorArt';
import { ajustaSprite } from './Sprites';

void spriteJugador; void TEX; void ajustaSprite;

/** Disposició dins la zona segura (MARGE a cada costat, a 22 px del baix): panell del jugador a l'esquerra i llista d'opcions a la dreta. */
/** Distància dels quadres a les vores de la pantalla (el text segueix a MARGE) i allargament cap avall. */
const EXT = 6, EXT_B = 16;
const XL = MARGE, WL = 110, X0 = XL + WL + 4, Y0 = BAIX_Y, WF = 360 - MARGE - X0, HF = 230, YF = 48;
/** Durades (s) de l'entrada i de la sortida del menú. */
const T_ENTRA = 0.22, T_SURT = 0.16;
const KIT0 = (): number => parseInt(String(state.teams[0].kit.shirt).replace('#', ''), 16);
const clarCol = (c: number): boolean => 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255) > 150;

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
  /** Alçada de cada fila: 46 px fins a 4 opcions, 38 amb 5 i 32 amb 6 perquè hi càpiguen. */
  private fh = 46;
  /** Entrada curta (0,22 s); si ve d'un submenú ja visible el lliscament és més curt. */
  private lleu = false;
  /** Segons que queden de l'animació de sortida (0 = no en curs) i còpia de les files per dibuixar-la. */
  private surt = 0;
  private items: any[] = [];
  private files: [string, number, number | null][] = []; private rival: any = null;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.ajuda = scene.add.text(0, 0, '', estilUI(11, COL.gris)).setVisible(false);
    this.esq = [0, 1, 2, 3, 4].map(() => scene.add.text(0, 0, '', estilUI(12, COL.blanc)).setDepth(90));
    this.est = Array.from({ length: 19 }, (_, i) => scene.add.text(0, 0, '', estilUI(i === 18 ? 10 : (i % 3 === 0 ? 10 : 17), COL.blanc)).setDepth(90));
    this.cos = scene.add.image(0, 0, 'fons_color').setDepth(90).setVisible(false);
    this.mostra(false);
  }

  mostra(v: boolean): void {
    this.visible = v; this.g.setVisible(v); this.ajuda.setVisible(v); this.cos.setVisible(false);
    for (const t of [...this.esq, ...this.est, ...this.fila, ...this.cost, ...this.cap]) t.setVisible(v);
  }

  private reconstrueix(m: any): void {
    for (const t of [...this.fila, ...this.cost, ...this.cap]) t.destroy();
    this.fila = []; this.cost = []; this.cap = [];
    const items = botonsMenu(m); this.items = items;
    this.fh = Math.min(46, Math.floor((HF + EXT_B - YF - 10) / items.length));
    const gran = this.fh >= 38 ? 17 : 15;
    this.cap.push(this.scene.add.text(X0 + 14, Y0 + 9, m.title || '', estilUI(17, COL.blanc, { fontFamily: FONT_TITOL, strokeThickness: 4 })).setDepth(90));
    this.cap.push(this.scene.add.text(X0 + 14, Y0 + 30, m.sub || '', estilUI(11, COL.groc)).setDepth(90));
    items.forEach((it: any, i: number) => {
      const pron = !!it.pron, lloc = (pron ? X0 + WF - 100 : X0 + WF - 56) - (X0 + 4 + this.fh - 2 + 6);   // ample lliure per a l'etiqueta
      const f = this.scene.add.text(0, 0, String(it.label), estilUI(gran - 2, it.enabled === false ? TINTA.apagat : TINTA.text, { fontFamily: FONT_TITOL, strokeThickness: 3 })).setOrigin(0, 0.5).setDepth(90);
      for (let px = gran; f.width > lloc && px > TEXT_MIN - 1; px--) f.setFontSize(px);   // etiquetes llargues: la lletra s'encongeix per no xocar amb el pronòstic ni el cost
      this.fila.push(f);
      if (it.pron) this.cap.push(this.scene.add.text(0, 0, `${Math.round(it.pron.p * 100)}%`, estilUI(12, ['#a3261f', '#8a5a00', '#2f6b1f'][it.pron.nivell], { fontFamily: FONT_TITOL, strokeThickness: 0, shadow: { offsetX: 0, offsetY: 0, color: '#0000', blur: 0 } })).setOrigin(0.5, 0.5).setDepth(90).setData('fila', i));   // pronòstic en una placa crema: vermell difícil, ocre igualat, verd favorable
      if (it.desc) this.cap.push(this.scene.add.text(0, 0, String(it.desc), estilUI(10, '#efe2c4')).setOrigin(0, 0.5).setDepth(90).setData('desc', i));   // explicació curta sota l'etiqueta (p. ex. el pro i el contra d'un plantejament)
      const c = /Energia (\d+)/.exec(it.sub || '');
      this.cost.push(this.scene.add.text(0, 0, c ? c[1] : '', estilUI(12, it.enabled === false ? '#ffb3a3' : TINTA.text, { fontFamily: FONT_TITOL })).setOrigin(1, 0.5).setDepth(90));
    });
    this.sel = Math.max(0, items.findIndex((it: any) => it.enabled !== false));
    this.t = 0;
  }

  /** Cada fotograma: dibuixa el menú actual (entrada, sortida i fila triada). */
  dibuixa(dt: number): void {
    const m = menuActual(), actiu = state.mode === 'DUEL' && !!m && !state.eligeixCompany;
    let k: number;   // 0..1: com de present és el menú (entrada i sortida suaus)
    if (!actiu) {
      if (!this.visible || !this.actual) { if (this.visible) this.mostra(false); return; }
      if (this.surt <= 0) this.surt = T_SURT;
      this.surt -= dt; if (this.surt <= 0) { this.surt = 0; this.actual = null; this.mostra(false); return; }
      k = this.surt / T_SURT;
    } else {
      this.surt = 0;
      if (!this.visible) { this.mostra(true); this.lleu = false; } else if (this.actual !== m) this.lleu = true;
      if (this.actual !== m) { this.actual = m; this.reconstrueix(m); }
      this.t += dt; k = Math.min(1, this.t / (this.lleu ? 0.12 : T_ENTRA));
    }
    const FILA = this.fh, items = actiu ? botonsMenu(m) : this.items, g = this.g, mm = this.actual, cat = mm.accent || '', col = COLOR_CAT[cat], ease = surt(k);
    const desl = Math.round((1 - ease) * (actiu ? (this.lleu ? 14 : 70) : 40)), alfa = actiu ? Math.min(1, ease * 1.4) : k;
    g.clear(); g.setPosition(0, desl); g.setAlpha(alfa);
    const tri = actiu ? -1 : (state.menuTriat ?? -1);   // fila triada (durant la sortida es queda il·luminada: feedback de «premut»)
    finestra(g, EXT, Y0, WL + XL - EXT, HF + EXT_B, col); finestra(g, X0, Y0, WF + MARGE - EXT, HF + EXT_B, col); // els quadres arriben a EXT px de les vores; el text queda dins la zona segura

    // capçalera de la llista: una ratlla pintada del color de la categoria sota el títol
    retol(g, X0 + 14, Y0 + 44, WF - 24, 3, PINTURA[cat] ?? PINTURA['']);

    // filtre de cost: l'energia que costa l'opció triada
    const itSel = items[this.sel], cSel = /Energia (\d+)/.exec(itSel?.sub || ''), costSel = cSel ? +cSel[1] : 0;

    items.forEach((it: any, i: number) => {
      const y = Y0 + YF + i * FILA, h = FILA - 4, en = it.enabled !== false, sel = actiu ? i === this.sel : i === tri, cc = it.accent !== undefined ? (COLOR_CAT[it.accent] ?? col) : col, x = X0 + 4, w = WF + MARGE - EXT - 8;
      const cy = y + h / 2, dx = sel ? -6 : 0, pint = PINTURA[it.accent ?? cat] ?? PINTURA[''];
      // tauló de la tanca i rètol pintat: el triat surt endavant, amb la pintura més viva i la vora groga; sense energia, la pintura és gairebé esborrada
      taulo(g, x + dx, y, w, h, [FUSTA.clara, 0xbf9660, 0xc99f68, 0xb98f5b][i % 4]);
      retol(g, x + dx + 4, y + 3, w - 8, h - 6, sel ? barreja(pint, 0xffffff, !actiu ? 0.3 : 0.12) : pint, en ? 1 : 0.28);
      if (sel) voraTriada(g, x + dx, y, w, h, 0.75 + 0.25 * Math.sin(this.t * 9));
      if (it.pron) placa(g, X0 + WF - 81 + dx, cy - 9, 40, 18);   // placa del pronòstic (el % és un text a sobre)
      if (this.cost[i]?.text) { // cost: llamp crema i el número
        const bx = X0 + WF - 12 + dx - this.cost[i].width - 11; g.fillStyle(en ? FUSTA.crema : 0xffb3a3, 1); fp(g, [{ x: bx + 6, y: cy - 6 }, { x: bx, y: cy + 1 }, { x: bx + 4, y: cy + 1 }, { x: bx + 2, y: cy + 7 }, { x: bx + 9, y: cy - 1 }, { x: bx + 5, y: cy - 1 }], true);
      }
      const f = this.fila[i], c = this.cost[i];
      f?.setPosition(x + dx + 14, y + h / 2 + 0.5 + desl - (it.desc ? 7 : 0)).setAlpha(alfa); c?.setPosition(X0 + WF - 12 + dx, y + h / 2 + 0.5 + desl).setAlpha(alfa);
      const clau = `${sel}${en}${actiu}`; // els colors només es refresquen quan canvia la fila
      if (f && (f as any)._k !== clau) {
        (f as any)._k = clau; f.setColor(en ? TINTA.text : TINTA.apagat).setStroke(TINTA.vora, 3);
        c?.setColor(en ? TINTA.text : '#ffb3a3').setStroke(TINTA.vora, 3);
      }
    });
    this.cap.forEach((t, i) => {
      const f = t.getData('fila'), dsc = t.getData('desc'); t.setAlpha(alfa);
      const dxs = (actiu ? this.sel : (state.menuTriat ?? -1)) === (dsc ?? f) ? -6 : 0;
      if (dsc != null) t.setPosition(X0 + 4 + 14 + dxs, Y0 + YF + dsc * FILA + (FILA - 4) / 2 + 9 + desl);
      else if (f != null) t.setPosition(X0 + WF - 61 + dxs, Y0 + YF + f * FILA + (FILA - 4) / 2 + 1 + desl);
      else t.setPosition(X0 + 14, Y0 + [8, 30][i] + desl);
    });

    // panell esquerre: el jugador que actua, amb dorsal, nom, energia (i cost de l'opció triada) i estadístiques
    const p = mm.actor;
    if (p) {
      this.cos.setVisible(false);
      const kit = KIT0(), cl = clarCol(kit);
      placa(g, XL + 2, Y0 + 10, 30, 24);   // placa del dorsal, amb el número pintat del color de la samarreta
      this.esq[3].setText(String(p.number ?? '')).setFontFamily(FONT_TITOL).setColor(cl ? '#2a1d12' : cssDe(kit)).setStroke(TINTA.vora, cl ? 0 : 0).setShadow(0, 0, '#0000', 0).setFontSize(15).setOrigin(0.5).setPosition(XL + 17, Y0 + 21 + desl).setAlpha(alfa);
      this.esq[0].setText(String(p.name).slice(0, 10)).setFontFamily(FONT_TITOL).setFontSize(14).setOrigin(0, 0.5).setPosition(XL + 38, Y0 + 22 + desl).setAlpha(alfa);
      this.esq[1].setText(T.energy).setFontSize(TEXT_MIN).setOrigin(0, 0.5).setPosition(XL + 6, Y0 + 44 + desl).setColor(COL.blau).setAlpha(alfa);
      this.esq[4].setText(String(Math.round(p.stamina))).setFontSize(TEXT_MIN).setOrigin(1, 0.5).setPosition(XL + WL - 6, Y0 + 44 + desl).setColor(costSel > p.stamina ? COL.roig : COL.blanc).setAlpha(alfa);
      barraCost(g, XL + 4, Y0 + 52, WL - 8, 11, p.stamina, p.maxStamina, actiu ? costSel : 0, this.t);
      this.estadistiques(p, g, desl, actiu, alfa);
    }
  }

  /** Les estadístiques del jugador sota l'energia, en paraules clares. A la dreta, el que ha de superar el rival
   *  (si atacas: la seva defensa o la seva parada; si defenses: el seu nivell d'atac). Verd i fletxa amunt = guanyes, vermell i fletxa avall = perds. */
  private estadistiques(p: any, g: Phaser.GameObjects.Graphics, desl: number, actiu: boolean, alfa: number): void {
    if (actiu) {
      const d = state.duel, atac = !!d && d.att === p, rival = d && atac ? d.def : (d && d.def === p ? d.att : null);
      const v = (j: any, k: string) => efectiva(j, k);
      const defensa = (j: any) => (v(j, 'ENT') + v(j, 'BLQ')) / 2, parada = (j: any) => (v(j, 'BLC') + v(j, 'DES')) / 2;
      const atacNivell = (j: any) => (v(j, 'REG') + v(j, 'PAS') + v(j, 'XUT')) / 3;
      const contra = (j: any) => (j.keeper ? parada(j) : defensa(j));
      type Fila = [string, number, number | null];
      const energia: Fila = [T.energy, p.stamina, rival && !rival.keeper ? rival.stamina : null];   // l'energia del rival a la vista: un rival cansat defensa pitjor (factorEnergia)
      const files: Fila[] = p.keeper ? [[T.estad.parada, parada(p), rival ? v(rival, 'XUT') : null], [T.estad.reflexos, v(p, 'DES'), rival ? v(rival, 'XUT') : null]] : atac
        ? [rival && !rival.keeper ? energia : [T.estad.velocitat, v(p, 'PAT'), null], [T.estad.regat, v(p, 'REG'), rival ? contra(rival) : null], [T.estad.passada, v(p, 'PAS'), rival ? contra(rival) : null], [T.estad.xut, v(p, 'XUT'), rival ? contra(rival) : null]]
        : [rival ? energia : [T.estad.velocitat, v(p, 'PAT'), null], [T.estad.defensa, defensa(p), rival ? atacNivell(rival) : null]];
      this.files = files; this.rival = rival;
    }
    const files = this.files, rival = this.rival, XR = XL + WL - 8, XM = XL + 56;
    // capçalera de columnes: «TU» (el jugador que actua) i el nom del rival, damunt dels seus números
    if (rival) { g.fillStyle(FUSTA.vora, 0.55); g.fillRect(XL + 2, Y0 + 70, WL - 4, 15); }
    this.esq[2].setText(rival ? T.tu : '').setFontSize(TEXT_MIN).setColor(COL.blau).setOrigin(1, 0.5).setPosition(XM, Y0 + 78 + desl).setAlpha(alfa);
    this.est[18].setText(rival ? rival.name.slice(0, 8) : '').setFontSize(TEXT_MIN).setColor(COL.groc).setOrigin(1, 0.5).setPosition(XR, Y0 + 78 + desl).setAlpha(alfa);
    this.est.forEach((t, i) => { if (i < 18) t.setText(''); });
    files.forEach(([nom, mine, theirs], i) => {
      const y = Y0 + 90 + i * 34, a = Math.round(mine), b = theirs == null ? null : Math.round(theirs);
      const colA = b == null ? COL.blanc : a > b ? COL.verd : a < b ? COL.roig : COL.blanc, colB = b == null ? COL.blanc : b > a ? COL.verd : b < a ? COL.roig : COL.blanc;   // cada número en verd si guanya i en vermell si perd (també el del rival)
      g.fillStyle(FUSTA.vora, 0.5); g.fillRect(XL + 6, y + 31, WL - 12, 1);
      this.est[i * 3].setText(nom).setFontSize(TEXT_MIN).setColor(COL.gris).setOrigin(0, 0.5).setPosition(XL + 8, y + 5 + desl).setAlpha(alfa);
      const ta = this.est[i * 3 + 1].setText(String(a)).setFontFamily(FONT_TITOL).setFontSize(15).setColor(colA).setOrigin(1, 0.5).setPosition(XM, y + 21 + desl).setAlpha(alfa);
      const tb = this.est[i * 3 + 2].setText(b == null ? '' : String(b)).setFontFamily(FONT_TITOL).setFontSize(15).setColor(colB).setOrigin(1, 0.5).setPosition(XR, y + 21 + desl).setAlpha(alfa);
      if (b != null && a !== b) { // forma, no només color: triangle amunt (guanyes) o avall (perds) al costat de cada número
        const tri = (cx: number, guanya: boolean) => { const cy = y + 21; g.fillStyle(guanya ? 0xa6e07a : 0xff7a5c, 1); if (guanya) g.fillTriangle(cx - 4, cy + 3, cx + 4, cy + 3, cx, cy - 4); else g.fillTriangle(cx - 4, cy - 3, cx + 4, cy - 3, cx, cy + 4); };
        tri(XM - ta.width - 7, a > b); tri(XR - tb.width - 7, b > a);
      }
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
    for (let i = 0; i < items.length; i++) { const yy = Y0 + YF + i * FILA; if (x >= X0 && x <= X0 + WF + MARGE && y >= yy - 1 && y <= yy + FILA) { this.sel = i; escullBoto(items[i], i); return true; } }
    return false;
  }
}
void barra; void PAL; void franja;
