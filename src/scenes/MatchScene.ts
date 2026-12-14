// Escena del partit: uneix el nucli (src/core) amb les vistes (src/ui). Cada fotograma avança la
// simulació a passos fixos de 1/60 s, llegeix l'entrada (tocs, arrossegament, teclat), dibuixa el
// visor superior (quadres de manga), el radar o el menú/narrador a baix i els efectes de juice.
// També gestiona la pausa, el descans i la pantalla final com a capes damunt del joc.
import * as Phaser from 'phaser';
import { W, H, TOP_H, COL, PAL, FONT_UI, FONT_TITOL, estilText, estilUI, rebot, seg, clampN, posaCamera, panellTallat, franja, franjaDegradat, barreja, surt } from '../ui/Estil';
import { state } from '../core/rt';
import { nouPartit, pasPartit, emet, avancaCinematica, saltaCinematica, jugadorsPista, sacadaOficial, canviaControl, iniciPartit } from '../core/MatchEngine';
import { obreMenuAccio, accioPossible, menuTactica, tornaEnrere, teclaMenu, triaCompany, cancelaEleccio } from '../core/MenuModels';
import { companysEleccio } from '../core/consultes';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { TopCinematicView } from '../ui/TopCinematicView';
import { BARRA_Y, Z } from '../ui/Estil';
import { TSUBASA } from '../look';
import { panellFusta, retol, taulo, placa, PINTURA, FUSTA } from '../ui/Fusta';
import { BottomRadarView, BOTO_ENRERE, dinsBoto, dinsRadar, metresDeRadar, ptRadar } from '../ui/BottomRadarView';
import { TacticalMenu } from '../ui/TacticalMenu';
import { Narrator } from '../ui/Narrator';
import { EscenesGuio, esGuio } from '../ui/EscenesGuio';
import { Hud } from '../ui/Hud';
import { Juice } from '../ui/Juice';
import { so, silenci, musicaEscena, musicaPas } from '../ui/Sfx';
import { enganxaPunter, suprimeClic, taps, ptr, down, hit, pressed, clics, joy } from '../input';
import { Joystick, OX as OX_JOY } from '../ui/Joystick';
import { escena } from '../escena';
import { Obertura } from '../ui/Obertura';
import { ControlObertura } from '../core/Obertura';
import { sessio, guarda } from '../core/HistoriaSessio';
import { configPartit, seguent, HISTORIA, type ConfigPartit } from '../core/Historia';

export const STEP = 1 / 60;
const FX0 = 3000;

/** Botó SALTA (només ▶▶, discret): cantonada inferior dreta del visor, només durant les cinemàtiques (no al bully). Zona tàctil ≥ 44 px amb el marge. */
const BOTO_SALTA = { x: W - 8 - 36, y: TOP_H - 8 - 28, w: 36, h: 28 };
const dinsSalta = (x: number, y: number): boolean => x >= BOTO_SALTA.x - 8 && x <= BOTO_SALTA.x + BOTO_SALTA.w + 8 && y >= BOTO_SALTA.y - 8 && y <= BOTO_SALTA.y + BOTO_SALTA.h + 8;
/** Cert si la cinemàtica actual es pot saltar amb el botó (tot menys el minijoc del bully). */
const saltable = (): boolean => state.mode === 'CINEMATICA' && !!state.cine && state.cine.kind !== 'bully';

export class MatchScene extends Phaser.Scene {
  private top!: TopCinematicView; private bottom!: BottomRadarView; private menu!: TacticalMenu; private narr!: Narrator; private guio!: EscenesGuio; private hud!: Hud; private juice!: Juice;
  private acc = 0;
  private ovl: '' | 'pause' | 'halftime' | 'results' = '';
  private ovG!: Phaser.GameObjects.Graphics; private ovT: Phaser.GameObjects.Text[] = [];
  private ovT0 = 0; private ovTit!: Phaser.GameObjects.Text;
  private joystick!: Joystick;
  private obert!: Obertura; private ctlObert = new ControlObertura();   // obertura de la retransmissió: una per partit, saltable
  private saltaG!: Phaser.GameObjects.Graphics; private saltaT!: Phaser.GameObjects.Text;
  private bullyG!: Phaser.GameObjects.Graphics; private bullyT!: Phaser.GameObjects.Text;
  /** Cert si el dit actual ha començat sobre un botó (llavors no és joystick). */
  /** Mode història: configuració del capítol (undefined al partit amistós), capítol que es juga i si és una rejugada (no canvia el progrés). */
  private cfg: ConfigPartit | undefined; private rejugada = false; private capJugat = 0;
  constructor() { super('match'); }
  init(d?: { historia?: boolean; capitol?: number }): void {
    const p = sessio.progres; this.cfg = undefined; this.rejugada = false;
    if (d?.historia && p) {
      this.rejugada = d.capitol !== undefined && d.capitol !== p.capitol || p.moment !== 'partit';
      this.capJugat = d.capitol ?? p.capitol;
      this.cfg = configPartit({ ...p, capitol: this.capJugat });
    }
  }

