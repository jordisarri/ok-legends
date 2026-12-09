// Escena del partit: uneix el nucli (src/core) amb les vistes (src/ui). Cada fotograma avança la
// simulació a passos fixos de 1/60 s, llegeix l'entrada (tocs, arrossegament, teclat), dibuixa el
// visor superior (quadres de manga), el radar o el menú/narrador a baix i els efectes de juice.
// També gestiona la pausa, el descans i la pantalla final com a capes damunt del joc.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, rebot, seg, clampN, posaCamera } from '../ui/Estil';
import { state } from '../core/rt';
import { nouPartit, pasPartit, emet, avancaCinematica, jugadorsPista, sacadaOficial, canviaControl } from '../core/MatchEngine';
import { obreMenuAccio, accioPossible, menuTactica, tornaEnrere, teclaMenu, triaCompany, cancelaEleccio } from '../core/MenuModels';
import { companysEleccio } from '../core/consultes';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { TopCinematicView } from '../ui/TopCinematicView';
import { BARRA_Y } from '../ui/Estil';
import { TSUBASA } from '../look';
import { BottomRadarView, BOTO_ENRERE, dinsBoto, dinsRadar, metresDeRadar, ptRadar } from '../ui/BottomRadarView';
import { TacticalMenu } from '../ui/TacticalMenu';
import { Narrator } from '../ui/Narrator';
import { Hud } from '../ui/Hud';
import { Juice } from '../ui/Juice';
import { so, silenci, musicaEscena, musicaPas } from '../ui/Sfx';
import { enganxaPunter, suprimeClic, taps, ptr, down, hit, pressed, clics, joy } from '../input';
import { Joystick } from '../ui/Joystick';
import { escena } from '../escena';

export const STEP = 1 / 60;
const FX0 = 3000;

export class MatchScene extends Phaser.Scene {
  private top!: TopCinematicView; private bottom!: BottomRadarView; private menu!: TacticalMenu; private narr!: Narrator; private hud!: Hud; private juice!: Juice;
  private acc = 0;
  private ovl: '' | 'pause' | 'halftime' | 'results' = '';
  private ovG!: Phaser.GameObjects.Graphics; private ovT: Phaser.GameObjects.Text[] = [];
  private ovT0 = 0;
  private joystick!: Joystick;
  private bullyG!: Phaser.GameObjects.Graphics; private bullyT!: Phaser.GameObjects.Text;
  /** Cert si el dit actual ha començat sobre un botó (llavors no és joystick). */
  constructor() { super('match'); }

  create(): void {
    escena.nom = 'play'; this.acc = 0; this.ovl = '';
    nouPartit(); sacadaOficial(0, 'inici');
    this.cameras.main.setBackgroundColor(0x000000); posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    this.add.rectangle(0, 352, W, 288, TSUBASA ? 0x000000 : 0x070a24).setOrigin(0).setDepth(0);
    this.top = new TopCinematicView(this, null as any);
    this.hud = new Hud(this);
    this.juice = new Juice(this); (this.top as any).juice = this.juice;
    this.bottom = new BottomRadarView(this); this.menu = new TacticalMenu(this); this.narr = new Narrator(this);
    this.ovG = this.add.graphics().setDepth(1000);
    for (let i = 0; i < 9; i++) this.ovT.push(this.add.text(FX0 + W / 2, 0, '', estilText(8)).setOrigin(0.5).setDepth(1010));
    this.ovG.setPosition(FX0, 0);
    this.joystick = new Joystick(this);
    this.bullyG = this.add.graphics().setDepth(950); this.bullyT = this.add.text(W / 2, 506, '', estilText(22)).setOrigin(0.5).setDepth(960);
    enganxaPunter(this);
  }

  // ---------------------------------------------------------------- bucle
  update(_t: number, dtMs: number): void {
    this.acc += Math.min(dtMs / 1000, 0.25);
    while (this.acc >= STEP) { this.pas(STEP); this.acc -= STEP; }
    this.dibuixa(dtMs / 1000);
  }

  private pas(dt: number): void {
    if (pressed('KeyM')) silenci();
    if (this.ovl) { this.entradaCapa(); this.juice.update(dt, state.t); hit.clear(); return; }
    if (this.juice.parada > 0) { this.juice.parada -= dt; state.t += dt; }
    else { this.entrada(); if (!this.ovl) pasPartit(dt); } // si ha obert la pausa, aquest pas no es juga
    const cua = state.fxq; state.fxq = []; this.juice.consumeix(cua);
    if (cua.some((e: any) => e.t === 'GOL')) this.hud.cop();
    this.juice.update(dt, state.t);
    if (state.sceneReq) { this.mostraCapa(state.sceneReq); state.sceneReq = null; }
    hit.clear();
  }

  /** Tocs, arrossegament i teclat durant el joc. */
  private entrada(): void {
    const s = state;
    while (taps.length) {
      const p = taps.shift()!;
      if (s.mode === 'DUEL') { if (s.eligeixCompany) this.trobaCompany(p); else this.menu.toc(p.x, p.y); suprimeClic(); continue; }
      if (s.mode === 'CINEMATICA') { avancaCinematica(); suprimeClic(); continue; }
      if (s.mode !== 'PATINATGE') continue;
      if (dinsRadar(p.x, p.y)) { const q = jugadorsPista(0).filter((j: any) => !j.keeper).map((j: any) => ({ j, d: Math.hypot(ptRadar(j.x, j.y).x - p.x, ptRadar(j.x, j.y).y - p.y) })).sort((a: any, b: any) => a.d - b.d)[0]; if (q && q.d < 24 && q.j !== s.ctrl) { canviaControl(q.j); suprimeClic(); } }   // toc a un company al mapa: passes a controlar-lo
    }
    // un clic net (no un arrossegament) a la part de dalt obre el menú d'accions; arrossegar és per moure el jugador pel mapa
    const nets = clics.splice(0);
    // un toc net (a qualsevol lloc, també al mapa) és ACCIÓ: obre el menú si hi ha acció possible; no mou ningú
    if (s.mode === 'PATINATGE' && nets.length > 0) { if (accioPossible()) { obreMenuAccio(); return; } so('no'); }
    s.dit = s.mode === 'PATINATGE' && joy.actiu;
    if (s.mode === 'PATINATGE') {
      // joystick virtual: llisca el dit (fora dels botons) i el jugador patina en aquella direcció; la direcció és la del mapa i de l'acció
      // (dreta de la pantalla = cap a la porteria rival, avall = cap a la càmera)
      const jdx = joy.x - joy.x0, jdy = joy.y - joy.y0, jd = Math.hypot(jdx, jdy);
      if (joy.actiu && jd > 8 && s.ctrl) { const k = 4 / jd; s.target = { x: clampN(s.ctrl.x + jdy * k, 1, 19), y: clampN(s.ctrl.y - jdx * k, 1.2, 38.8) }; }
      if (pressed('KeyP') || pressed('Escape')) { this.mostraCapa('pause'); return; }
      if ((pressed('Space') || pressed('Enter')) && accioPossible()) obreMenuAccio();
      if (pressed('Tab') || pressed('KeyQ') || pressed('KeyC')) canviaControl();   // canvi de jugador controlat (defensant)
      const dx = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0), dy = (down.has('ArrowDown') ? 1 : 0) - (down.has('ArrowUp') ? 1 : 0);
      if ((dx || dy) && s.ctrl) s.target = { x: clampN(s.ctrl.x + dy * 4, 1, 19), y: clampN(s.ctrl.y - dx * 4, 1.2, 38.8) };   // mateixa orientació que el mapa: dreta = cap a la porteria rival
    } else if (s.mode === 'CINEMATICA') {
      if (pressed('Space') || pressed('Enter')) avancaCinematica();
    } else if (s.mode === 'DUEL' && s.eligeixCompany) {
      if (pressed('Escape') || pressed('Backspace')) cancelaEleccio();
      this.teclatCompany();
    } else if (s.mode === 'DUEL') {
      if (pressed('ArrowUp')) this.menu.mou(-1); if (pressed('ArrowDown')) this.menu.mou(1);
      if (pressed('Enter') || pressed('Space')) this.menu.confirma();
      for (let i = 0; i < 9; i++) if (pressed('Digit' + (i + 1))) teclaMenu(i);
      if (pressed('Escape') || pressed('Backspace')) tornaEnrere();
    }
  }

  /** Elecció del company de la passada amb el teclat: les fletxes salten al company més a prop en aquella direcció del mapa; Enter/Espai el confirma. */
  private teclatCompany(): void {
    const e = state.eligeixCompany; if (!e) return;
    const cands = companysEleccio(e.d.att, !!ACT[e.id].wall);
    if (!cands.length) return;
    if (!cands.includes(e.sel)) e.sel = cands.reduce((m: any, c: any) => (Math.hypot(c.x - e.d.att.x, c.y - e.d.att.y) < Math.hypot(m.x - e.d.att.x, m.y - e.d.att.y) ? c : m), cands[0]);
    const dir: [number, number] | null = pressed('ArrowLeft') ? [-1, 0] : pressed('ArrowRight') ? [1, 0] : pressed('ArrowUp') ? [0, -1] : pressed('ArrowDown') ? [0, 1] : null;
    if (dir) {
      const q0 = ptRadar(e.sel.x, e.sel.y); let millor: any = null, md = 1e9;
      for (const c of cands) {
        if (c === e.sel) continue; const q = ptRadar(c.x, c.y), dx = q.x - q0.x, dy = q.y - q0.y, d = Math.hypot(dx, dy) || 1e-3, cosA = (dx * dir[0] + dy * dir[1]) / d;
        if (cosA < 0.35) continue; const cost = d * (2 - cosA); if (cost < md) { md = cost; millor = c; }   // prefereix el que és més a prop i més alineat
      }
      if (millor) e.sel = millor;
    }
    if (pressed('Enter') || pressed('Space')) triaCompany(e.sel);
  }

  /** Elecció del company de la passada: toc a «Enrere» o al company més proper al toc (dins d'un marge generós). */
  private trobaCompany(p: { x: number; y: number }): void {
    if (dinsBoto(BOTO_ENRERE, p.x, p.y)) { cancelaEleccio(); return; }
    const e = state.eligeixCompany; let millor: any = null, md = 34;
    for (const c of companysEleccio(e.d.att, !!ACT[e.id].wall)) { const q = ptRadar(c.x, c.y), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < md) { md = d; millor = c; } }
    if (millor) triaCompany(millor);
  }

  // ---------------------------------------------------------------- capes (pausa, descans, final)
  private mostraCapa(c: '' | 'pause' | 'halftime' | 'results'): void { this.ovl = c; this.ovT0 = state.t; escena.nom = c === '' ? 'play' : c; taps.length = 0; clics.length = 0; if (c === 'results') so('gol'); }
  private entradaCapa(): void {
    const toca = taps.length > 0; taps.length = 0;
    if (this.ovl === 'pause' && (toca || pressed('KeyP') || pressed('Escape'))) this.mostraCapa('');
    else if (this.ovl === 'halftime' && (toca || pressed('Enter'))) { this.mostraCapa(''); so('xiulet'); }
    else if (this.ovl === 'results' && (toca || pressed('Enter'))) { nouPartit(); sacadaOficial(0, 'inici'); this.mostraCapa(''); }
    state.t += STEP;
  }
  private dibuixaCapa(): void {
    const g = this.ovG; g.clear(); const t = this.ovT;
    for (const x of t) x.setText('');
    if (!this.ovl) return;
    g.fillStyle(0x000000, 0.72); g.fillRect(0, 0, W, H);
    const k = rebot(seg(state.t - this.ovT0, 0, 0.3)), put = (i: number, s: string, y: number, col: string, esc = 1) => t[i].setText(s).setPosition(FX0 + W / 2, y).setColor(col).setScale(esc);
    if (this.ovl === 'pause') { put(0, T.paused.toUpperCase(), 280, COL.blanc, 2 * k); put(1, T.resume, 340, COL.groc); }
    else if (this.ovl === 'halftime') {
      put(0, T.halftimeTitle, 200, COL.blau, 2 * k); put(1, `${state.teams[0].name.toUpperCase()}  ${state.score[0]}-${state.score[1]}  ${state.teams[1].name.toUpperCase().slice(0, 12)}`, 270, COL.blanc);
      put(2, T.halftimeTip, 320, COL.groc); put(3, T.halftimeKey, 420, COL.blanc);
    } else {
      const gn = state.gained, col = gn === 'victoria' ? COL.verd : gn === 'derrota' ? COL.roig : COL.groc;
      put(0, T.fin[gn], 150, col, 2 * k); put(1, `${state.teams[0].name.toUpperCase()}  ${state.score[0]}-${state.score[1]}  ${state.teams[1].name.toUpperCase().slice(0, 12)}`, 210, COL.blanc);
      const e = state.stats;
      [[T.stats.xuts, e.xuts], [T.stats.duels, e.duelsGuanyats], [T.stats.robades, e.robades]].forEach(([n, v]: any, i: number) => put(2 + i, `${v[0]}   ${String(n).toUpperCase()}   ${v[1]}`, 270 + i * 22, COL.gris));
      put(5, T.endKey, 400, COL.blanc);
    }
  }

  // ---------------------------------------------------------------- dibuix
  private dibuixa(dt: number): void {
    const s = state, m = s.mode, cine = m === 'CINEMATICA' ? s.cine : null;
    this.top.actualitza();
    { // música: tens als últims 15 s, un xut o cara a cara a punt o una cinemàtica de gol; si no, el tema del partit
      const gol = state.mode === 'CINEMATICA' && state.cine?.kind === 'goal', tens = (!state.golden && state.clock <= 15) || (state.mode === 'DUEL' && (state.duel?.kind === 'shot' || state.duel?.special));
      musicaEscena(gol ? 'gol' : tens ? 'perill' : 'partit'); musicaPas();
    }
    this.hud.actualitza(dt);
    this.bottom.mostra((TSUBASA && m === 'CINEMATICA') || m === 'PATINATGE' && !this.ovl || (this.ovl !== '' && m === 'PATINATGE') || !!s.eligeixCompany);
    this.bottom.dibuixa(0);
    this.menu.dibuixa(dt);
    this.narr.dibuixa(cine);
    this.cameras.main.setScroll(this.juice.off.x - W / 2, this.juice.off.y - H / 2);
    this.joystick.dibuixa(state.mode === 'PATINATGE' && !this.ovl && joy.actiu && Math.hypot(joy.x - joy.x0, joy.y - joy.y0) > 8 ? joy : null);
    this.dibuixaBully(cine);
    this.dibuixaCapa();
  }
  /** Botó gran del minijoc del bully (a la part de baix; qualsevol toc compta): batega i es fa petit en prémer. */
  private dibuixaBully(c: any): void {
    const g = this.bullyG; g.clear();
    if (!c || c.kind !== 'bully') { this.bullyT.setText(''); return; }
    const r = 78 - c.puls * 10, cx = W / 2, cy = 506;
    g.fillStyle(0x000000, 0.6); g.fillRect(0, 352, W, 288);
    g.fillStyle(0x0a0f2c, 1); g.fillCircle(cx, cy + 6, r + 8); g.fillStyle(0xffe14a, 1); g.fillCircle(cx, cy, r); g.lineStyle(6, 0xffffff, 1); g.strokeCircle(cx, cy, r - 6);
    this.bullyT.setText(T.bullyBoto).setPosition(cx, cy).setScale(1 - c.puls * 0.15).setColor('#0a0f2c');
  }
}