  create(): void {
    escena.nom = 'play'; this.acc = 0; this.ovl = ''; this.sortint = false;
    nouPartit(this.cfg); iniciPartit();
    this.cameras.main.setBackgroundColor(0x000000); posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    if (TSUBASA) panellFusta(this.add.graphics().setDepth(0), 0, 352, W, 288);   // la meitat de baix és la tanca del pavelló: taulons de fusta fosca (ui/Fusta.ts)
    else this.add.rectangle(0, 352, W, 288, 0x070a24).setOrigin(0).setDepth(0);
    this.top = new TopCinematicView(this, null as any);
    this.hud = new Hud(this);
    this.juice = new Juice(this); (this.top as any).juice = this.juice;
    this.bottom = new BottomRadarView(this); this.menu = new TacticalMenu(this); this.narr = new Narrator(this); this.guio = new EscenesGuio(this, this.top);
    this.ovG = this.add.graphics().setDepth(1000);
    this.ovT = [];   // cada create() fa textos nous: els del partit anterior ja són destruïts
    for (let i = 0; i < 15; i++) this.ovT.push(this.add.text(FX0 + W / 2, 0, '', estilUI(13)).setOrigin(0.5).setDepth(1010));
    this.ovTit = this.add.text(FX0 + W / 2, 0, '', estilText(20, COL.blanc, { fontSize: '34px', strokeThickness: 6 })).setOrigin(0.5).setDepth(1010);
    this.ovG.setPosition(FX0, 0);
    this.joystick = new Joystick(this);
    // botó SALTA: a la capa de la càmera del joystick (la darrera), perquè les càmeres del visor pinten per sobre de la principal
    this.saltaG = this.add.graphics().setDepth(4990).setPosition(OX_JOY, 0);
    this.saltaT = this.add.text(OX_JOY + BOTO_SALTA.x + BOTO_SALTA.w / 2, BOTO_SALTA.y + BOTO_SALTA.h / 2, T.saltaCine, estilUI(13)).setOrigin(0.5).setDepth(4991).setAlpha(0.6);
    this.bullyG = this.add.graphics().setDepth(950); this.bullyT = this.add.text(W / 2, 506, '', estilText(22)).setOrigin(0.5).setDepth(960);
    this.obert = new Obertura(this, this.top, state, [(this.top as any).S.cam, (this.hud as any).cam]);
    this.ctlObert = new ControlObertura();
    enganxaPunter(this);
  }

  // ---------------------------------------------------------------- bucle
  private sortint = false;
  update(_t: number, dtMs: number): void {
    if (this.sortint) return;   // ja s'ha demanat el canvi d'escena: no es dibuixa sobre objectes que es destrueixen
    this.acc += Math.min(dtMs / 1000, 0.25);
    while (this.acc >= STEP) { this.pas(STEP); this.acc -= STEP; }
    this.dibuixa(dtMs / 1000);
  }

  private pas(dt: number): void {
    if (pressed('KeyM')) silenci();
    if (this.ctlObert.actiu) { // obertura: es salta amb un toc o Enter/Espai/Esc; el joc no avança fins que acaba
      const salta = taps.length > 0 || pressed('Enter') || pressed('Space') || pressed('Escape');
      this.ctlObert.pas(dt, salta); taps.length = 0; if (salta) suprimeClic(); hit.clear(); return;
    }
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
      if (s.mode === 'CINEMATICA') { if (saltable() && dinsSalta(p.x, p.y)) saltaCinematica(); else avancaCinematica(); suprimeClic(); continue; }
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
      if ((pressed('KeyS') || pressed('Escape')) && saltable()) saltaCinematica();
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
    const tp = taps[taps.length - 1], toca = taps.length > 0; taps.length = 0;
    if (this.ovl === 'pause' && this.cfg && tp && tp.y >= 372 && tp.y <= 404) { so('clic'); hit.clear(); this.sortint = true; this.scene.start('historia'); return; }   // abandona: torna al mapa sense perdre res
    if (this.ovl === 'pause' && (toca || pressed('KeyP') || pressed('Escape'))) this.mostraCapa('');
    else if (this.ovl === 'halftime' && (toca || pressed('Enter'))) { this.mostraCapa(''); so('xiulet'); }
    else if (this.ovl === 'results' && (toca || pressed('Enter')) && this.cfg && state.gained === 'victoria') this.guanyaCapitol();
    else if (this.ovl === 'results' && (toca || pressed('Enter')) && this.cfg) this.perdCapitol();
    else if (this.ovl === 'results' && (toca || pressed('Enter'))) { nouPartit(this.cfg); iniciPartit(); this.ctlObert = new ControlObertura(); this.mostraCapa(''); }
    state.t += STEP;
  }
  /** Derrota en un partit de capítol: l'escena «Un altre cop» (la del darrer capítol, si és el cas) i es torna a jugar el mateix partit. */
  private perdCapitol(): void {
    const h = HISTORIA, id = this.capJugat >= h.capitols.length ? h.derrota_final : h.derrota;
    so('clic'); hit.clear(); this.sortint = true; this.scene.start('escena', { id, derrota: this.capJugat });
  }
  /** Victòria en un partit de capítol: el progrés avança (si no és una rejugada) i es torna al mapa. */
  private guanyaCapitol(): void {
    if (!this.rejugada && sessio.progres) guarda(seguent(sessio.progres));
    so('clic'); hit.clear(); this.sortint = true; this.scene.start('historia');
  }
  private dibuixaCapa(): void {
    const g = this.ovG; g.clear(); const t = this.ovT;
    for (const x of t) x.setText('');
    this.ovTit.setText('');
    if (!this.ovl) return;
    const tt = state.t - this.ovT0, ent = surt(seg(tt, 0, 0.28)), dy = Math.round((1 - ent) * 26), kit = (i: number) => parseInt(String(state.teams[i].kit.shirt).replace('#', ''), 16);
    g.fillGradientStyle(0x000000, 0x000000, 0x050818, 0x050818, 0.82 * ent); g.fillRect(0, 0, W, H);
    const put = (i: number, s: string, x: number, y: number, col: string, px = 13, ox = 0.5) => t[i].setFontFamily(FONT_UI).setText(s).setFontSize(px).setOrigin(ox, 0.5).setPosition(FX0 + x, y + dy).setColor(col).setAlpha(ent);
    const titol = (s: string, y: number, col: string) => this.ovTit.setText(s).setPosition(FX0 + W / 2, y + dy).setColor(col).setScale(rebot(seg(tt, 0, 0.3))).setAlpha(ent);
    // plaqueta del resultat: noms dels equips amb etiqueta del color de la samarreta i el marcador gran al centre
    const plaqueta = (y: number): void => {
      // el marcador del pavelló: caixa fosca, etiquetes del color de la samarreta i dues plaques crema amb els gols
      g.fillStyle(0x1d1b19, ent); g.fillRect(38, y + dy, 284, 62); g.fillStyle(FUSTA.vora, ent); g.fillRect(38, y + 59 + dy, 284, 3);
      g.fillStyle(kit(0), ent); g.fillRect(44, y + 6 + dy, 6, 16); g.fillStyle(kit(1), ent); g.fillRect(310, y + 6 + dy, 6, 16);
      placa(g, W / 2 - 58, y + 24 + dy, 44, 32); placa(g, W / 2 + 14, y + 24 + dy, 44, 32);
      put(0, state.teams[0].name.slice(0, 13), 56, y + 14, COL.blanc, 14, 0); put(1, state.teams[1].name.slice(0, 13), 304, y + 14, COL.blanc, 14, 1);
      for (const [i, v, x] of [[2, state.score[0], W / 2 - 36], [14, state.score[1], W / 2 + 36]]) put(i, String(v), x, y + 40, '#2a1d12', 24).setFontFamily(FONT_TITOL).setStroke('#2a1d12', 0).setShadow(0, 0, '#000', 0);
    };
    // pastilla parpellejant amb la instrucció per continuar
    const pastilla = (txt: string, y: number, idx: number): void => {
      const pul = 0.75 + 0.25 * Math.sin(tt * 5), w = 230;
      taulo(g, W / 2 - w / 2, y + dy, w, 32, FUSTA.clara, { alfa: ent }); retol(g, W / 2 - w / 2 + 4, y + 4 + dy, w - 8, 24, PINTURA.DEFENSE, ent * pul);   // rètol ocre que batega
      put(idx, txt, W / 2, y + 16, COL.blanc, 14);
    };
    if (this.ovl === 'pause') {
      panellTallat(g, 40, 240 + dy, 280, this.cfg ? 180 : 150, { accent: PAL.blau, cut: 12, alfa: ent });
      titol(T.paused.toUpperCase(), 292, COL.blanc); pastilla(T.resume, 330, 3);
      if (this.cfg) pastilla(T.historia.abandona, 374, 4);
    } else if (this.ovl === 'halftime') {
      panellTallat(g, 24, 130 + dy, 312, 360, { accent: PAL.blau, cut: 14, alfa: ent });
      retol(g, 34, 142 + dy, 292, 56, PINTURA.DRIBBLE, 0.95 * ent);
      const sense = state.historia?.regles?.sense_entrenador;   // cap. 8: sense entrenador, l'Arnau davant la pissarra en blanc
      titol(sense ? T.historia.junts : T.halftimeTitle, 172, COL.blanc); plaqueta(214);
      franja(g, 52, 300 + dy, 256, 2, PAL.groc, 0.8 * ent, 2);
      put(3, sense ? T.historia.juntsTip : state.historia ? T.historia.descans[`cap${state.historia.capitol}`] : T.halftimeTip, W / 2, 348, COL.groc, 15); t[3].setWordWrapWidth(250).setAlign('center');
      pastilla(T.halftimeKey, 420, 4);
    } else {
      const gn = state.gained, cc = gn === 'victoria' ? PAL.verd : gn === 'derrota' ? PAL.roig : PAL.groc, col = gn === 'victoria' ? COL.verd : gn === 'derrota' ? COL.roig : COL.groc;
      panellTallat(g, 24, 70 + dy, 312, 470, { accent: cc, cut: 14, alfa: ent });
      retol(g, 34, 82 + dy, 292, 64, gn === 'victoria' ? PINTURA.PASS : gn === 'derrota' ? PINTURA.SHOOT : PINTURA.DEFENSE, 0.95 * ent);
      titol(T.fin[gn], 116, COL.blanc); plaqueta(168);   // títol crema sobre el rètol pintat del resultat
      const e = state.stats;
      [[T.stats.xuts, e.xuts], [T.stats.duels, e.duelsGuanyats], [T.stats.robades, e.robades]].forEach(([n, v]: any, i: number) => {
        const y = 270 + i * 62, tot = Math.max(1, v[0] + v[1]), fa = v[0] / tot, bx = 52, bw = 256, win0 = v[0] > v[1], win1 = v[1] > v[0];
        put(3 + i, String(n), W / 2, y, COL.gris, 13);
        put(6 + i * 2, String(v[0]), 52, y + 24, win0 ? COL.blanc : COL.gris, 22, 0); put(7 + i * 2, String(v[1]), 308, y + 24, win1 ? COL.blau : COL.gris, 22, 1);
        // barra comparativa: el tros de l'usuari (color de samarreta) contra el del rival, amb un tall inclinat al mig
        const xm = bx + bw * fa, yy = y + 36 + dy;
        g.fillStyle(0x000000, 0.6 * ent); g.fillRect(bx, yy, bw, 8);
        franja(g, bx, yy, Math.max(0, xm - bx), 8, kit(0), ent * (win0 ? 1 : 0.55), 4); franja(g, xm + 5, yy, Math.max(0, bx + bw - xm - 5), 8, kit(1), ent * (win1 ? 1 : 0.55), 4);
      });
      pastilla(this.cfg ? (gn === 'victoria' ? T.historia.continuaKey : T.historia.tornaHi) : T.endKey, 486, 12);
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
    this.narr.dibuixa(esGuio(cine) ? null : cine);   // el tall de guió té el seu propi quadre de baix
    this.guio.dibuixa(cine);
    this.cameras.main.setScroll(this.juice.off.x + W / 2 - (W * Z) / 2, this.juice.off.y + H / 2 - (H * Z) / 2);   // com posaCamera, amb el tremolor
    this.joystick.dibuixa(state.mode === 'PATINATGE' && !this.ovl && joy.actiu && Math.hypot(joy.x - joy.x0, joy.y - joy.y0) > 8 ? joy : null);
    this.dibuixaBully(cine);
    this.dibuixaSalta();
    this.dibuixaCapa();
    this.obert.dibuixa(this.ctlObert.t, this.ctlObert.actiu);
  }
  /** Botó SALTA a l'extrem del visor: visible només mentre hi ha una cinemàtica que es pot saltar (no durant capes ni l'obertura). */
  private dibuixaSalta(): void {
    const g = this.saltaG; g.clear(); const v = saltable() && !this.ovl && !this.ctlObert.actiu;
    this.saltaT.setVisible(v); if (!v) return;
    g.fillStyle(0x000000, 0.25); g.fillRoundedRect(BOTO_SALTA.x, BOTO_SALTA.y, BOTO_SALTA.w, BOTO_SALTA.h, 8);   // només una ombra suau perquè les fletxes es llegeixin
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
