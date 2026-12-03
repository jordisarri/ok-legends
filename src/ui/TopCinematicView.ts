// Meitat superior (55%): el visor del partit. En joc, una vista lateral de la pista amb els jugadors
// que són a prop (sense grades). Les jugades es conten en BEATS: cada beat té una frase del narrador
// (ui/Guio.ts) i una imatge amb càmera d'anime (gir, ampliació, primers plans i perspectiva forçada:
// el que és a prop és enorme i el que és lluny, minúscul), mai de front o de perfil pla.
//
// Regles de composició (totes les jugades):
//  - DIRECCIÓ: l'equip de l'usuari ataca cap a la dreta (com al radar) i el rival cap a l'esquerra. Cada
//    escena es dibuixa en coordenades «normalitzades» (l'atac sempre cap a +x) i es mirallitza si
//    ataca el rival (N(), spn(), camN()). Qui ataca mira cap a l'atac, qui defensa mira cap a la seva porteria.
//  - INTERCEPCIÓ: el defensa que talla una passada és exactament a la trajectòria de la pilota; si la
//    passada arriba, és fora del carril.
//  - XUT: l'escena del xutador no mostra mai la porteria; la pilota en surt volant i un únic tall porta a
//    la porteria amb el porter. La pilota en vol avança sola (core/Beats.ts): la narració no l'atura.
// Els efectes (línies de velocitat, flaix) només hi són als xuts especials i als gols.
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { W, TOP_H, COL, FONT_TITOL, seg, rebot, suau, hashN } from './Estil';
import type { Pla } from '../core/Plans';
import { state, tune } from '../core/rt';
import { jugadorsPista, dist } from '../core/MatchEngine';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';
import { Juice } from './Juice';
import { spriteJugador, spriteBola } from './VectorArt';
import { so } from './Sfx';
import { puntaEstic, posicioNumero, PX, BASE } from './Sprites';
import { beatPla, finalAuto } from '../core/Beats';
import { PAD } from './PanelSlot';

const S_M = 26;                                        // píxels per metre a la vista lateral
const FOCUS_X = 180;                                   // la bola/portador queda al centre
const YB = (xm: number) => 236 + (xm / 20) * 84;       // línia de terra segons la profunditat (amplada de la pista)
/**
 * Mida d'un jugador segons la línia on té els peus (perspectiva única per a totes les escenes): més avall = més a prop = més gran.
 * Així la proporció amb la tanca de fusta (que no canvia) és sempre la mateixa i el jugador és més alt que la valla; el dramatisme
 * es fa amb el zoom de la càmera, no canviant la mida del jugador. A y = 190 (peus al peu de la tanca) fa 2,0; a y = 322, 3,4.
 */
const ESC_Y = (yb: number): number => (TSUBASA ? 0.0092 : 0.01056) * yb;   // a l'aspecte Tsubasa el jugador és de mida mitjana (~45 % de l'escenari)
const OBJ_XUT: Record<string, [number, number]> = { x_ras: [-52, -8], x_cullera: [52, -70], x_slap: [0, -40], xut_forcat: [0, -20], x_pati: [0, -12] };
/** Porteria en projecció oblíqua (vista de tres quarts): boca davanter x0..x1, travesser `top`, terra `yb`, fons desplaçat `DEP`. */
const POR = { x0: 60, x1: 270, top: 140, yb: 316, cx: 165 };
const DEP: [number, number] = [48, -30];
/** Mida de la pilota respecte a l'escala que reben les escenes: una pilota de tennis, ~7 % de l'alçada d'un jugador (abans 14 %). */
const BOLA_K = 0.42;
/** Proporcions reals: porteria 170 cm d'ample x 105 cm d'alt x 110 cm de fons; jugador i porter ~175 cm. El porter és, doncs, 1,67 cops l'alçada de la boca de la porteria. */
export const PORTERIA_CM = { ample: 170, alt: 105, fons: 110, jugador: 175 };
/** Escala del porter (frontal) per px d'ample de la boca: boca del PNG = 456 x 259 px; el cos fa ~50,4 · s px; porter = jugador/alt · alçada de la boca. */
const PORTER_K = (PORTERIA_CM.jugador / PORTERIA_CM.alt) * 259 / 50.4;
const STICK = 22;                                       // la punta de l'estic és a ~22·escala píxels del cos
/**
 * Punt de contacte de cada pose de porter (el guant o la guarda que toca la pilota), en píxels del PNG de 512 amb el porter mirant a la dreta.
 * Mesurat sobre les imatges; les poses antigues (k_*, kf*) són de reserva i el punt és aproximat.
 */
const CONTACTE: Record<string, [number, number]> = {   // on toca la pilota a cada pose del porter (píxels del PNG de 512)
  porter_ajupit: [245, 335], 'porter_braç': [427, 70], porter_cama: [150, 425], porter_estic: [492, 430], porter_gran: [262, 179],
  porter_cara_ajupit: [252, 326], 'porter_cara_braç': [444, 18], porter_cara_cama: [439, 400], porter_cara_estic: [240, 462], porter_cara_gran: [253, 155],
};
/** Fulla de l'estic de les poses noves que puntaEstic() encara no coneix (px del PNG, mirant a la dreta). */
const FULLA: Record<string, [number, number]> = { intercepta: [500, 440], xut_front_carrega: [300, 476], xut_front_copeja: [286, 458] };
const ease = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export class TopCinematicView {
  readonly S: PanelSlot;
  juice!: Juice;
  constructor(private scene: Phaser.Scene, juice: Juice | null) {
    this.S = new PanelSlot(scene, 0); if (juice) this.juice = juice;
    this.S.rect(0, 0, W, TOP_H);
  }

  private kit(p: any): any { return p.kit || state.teams[p.team].kit; }
  /** Dibuixa un jugador a la vista (x i terra en píxels de la pantalla). */
  private sp(id: string, p: any, pose: string, x: number, yb: number, s: number, flip = false, o: any = {}): void {
    if (!o.fixa) s = ESC_Y(yb);                                    // proporció uniforme amb l'entorn (o.fixa: porters a la porteria i vistes especials)
    const clau = spriteJugador(this.scene, p, this.kit(p), pose), cd = ((this.scene.textures.get(clau) as any).customData || {}) as { u?: number; ox?: number; oy?: number };
    const centrat = pose === 'cau' || pose === 'esquena' || pose.startsWith('esq_xut') || pose.startsWith('kf');
    const ox = cd.ox ?? (centrat ? 0.5 : 0.42), oy = o.oy ?? cd.oy ?? (pose === 'cau' ? 1 : 0.93);
    const v = o.vel ?? 0, balanceig = pose.startsWith('patina') ? Math.sin(state.t * (5 + v * 1.4) + x * 0.04) * (1.3 + Math.min(2, v * 0.5)) * Math.min(1, s / 2) : 0; // puja-baixa mentre patina, més marcat com més ràpid
    this.S.sprite(id, clau, undefined, x, yb + balanceig, { ox, oy, s, flip, z: o.z ?? yb, alpha: o.alpha, angle: o.angle ?? (pose.startsWith('patina') && !pose.startsWith('patina_cam') ? (flip ? -1 : 1) * Math.min(7, v * 1.8) : 0) });   // inclina el cos endavant segons la velocitat
    const n = posicioNumero(pose, p.cara ?? 0);                    // vistes d'esquena: el número s'afegeix per codi sobre la samarreta (de cada variant de cara)
    if (n && cd.u && p.number != null) {
      const kit = this.kit(p), dx = ((n[0] - 256) / PX) * s * (flip ? -1 : 1), dy = ((n[1] - 0.92 * 512) / PX) * s;
      this.S.text(id + '_num', String(p.number), x + dx, yb + dy, 10, kit.trim, { z: (o.z ?? yb) + 1, s: Math.max(0.5, s / 3.6), angle: (o.angle ?? 0) + (pose === 'esq_xut0' ? -8 : pose === 'esq_xut1' ? 6 : 0), estil: { fontFamily: FONT_TITOL, fontStyle: 'normal', fontSize: '22px', stroke: kit.trim === '#ffffff' ? '#14121f' : '#f4f1ea', strokeThickness: 3, fixedWidth: 64, fixedHeight: 40, align: 'center', padding: { top: 4, bottom: 4 } }   /* quadre fix: la lletra de manga és inclinada i el quadre que calcula Phaser li tallava el cantó dret */ });   // dorsal en lletra de manga amb contorn que el separa de la samarreta
    }
  }
  /**
   * Pilota d'anime: s'ESTIRA en la direcció del vol (`estira` 0..1.5, `ang` en graus a la pantalla) i s'AIXAFA al cop (`aixafa` 0..1).
   * És la mateixa textura; només canvia l'escala i el gir, així no cal cap sprite per fotograma.
   */
  private bolaAnime(x: number, y: number, s: number, ang = 0, estira = 0, aixafa = 0, z = 900): void {
    s *= BOLA_K;   // la pilota no es deforma mai: sempre rodona i sense gir
    const g = this.S.gFront, o = this.S.ox, cy = y - 4.5 * s, r0 = 4.5 * s;
    if (aixafa > 0) { // impacte del cop d'estic: esclat de ratlles i anell al punt del cop
      const fase = (state.t * 40) % 1;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + fase * 0.3, r1 = r0 * 1.8, r2 = r0 * (4.2 + (i % 3) * 1.4) * aixafa; g.lineStyle(i % 2 ? 2 : 3, i % 3 ? 0xffffff : 0xffe14a, 0.95); g.lineBetween(o + x + Math.cos(a) * r1, cy + Math.sin(a) * r1, o + x + Math.cos(a) * r2, cy + Math.sin(a) * r2); }
      g.lineStyle(3, 0xffffff, 0.9); g.strokeCircle(o + x, cy, r0 * 2.6 * aixafa); g.fillStyle(0xffffff, 0.55); g.fillCircle(o + x, cy, r0 * 2);
    }
    if (estira > 0) { // velocitat: estela i ratlles darrere la pilota, en sentit contrari al vol
      const a = ang * Math.PI / 180, cx = Math.cos(a), sy = Math.sin(a), L = r0 * 16 * Math.min(1.2, estira), nx = -sy, ny = cx;
      for (let k = 0; k < 5; k++) { const f = k / 5; g.fillStyle(0xffffff, 0.32 * (1 - f)); g.fillCircle(o + x - cx * L * f * 0.7, cy - sy * L * f * 0.7, r0 * (1 - f * 0.6)); }
      for (const [d, w, al] of [[0, 2.5, 0.85], [r0 * 1.3, 1.5, 0.6], [-r0 * 1.3, 1.5, 0.6]] as [number, number, number][]) { g.lineStyle(w, 0xffffff, al); g.lineBetween(o + x - cx * r0 * 1.5 + nx * d, cy - sy * r0 * 1.5 + ny * d, o + x - cx * L + nx * d, cy - sy * L + ny * d); }
    }
    this.S.sprite('bola', spriteBola(this.scene), undefined, x, cy, { ox: 0.5, oy: 0.5, s, z });
  }
  /** Angle (graus) a la pantalla del moviment (x0, y0) → (x1, y1) en X normalitzada. */
  private angVol(x0: number, y0: number, x1: number, y1: number): number { return Math.atan2(y1 - y0, this.N(x1) - this.N(x0)) * 180 / Math.PI; }
  private bola(x: number, y: number, s = 2, z = 900): void { this.S.sprite('bola', spriteBola(this.scene), undefined, x, y, { ox: 0.5, oy: 1, s: s * BOLA_K, z }); }
  /** Pose de patinar: UNA de sola (lliscant), sense cicle de fotogrames, perquè el jugador no canviï d'sprite tota l'estona; el moviment el dona el desplaçament i un petit balanceig (vegeu sp()). */
  /**
   * Fotograma del cicle de patinar amb estic (12 fotogrames fets amb AutoSprite a partir d'una sola pose, així el cos no canvia de dibuix):
   * `patinac_00`..`patinac_11`. Cada jugador comença en una fase diferent i el ritme puja amb la velocitat.
   */
  private cadencia(p?: any, vel = 0): string {
    const N = 12;
    if (p == null || typeof p === 'number') return `patinac_${String(Math.floor(state.t * 10) % N).padStart(2, '0')}`;   // cinemàtiques
    const fase = (p.id * 3.7 + (p.team ? 5 : 0)) % N, fps = 7 + Math.min(7, vel * 1.6);
    return `patinac_${String(Math.floor(state.t * fps + fase) % N).padStart(2, '0')}`;
  }
  /** Per jugador: patina (true) o és quiet; amb histèresi perquè no parpellegi entre «quiet» i «patinant» al voltant d'una velocitat. */
  private patina = new Map<number, boolean>();

  /** Segons de joc des del fotograma anterior (0 el primer); amb ell s'acumulen fases d'animació i desplaçaments sense salts. */
  private dt = 0; private ultT = -1;
  /** Desplaçament vertical de la càmera de la vista de joc (segueix una mica la profunditat del jugador). */
  private ofY = 0;
  actualitza(): void {
    const S = this.S, off = this.juice?.off ?? { x: 0, y: 0 };
    this.dt = this.ultT < 0 ? 0 : Math.max(0, Math.min(0.1, state.t - this.ultT)); this.ultT = state.t; this.ofY = 0;
    S.comenca();
    if (state.mode === 'CINEMATICA' && state.cine) this.cine(state.cine);
    else if (state.mode === 'DUEL' && state.duel && state.duel.att) this.duel();
    else this.patinatge();
    S.mou(off.x, off.y);
  }

  // ---------------------------------------------------------------- patinatge: l'escena del partit
  /** Focus suavitzat de la vista de joc (metres): `focoY` llarg de la pista (horitzontal a la pantalla), `focoX` profunditat. */
  private focoY: number | null = null; private focoX = 10;
  /** Fase del cicle de patinar de cada jugador (0..12) i si patina de cara a la càmera (amb histèresi). */
  private fasePat = new Map<number, number>(); private capCam = new Map<number, boolean>();
  /** Distància acumulada de les ratlles de velocitat (px), perquè no salten quan canvia la velocitat. */
  private dRatlles = 0;
  private tex(nom: string): boolean { return this.scene.textures.exists('png_' + nom); }
  /**
   * Fotograma d'una animació en forma d'spritesheet (`anim_<nom>_00`..`_NN`): amb `loop` el fotograma avança amb el temps (`fps`), si no segons
   * el progrés `p` (0..1) de la jugada, així una acció (xut, passada...) és UNA animació contínua i no un canvi de pose estàtica. Si l'animació encara
   * no existeix, torna `reserva` (una pose estàtica).
   */
  private anim(nom: string, p: number, reserva: string, loop = false, fps = 10, n = 8): string {
    if (!this.tex(`anim_${nom}_00`)) return reserva;
    const f = loop ? Math.floor(state.t * fps) % n : Math.min(n - 1, Math.max(0, Math.floor(p * n)));
    return `anim_${nom}_${String(f).padStart(2, '0')}`;
  }
  /** Fotograma `pref_00..11` del cicle de patinar d'un jugador: la fase avança amb el temps a un ritme que puja amb la velocitat. */
  private cicle(pref: string, p: any, vel: number): string {
    const fps = 7 + Math.min(7, vel * 1.6), f0 = this.fasePat.get(p.id) ?? (p.id * 3.7 + (p.team ? 5 : 0)), f = (f0 + this.dt * fps) % 12;
    this.fasePat.set(p.id, f); return `${pref}_${String(Math.floor(f)).padStart(2, '0')}`;
  }
  /**
   * Vista de joc: el jugador controlat patina amb el cicle d'animació i el fons (parquet ràpid, tanca i públic més lents) es mou al seu
   * ritme real. El focus segueix el portador amb un lerp (sense salts quan canvia el portador) i amb una mica d'avançament perquè el
   * jugador quedi centrat; en profunditat la càmera el segueix a mitges i el parquet flueix en vertical (moviment en diagonal).
   */
  private patinatge(): void {
    const S = this.S, b = state.ball, dt = this.dt;
    let c = b.carrier; if (!c) { let bd = 1e9; for (const p of state.players) { if (p.out || p.bench) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; c = p; } } }
    const fy = c ? c.y + (c.vy || 0) / 7 : b.y, fx = c ? c.x : b.x;   // + v/k compensa el retard del lerp: el portador queda centrat
    if (this.focoY == null || Math.abs(fy - this.focoY) > 14) { this.focoY = fy; this.focoX = fx; }
    else { const k = 1 - Math.exp(-dt * 7); this.focoY += (fy - this.focoY) * k; this.focoX += (fx - this.focoX) * k * 0.6; }
    const focus = this.focoY, X = (ym: number) => FOCUS_X + (focus - ym) * S_M;
    this.ofY = (this.focoX - 10) * (84 / 20) * 0.5;
    const YV = (xm: number) => YB(xm) - this.ofY;
    S.fons('pista', { scroll: -(focus * S_M), flux: this.ofY });
    this.liniaMig(X);   // la porteria (i el porter) no es veuen mai en joc: només a les escenes de xut
    // com a Captain Tsubasa: patines sol; només surten rivals o companys quan hi has d'interactuar
    const visibles = new Set<any>();
    if (c) { // com a màxim 2 jugadors de camp: el portador i l'altre més proper (a menys de 4,5 m); el porter mai (la porteria només surt als xuts)
      visibles.add(c); let millor: any = null, md = 4.5;
      for (const p of state.players) if (!p.keeper && !p.out && !p.bench && p !== c) { const dd = Math.hypot(p.x - c.x, p.y - c.y); if (dd < md) { md = dd; millor = p; } }
      if (millor) visibles.add(millor);
    }
    let bolaPortador: { x: number; y: number } | null = null;
    for (const p of state.players) {
      if (p.out || p.bench || !visibles.has(p)) continue;
      const x = X(p.y); if (x < -50 || x > W + 50) continue;
      const vel = Math.hypot(p.vx, p.vy), dreta = p === b.carrier && !p.keeper ? p.team === 0 : p.vy < -0.35 ? true : p.vy > 0.35 ? false : p.team === 0;   // el portador sempre mira cap a la porteria rival
      const abans = this.patina.get(p.id) ?? false, patina = abans ? vel > 0.3 : vel > 1.0; this.patina.set(p.id, patina);
      // de cara a la càmera quan s'hi apropa molt (al mapa, +x és cap a la càmera), si ja hi ha els sprites patina_cam_*
      const ac = this.capCam.get(p.id) ?? false, cam = patina && !p.keeper && this.tex('patina_cam_00') && (ac ? p.vx > 0.8 && p.vx > Math.abs(p.vy) * 0.8 : p.vx > 1.4 && p.vx > Math.abs(p.vy) * 1.3);
      this.capCam.set(p.id, !!cam);
      const pose = p.keeper ? (this.tex('porter_ajupit') ? 'porter_ajupit' : 'k_idle') : p.stun > 0 ? 'cau'
        : patina ? this.cicle(cam ? 'patina_cam' : 'patinac', p, vel) : (p.team === b.lastTeam || p === b.carrier ? 'idle' : 'defensa');   // quiet: l'equip amb la pilota 'idle', l'altre en posició de defensa
      const yb = YV(p.x), flip = p.keeper ? p.team === 1 : !dreta;
      this.sp('j' + p.id, p, pose, Math.round(x), yb, 0, flip, { vel });
      if (p === b.carrier) { // la pilota, a la fulla de l'estic de la pose (de cara a la càmera: davant dels patins)
        const s = ESC_Y(yb), t = cam ? { x: 7 * (flip ? -1 : 1), y: 1 } : puntaEstic(pose, flip ? -1 : 1);
        bolaPortador = p.keeper ? { x: Math.round(x), y: yb - 3 } : { x: Math.round(x) + t.x * s, y: yb + t.y * s };
      }
    }
    if (c && !c.keeper) { // ratlles de velocitat proporcionals a la velocitat real (també en diagonal), quan va ràpid
      const vc = Math.hypot(c.vx, c.vy), sg = c.vy < -0.2 ? 1 : c.vy > 0.2 ? -1 : (c.team === 0 ? 1 : -1), v = vc * S_M * 1.2;
      this.dRatlles += sg * v * dt;
      if (vc > 2) S.ratlles(v, 1, this.dRatlles / v);
    }
    if (bolaPortador) this.bola(bolaPortador.x, bolaPortador.y, 2);
    else this.bola(Math.round(X(b.y)), YV(b.x) - 3, 2);
  }
  /** Línia de mig i cercle central en perspectiva, de marge a marge de la pista, quan són a la vista. */
  private liniaMig(X: (ym: number) => number): void {
    const x = X(20); if (x < -120 || x > W + 120) return;
    const g = this.S.gBack, o = this.S.ox, yc = YB(10) - this.ofY;   // de la tanca (y 140) fins al marge de sota de la pantalla
    g.lineStyle(3, 0xffffff, 0.8); g.lineBetween(o + x, 138, o + x, TOP_H + 260); g.strokeEllipse(o + x, yc, 6 * S_M, 30);
  }
  /** Porteries quan són a la vista (de front: marc blanc amb xarxa). */
  private porteries(X: (ym: number) => number): void {
    for (const gl of [3, 37]) { const x = X(gl); if (x > -60 && x < W + 60) this.marc(x, 62, 44); }
  }
  private marc(x: number, w: number, h: number): void {
    const g = this.S.gBack, o = this.S.ox, yb = YB(10) - this.ofY;
    g.fillStyle(0xffffff, 0.12); g.fillRect(o + x - w / 2, yb - h, w, h); g.lineStyle(1, 0xffffff, 0.3);
    for (let i = 0; i <= w; i += 6) g.lineBetween(o + x - w / 2 + i, yb - h, o + x - w / 2 + i, yb);
    for (let j = 0; j <= h; j += 6) g.lineBetween(o + x - w / 2, yb - h + j, o + x + w / 2, yb - h + j);
    g.lineStyle(3, 0xff7a2a, 1); g.lineBetween(o + x - w / 2, yb, o + x - w / 2, yb - h); g.lineBetween(o + x - w / 2, yb - h, o + x + w / 2, yb - h); g.lineBetween(o + x + w / 2, yb - h, o + x + w / 2, yb);
  }

  // ---------------------------------------------------------------- decisió: l'escena del duel (sense cares)
  private duel(): void {
    const d = state.duel, S = this.S; this.dir = d.att.team === 0 ? 1 : -1; this.pista(tune.scroll_decisio);   // mentre decideixes, la pista segueix passant (parquet ràpid, tanca i públic més lents): s'està patinant
    const t = state.t;
    if (d.def && !d.def.keeper) { // encontre: l'atacant al mig i els defensors d'esquena a la càmera, a baix, grans i tallats (com a Tsubasa); n'hi caben un o dos
      this.camN(0, 1, 180, TOP_H / 2);
      const ax = 140, ay = 268 + Math.sin(t * 3) * 1.5;
      this.spn('att', d.att, 'idle', ax, ay, 0, 1); { const q = this.punta('idle', ax, ay, 0); this.bn(q.x, q.y, 2.6); }
      // un segon rival a prop (si n'hi ha) també surt d'esquena, a l'altra banda
      const altre = jugadorsPista(d.def.team).filter((q: any) => q !== d.def && !q.keeper).sort((a: any, b: any) => dist(a, d.att) - dist(b, d.att))[0];
      const grans: [any, number][] = [[d.def, 262]]; if (altre && dist(altre, d.att) < 7) grans.push([altre, 58]);
      grans.forEach(([q, nx], i) => { const bal = Math.sin(t * 2.4 + i * 1.7) * 2; this.sp('def' + i, q, 'def_esquena', Math.round(this.N(nx)) + bal, TOP_H + 150, 6.4, this.N(nx) < this.N(ax), { z: 800 + i, fixa: true }); /* d'esquena, mirant cap a l'atacant: la pose mira a l'esquerra i es gira si l'atacant queda a la dreta */ });
    } else { // xut: només el xutador, en contrapicat (sense porteria: surt de l'escena)
      this.camN(-7, 1.3, 150, 215 + Math.sin(t * 2) * 2);
      this.spn('att', d.att, 'idle', 120, 326, 3.8, 1); { const t = this.punta('idle', 120, 326, 3.8); this.bn(t.x, t.y, 3); }
    }
  }

  // ---------------------------------------------------------------- ajudes d'escena normalitzada
  /** Punta de l'estic (on va la pilota) de la pose `pose` d'un jugador a X normalitzada `nx`, peus a `yb`, escala `s`, cara +1 (atac) o -1. */
  private punta(pose: string, nx: number, yb: number, s: number, cara = 1): { x: number; y: number } { const t = puntaEstic(pose, 1); return { x: nx + cara * t.x * ESC_Y(yb), y: yb + t.y * ESC_Y(yb) }; }
  /** Direcció de l'atac a la pantalla: +1 l'equip de l'usuari (cap a la dreta), -1 el rival (cap a l'esquerra). */
  private dir = 1;
  /** X normalitzada (l'atac sempre cap a +x) → X de pantalla. */
  private N(x: number): number { return this.dir === 1 ? x : W - x; }
  /** Jugador a X normalitzada; `cara` +1 mira cap a l'atac, -1 cap a la pròpia porteria. */
  private spn(id: string, p: any, pose: string, nx: number, yb: number, s: number, cara = 1, o: any = {}): void {
    this.sp(id, p, pose, Math.round(this.N(nx)), yb, s, cara * this.dir < 0, o);
  }
  /** Pilota a X normalitzada. */
  private bn(nx: number, y: number, s = 2.4, z = 900): void { this.bola(Math.round(this.N(nx)), y, s, z); }
  /** Càmera normalitzada: gir (positiu = horari cap a l'atac), ampliació i punt de mira. */
  private camN(roll: number, zoom: number, fnx = 180, fy = TOP_H / 2): void { this.S.camera({ roll: roll * this.dir, zoom, dx: this.N(fnx) - W / 2, dy: fy - TOP_H / 2 }); }
  /** Fons de pista que es mou en sentit contrari a l'atac (el jugador «avança» sense moure's de la càmera). */
  private pista(v: number): void { this.S.fons('pista', { scroll: this.dir * state.t * v }); if (v >= 60) this.S.ratlles(v, this.dir, state.t); }
  /** Tall diagonal de manga (cobreix `k`=0..1 des de l'esquerra, o es retira `k`=1..0 si `surt`). Sense flaix blanc. */
  private tall(k: number): void {
    if (k <= 0) return;
    const g = this.S.gFront, o = this.S.ox, base = lerp(-130, W + 300, Math.min(1, k)), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o - 400, y0, o + xb(y0), y0, o - 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o - 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  /** Tall que es retira (la imatge nova apareix de dreta a esquerra... de dalt a baix, `u`=0..1). */
  private tallSurt(u: number): void {
    if (u >= 1) return;
    const g = this.S.gFront, o = this.S.ox, base = lerp(-380, W + 300, u), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o + xb(y0), y0, o + W + 400, y0, o + W + 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o + W + 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  private flaix(a: number): void { const g = this.S.gFront; g.fillStyle(0xffffff, a); g.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600); }

  // ---------------------------------------------------------------- cinemàtiques per beats
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'banner') return this.cineBanner(c);
    this.dir = c.d.att.team === 0 ? 1 : -1;
    const b = Math.min(c.nBeats - 1, c.beat), pl = beatPla(c.kind, b, finalAuto(c), c.d), p = Math.min(1, c.bt / (pl.auto ? pl.dur : tune.beat_s));
    if (c.d.plans) return this.cinePlans(c, b, p);   // jugada per plans (estil Captain Tsubasa 4)
    this.sons(c, b);
    if (c.kind === 'sacada') this.cineSacada(c, b, p); else if (c.kind === 'dribble') this.cineRegat(c, b, p); else if (c.kind === 'pass') this.cinePassada(c, b, p); else this.cineXut(c, b, p);
  }
  /** Variant de xut del jugador (poses `xut_<variant>_carrega/_copeja`): la tria l'acció, i entre les possibles es va alternant (sense atzar de la simulació). */
  private varXut(d: any): string {
    const base = ACT[d.atkAct].base || d.atkAct, tot = ['pala', 'ras', 'reves', 'giro', 'lliscant'];
    const opcions = base === 'x_slap' ? ['pala', 'giro'] : base === 'x_cullera' ? ['lliscant', 'reves'] : base === 'x_ras' ? ['ras', 'reves'] : tot;
    const n = (state.stats.xuts[0] + state.stats.xuts[1] + d.att.id) % opcions.length; return opcions[n];
  }
  private especial(d: any): boolean { const A = ACT[d.atkAct]; return !!A.sig || (A.base || d.atkAct) === 'x_slap'; }

  // ---------------------------------------------------------------- sacada de centre
  /**
   * Sacada oficial amb UN SOL jugador a la pantalla cada vegada. 0: el sacador al cercle central, l'àrbitre xiula i espera un clic;
   * 1: el sacador toca la pilota ENRERE i ella surt volant cap a la càmera (ell ja no hi és); 2: la vista canvia al company que la
   * rep, que la controla mirant cap a la porteria rival. L'àrbitre mai surt a la pista (parla en un quadre).
   */
  private cineSacada(c: any, b: number, p: number): void {
    const d = c.d, S = this.S, a = d.att, m = d.target, e = ease(p), g = S.gBack, o = S.ox;
    S.fons('pista', { scroll: 0 });
    // línia de mig i cercle central: es veuen al xiulet i durant la passada; quan el company (lluny del mig del camp) rep la pilota ja no hi són
    if (b <= 1) { g.lineStyle(3, 0xffffff, 0.85); g.strokeEllipse(o + 180, 296, 330, 64); g.lineBetween(o + 180, 138, o + 180, TOP_H + 260); g.fillStyle(0xffffff, 0.9); g.fillCircle(o + 180, 296, 3); }
    // càmera FIXA durant tota la sacada (sense girs ni zooms). La passada és SEMPRE ENRERE (cap a la pròpia porteria, a l'esquerra normalitzada):
    // el sacador és al centre i mira a l'atac; el company que la rep és més enrere (esquerra) i la pilota li arriba des de la dreta.
    const A = { x: 190, y: 296, s: 2.9 }, M = { x: 95, y: 300, s: 3.1 };
    const bola0 = this.punta('idle', A.x, A.y, A.s), bolaP = this.punta('passada', A.x, A.y, A.s, -1), bolaM = this.punta('patina_2', M.x, M.y, M.s);
    this.camN(0, 1.1, 150, 200);
    if (b === 0) { this.spn('att', a, 'idle', A.x, A.y, A.s, 1); this.bn(bola0.x, bola0.y, 2.6); }                       // xiulet: només el sacador
    else if (b === 1) { // passada enrere: el sacador gira l'estic cap a la seva porteria i la pilota surt cap a l'esquerra
      const girat = p < 0.4, w = seg(p, 0.15, 1), q = { x: lerp(girat ? bolaP.x : bola0.x, -30, ease(w)), y: lerp(bolaP.y, bolaM.y, ease(w)), s: 2.6 };
      this.spn('att', a, girat ? 'passada' : 'idle', A.x, A.y, A.s, girat ? -1 : 1); this.bn(p < 0.15 ? bolaP.x : q.x, p < 0.15 ? bolaP.y : q.y, q.s); }
    else { const w = ease(Math.min(1, p * 1.6)), q = { x: lerp(340, bolaM.x, w), y: bolaM.y, s: 2.6 };   // el company la rep patinant: la pilota li arriba des de la dreta (continuïtat del moviment cap a l'esquerra)
      this.spn('tg', m, 'patina_2', M.x, M.y, M.s, 1); this.bn(q.x, q.y, q.s); }
  }

  // ---------------------------------------------------------------- regat
  /** Regat: persecució baixa, el defensa creix des del fons, primer pla de peus i pilota, i la sortida (o la robada). */
  private cineRegat(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, def = d.def, win = d.win && !d.foul, S = this.S, esp = this.especial(d), yb = 322, e = ease(p);
    if (b === 2 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 3 && win ? 150 : 80);
    if (b === 0) { // avança amb la pilota: càmera baixa que el persegueix; el defensa, minúscul al fons
      this.camN(-5, 1.15, 150, 190);
      { const pa = this.cadencia(4), t = this.punta(pa, 150, yb, 3.2); this.spn('att', att, pa, 150, yb, 3.2); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, this.cadencia(3), lerp(310, 290, e), lerp(266, 272, e), lerp(1.45, 1.7, e), -1);
    } else if (b === 1) { // el defensa li surt a l'encontre: creix cap a la càmera
      this.camN(lerp(-5, 5, e), lerp(1.15, 1.4, e), lerp(150, 205, e), lerp(190, 200, e));
      { const pa = this.cadencia(4), x = lerp(150, 165, e), t = this.punta(pa, x, yb, 3.2); this.spn('att', att, pa, x, yb, 3.2); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, this.cadencia(3), lerp(320, 250, e), lerp(272, 320, e), lerp(1.7, 3.3, e), -1);   // van l'un cap a l'altre
    } else if (b === 2) { // la jugada: primer pla extrem dels peus i la pilota (el cap queda fora del quadre)
      this.camN(-10, 2.0, 215, 292);
      // el xoc: l'atacant s'hi llança amb el regat i el defensa fa l'entrada (poses exagerades); esclat al punt de contacte
      this.spn('att', att, p > 0.12 ? 'regat' : 'driblat', 172, yb, 3.8);
      if (def) this.spn('def', def, p > 0.08 ? 'entrada' : 'defensa', 262, yb, 3.8, -1);
      if (p < 0.22) this.bolaAnime(this.N(224), yb - 2, 3.4, 0, 0, 1 - p / 0.22); else this.bn(224 + Math.sin(p * 11) * 9, yb - 6, 3.4);
    } else if (d.foul) { // falta
      this.camN(-6, 1.35, 215, 262);
      this.spn('att', att, 'cau', 175, yb, 3.5); if (def) this.spn('def', def, 'defensa', 262, yb, 3.7, -1); this.bn(220, yb - 4, 2.8);
    } else if (d.res === 'embolicada') { // s'embolica: els dos s'hi barallen i la pilota queda entre els estics
      this.camN(0, 1.45, 218, 270);
      this.spn('att', att, 'defensa', 190, yb, 3.5); if (def) this.spn('def', def, 'defensa', 250, yb, 3.5, -1); this.bn(220 + Math.sin(p * 14) * 3, yb + 2, 3);
    } else if (win) { // el deixa enrere: la càmera l'acompanya en un gir ràpid
      this.camN(lerp(2, 9, e), 1.2, lerp(195, 285, e), 236);
      { const pa = this.cadencia(4), x = lerp(175, 330, e), sa = lerp(3.5, 3.1, e), t = this.punta(pa, x, yb + 6, sa); this.spn('att', att, pa, x, yb + 6, sa); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, p > 0.2 ? 'cau' : 'defensa', 250, yb, 3.3, -1);
    } else if (def) { // el defensa li roba la pilota i se'n va cap a la seva porteria (cap a -x)
      const k = seg(p, 0.3, 1), dx = lerp(250, 150, ease(k));
      this.camN(lerp(-3, -9, e), 1.3, lerp(225, 185, e), 240);
      this.spn('att', att, p > 0.2 ? 'cau' : 'driblat', 175, yb, 3.4);
      { const pd = p > 0.3 ? this.cadencia(4) : 'entrada', t = this.punta(pd, dx, yb + 6, 3.6, -1); this.spn('def', def, pd, dx, yb + 6, 3.6, -1); this.bn(t.x, t.y, 2.8); }
    }
  }

  // ---------------------------------------------------------------- passada
  /** Carril de la passada en perspectiva forçada: el qui passa és gran i a prop de la càmera, el receptor petit i al fons. */
  private carril(u: number): { x: number; y: number; s: number } { return { x: lerp(40, 292, u), y: lerp(336, 276, u), s: lerp(3.9, 2.0, u) }; }

  private cinePassada(c: any, b: number, p: number, ini = 0): void {
    const d = c.d, att = d.att, tg = d.target, A = ACT[d.atkAct], S = this.S, e = ease(p);
    const ok = !d.foul && (d.win || !d.def), def = ok ? null : (d.interceptor || d.def), P0 = this.carril(0), P1 = this.carril(0.97), WI = 0.34; // WI: on la talla el defensa
    // la pilota va arran de terra pel carril; només l'aixecada fa arc; a la tanca rebota
    const b0 = this.punta('carrega', P0.x, P0.y, P0.s), b1 = this.punta('idle', P1.x, P1.y, P1.s);
    const bola = (w: number): { x: number; y: number; s: number } => {
      let x = lerp(b0.x, b1.x, w), y = lerp(b0.y, b1.y, w);
      if (A.bank) { const m = Math.sin(w * Math.PI); y = lerp(b0.y, b1.y, w) - m * 118; x = lerp(b0.x, b1.x, w); }
      else if (d.atkAct === 'p_aixecada') y -= 40 * Math.sin(w * Math.PI);
      return { x, y, s: lerp(2.9, 1.7, w) };
    };
    const wi = bola(WI), sDef = lerp(3.5, 2.2, WI);
    const tdef = puntaEstic('defensa', 1), posInterc = { x: wi.x + tdef.x * sDef, y: wi.y - tdef.y * sDef, s: sDef };       // el seu estic toca la pilota: és al carril
    const posFora = { x: 200, y: 290, s: 2.5 };                                // passada bona: ell és darrere, fora del carril
    const dpos = ok ? posFora : posInterc;
    // passada tallada: el defensor es llança sobre la línia de la pilota (pose 'intercepta'; de reserva, 'entrada') i la fulla del seu estic hi arriba
    const tall = !ok && !d.foul && !!def, pInt = this.tex('intercepta') ? 'intercepta' : 'entrada';
    const posLl = ((): { x: number; y: number } => {
      const f = FULLA[pInt], sI = ESC_Y(wi.y + 4), t = f ? { x: (f[0] - 256) / PX, y: (f[1] - BASE * 512) / PX } : puntaEstic(pInt, 1);
      return { x: wi.x + t.x * sI, y: wi.y - t.y * sI };   // mira cap a -x: la fulla queda a l'esquerra del cos, just on passa la pilota
    })();
    S.fons('pista', { scroll: b === 2 ? this.dir * state.t * 60 : 0 });
    if (b === 0) { // busca el company: la càmera ho abasta tot, lleugerament inclinada
      this.camN(-5, 1.0, 180, 176);
      this.spn('att', att, this.anim('passa', p * 0.3, 'idle'), P0.x, P0.y, P0.s, 1); this.bn(b0.x, b0.y, 2.9);   // la passada és UNA animació (spritesheet) de tota l'escena
      if (tg) this.spn('tg', tg, this.cadencia(3), lerp(P1.x - 60, P1.x, e), P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 1) { // passa: primer pla del xutador amb l'estic enrere
      this.camN(-9, 1.5, P0.x + 70, 270);
      this.spn('att', att, this.anim('passa', 0.3 + 0.7 * p, p < 0.7 ? 'driblat' : 'passada'), P0.x, P0.y, P0.s, 1); this.bn(b0.x, b0.y, 2.9);   // prepara amb l'estic baix i escombra
      if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 2) { // la pilota viatja (la càmera la segueix): avança sola
      const w = ok ? lerp(ini, 1, e) : lerp(ini, WI, e), q = bola(w);   // `ini`: part del carril que la pilota ja ha fet quan comença el pla (el pla del cel hi ha passat abans)
      this.camN(lerp(-9, 4, e), lerp(1.5, 1.1, e), lerp(P0.x + 70, 235, e), lerp(275, 262, e));
      this.spn('att', att, this.anim('passa', 1, 'passada'), P0.x, P0.y, P0.s, 1);   // es queda al final de l'animació (sense tornar a 'idle')
      if (tg) this.spn('tg', tg, this.cadencia(3), P1.x, P1.y, P1.s, 1);
      if (def && tall && p > 0.5) { const k = ease(seg(p, 0.5, 0.88)); this.spn('def', def, k > 0.1 ? this.anim('intercepta', k, pInt) : 'defensa', lerp(dpos.x, posLl.x, k), lerp(dpos.y, posLl.y, k), dpos.s, -1); }   // es llança just abans que hi arribi la pilota
      else if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
      const q2 = bola(Math.min(1, w + 0.03)); this.bolaAnime(this.N(q.x), q.y, q.s, this.angVol(q.x, q.y, q2.x, q2.y), 0.8);
    } else { // resultat: el receptor la rep, o el defensa la talla / hi ha falta
      if (d.foul) { this.camN(-6, 1.3, P0.x + 110, 290); this.spn('att', att, 'cau', P0.x, P0.y, P0.s, 1); if (def) this.spn('def', def, 'defensa', P0.x + 150, P0.y - 8, 3.3, -1); this.bn(b0.x + 40, b0.y, 2.9); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1); return; }
      if (ok) { this.camN(5, 1.4, P1.x + 5, 262); this.spn('att', att, 'idle', P0.x, P0.y, P0.s, 1); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1); if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1); this.bn(b1.x, b1.y, 1.8); }
      else { // tallada: el defensor estirat a terra amb la fulla sobre la pilota; esclat i aturada de fotogrames al contacte
        this.camN(3, 1.3, posInterc.x - 20, 280); this.spn('att', att, 'driblat', P0.x, P0.y, P0.s, 1); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1);
        if (def) this.spn('def', def, tall ? pInt : 'defensa', tall ? posLl.x : posInterc.x, tall ? posLl.y : posInterc.y, posInterc.s, -1);
        const k = seg(p, 0, 0.22);
        if (tall) this.impacte(c, 'talla', this.N(wi.x), wi.y - 3, 0.7);
        if (tall && k < 1) this.bolaAnime(this.N(wi.x), wi.y, wi.s, 0, 0, 1 - k); else this.bn(wi.x - 6 * ease(seg(p, 0.2, 0.6)), wi.y, wi.s);
      }
    }
  }

  // ---------------------------------------------------------------- efectes d'impacte
  /**
   * Contacte espectacular (una sola vegada per clau i jugada): aturada de fotogrames, flaix, sacsejada, esclat d'estrelles i anells al punt
   * (x, y) del visor. `fort` 0..1.5 n'escala la intensitat.
   */
  private impacte(c: any, clau: string, x: number, y: number, fort = 1, cols: number[] = [0xffffff, 0xffe14a, 0x7fd1ff]): void {
    const f = c.fx || (c.fx = {}); if (f['imp_' + clau]) return; f['imp_' + clau] = 1;
    const J = this.juice; if (!J) return;
    const q = this.S.aPantalla(x, y);
    J.congela(0.14 * fort); J.tremola(6 * fort); J.flaixa(0xffffff, 0.3 * fort); J.vibra(Math.round(45 * fort));
    J.esclat(q.x, q.y, Math.round(24 * fort), { forma: 'estrella', cols, vmin: 70, vmax: 240, g: 40, vida: 0.45, mida: 3 });
    J.esclat(q.x, q.y, Math.round(14 * fort), { forma: 'xispa', cols, vmin: 40, vmax: 160, g: 200, vida: 0.4 });
    J.anell(q.x, q.y, 0xffffff, 52 * fort, 4); J.anell(q.x, q.y, 0xffe14a, 30 * fort, 3);
  }
  /** La pilota xoca contra la tanca del fons (xut fora): so de fusta, pols i estelles, una sola vegada per jugada. */
  private xocTanca(c: any, x: number, y: number): void {
    const f = c.fx || (c.fx = {}); if (f.tanca) return; f.tanca = 1; so('fusta');
    const J = this.juice; if (!J) return;
    const q = this.S.aPantalla(x, y);
    J.tremola(3); J.congela(0.06); J.esclat(q.x, q.y, 18, { forma: 'pols', cols: [0xd9a066, 0xffffff, 0x8a5628], vmin: 30, vmax: 130, g: 140, vida: 0.5 }); J.anell(q.x, q.y, 0xffffff, 26, 3);
  }
  /** Línies de concentració de manga al voltant de (x, y) (coordenades del visor), a 12 fps; `r0` radi lliure al centre. */
  private liniesConc(x: number, y: number, r0: number, a = 0.8): void {
    const g = this.S.gFront, o = this.S.ox, fr = Math.floor(state.t * 12);
    for (let i = 0; i < 34; i++) {
      const h = (n: number) => ((Math.sin((i + 1) * 12.9898 + fr * 78.233 * n) * 43758.5453) % 1 + 1) % 1;
      const ang = (i / 34) * Math.PI * 2 + h(1) * 0.15, r1 = r0 * (1 + h(2) * 0.6), r2 = 420;
      g.lineStyle(1 + Math.floor(h(3) * 3), 0xffffff, a * (0.45 + 0.55 * h(4)));
      g.lineBetween(o + x + Math.cos(ang) * r1, y + Math.sin(ang) * r1, o + x + Math.cos(ang) * r2, y + Math.sin(ang) * r2);
    }
  }

  // ---------------------------------------------------------------- porter (sempre ajupit: només treu un braç o una cama)
  /** Pose del porter: ajupit ('base'), braç o cama; `cara` = de front. Poses noves si hi són; si no, les antigues de reserva. */
  private posePorter(tipus: 'base' | 'braç' | 'cama' | 'estic' | 'cos', cara: boolean): string {
    if (tipus === 'estic') { const e = cara ? 'porter_cara_estic' : 'porter_estic'; if (this.tex(e)) return e; tipus = 'cama'; }   // amb l'estic arran de terra
    if (tipus === 'cos') { const e = cara ? 'porter_cara_gran' : 'porter_gran'; if (this.tex(e)) return e; tipus = 'braç'; }        // fer-se gran: braços oberts i el cos
    const nou = cara ? (tipus === 'base' ? 'porter_cara_ajupit' : tipus === 'braç' ? 'porter_cara_braç' : 'porter_cara_cama') : (tipus === 'base' ? 'porter_ajupit' : tipus === 'braç' ? 'porter_braç' : 'porter_cama');
    if (this.tex(nou)) return nou;
    return cara ? (tipus === 'braç' ? 'kf1' : 'kf0') : (tipus === 'braç' ? 'k_atrapa' : tipus === 'cama' ? 'k_guardes' : 'k_idle');
  }
  /** Desplaçament (px) del punt de contacte de la pose respecte als peus del porter a escala `s`; `mira` +1 dreta, -1 esquerra. */
  private contacte(pose: string, s: number, mira: number): { x: number; y: number } {
    const c = CONTACTE[pose] ?? [420, 250]; return { x: ((c[0] - 256) / PX) * s * mira, y: ((c[1] - BASE * 512) / PX) * s };
  }
  /** Braç o cama: la que porta el duel (d.parada); si no, per l'alçada del xut (d.alcada) o la de l'acció. */
  private tipusParada(d: any, alt: boolean): 'braç' | 'cama' | 'estic' | 'cos' {
    if (d.parada === 'braç' || d.parada === 'cama' || d.parada === 'estic' || d.parada === 'cos') return d.parada;
    if (typeof d.alcada === 'number') return d.alcada >= 0.5 ? 'braç' : 'cama';
    return alt ? 'braç' : 'cama';
  }

  // ---------------------------------------------------------------- xut
  /** Porteria en 3/4: PNG (el marc davanter fa 343 px de ample al PNG de 512) col·locat perquè la boca davantera caigui a POR; si no hi és, el dibuix de reserva. */
  private porteriaObliqua(): void {
    if (!this.scene.textures.exists('png_porteria_34')) { this.porteriaObliquaVector(); return; }
    const sc = (POR.x1 - POR.x0) / 343;                                                                   // píxels de pantalla per píxel de PNG
    this.S.sprite('porta', 'png_porteria_34', undefined, this.N(POR.x0 + (256 - 25) * sc), POR.yb + (471 - 465) * sc, { ox: 0.5, oy: 0.92, s: sc * PX, flip: this.dir === -1, z: 150 });
  }
  private porteriaObliquaVector(): void {
    const g = this.S.gBack, o = this.S.ox, { x0, x1, top, yb } = POR, [dx, dy] = DEP;
    const P = (x: number, y: number): [number, number] => [o + this.N(x), y];
    const quad = (a: [number, number], b: [number, number], cc: [number, number], dd: [number, number], alpha: number): void => { g.fillStyle(0xffffff, alpha); g.fillTriangle(a[0], a[1], b[0], b[1], cc[0], cc[1]); g.fillTriangle(a[0], a[1], cc[0], cc[1], dd[0], dd[1]); };
    const malla = (a: [number, number], b: [number, number], cc: [number, number], dd: [number, number], n: number, m: number): void => {
      g.lineStyle(1, 0xffffff, 0.3);
      for (let i = 0; i <= n; i++) { const t = i / n; g.lineBetween(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(dd[0], cc[0], t), lerp(dd[1], cc[1], t)); }
      for (let j = 0; j <= m; j++) { const t = j / m; g.lineBetween(lerp(a[0], dd[0], t), lerp(a[1], dd[1], t), lerp(b[0], cc[0], t), lerp(b[1], cc[1], t)); }
    };
    const fa = P(x0, top), fb = P(x1, top), fc = P(x1, yb), fd = P(x0, yb), ba = P(x0 + dx, top + dy), bb = P(x1 + dx, top + dy), bc = P(x1 + dx, yb + dy), bd = P(x0 + dx, yb + dy);
    const costat = this.dir === 1 ? [fb, bb, bc, fc] : [fa, ba, bd, fd]; // el costat que s'entreveu des de la càmera
    quad(ba, bb, bc, bd, 0.10); malla(ba, bb, bc, bd, 12, 10);                       // fons
    quad(fa, fb, bb, ba, 0.14); malla(fa, fb, bb, ba, 14, 4);                         // sostre
    quad(costat[0], costat[1], costat[2], costat[3], 0.12); malla(costat[0], costat[1], costat[2], costat[3], 4, 10); // costat
    g.lineStyle(2, 0x14121f, 1); for (const [u, v] of [[fa, ba], [fb, bb], [fc, bc], [fd, bd], [ba, bb], [bb, bc], [bc, bd], [bd, ba]]) g.lineBetween(u[0], u[1], v[0], v[1]);
    for (const w of [6, 3]) { g.lineStyle(w, w === 6 ? 0x14121f : 0xff7a2a, 1); g.lineBetween(fd[0], fd[1], fa[0], fa[1]); g.lineBetween(fa[0], fa[1], fb[0], fb[1]); g.lineBetween(fb[0], fb[1], fc[0], fc[1]); }
  }

  /**
   * Perspectiva del xut, variada per jugada i determinista (jugador + xuts del partit; es fixa a l'inici de la cinemàtica):
   * - lateral: de costat, escena del xutador sense porteria i un tall a la porteria en 3/4 amb el porter de perfil;
   * - darrere: el xutador d'esquena en primer pla i la porteria al fons amb el porter de cara, en una escena contínua;
   * - davant: el xutador de cara a la càmera xuta cap a nosaltres (la pilota creix fins a omplir el quadre) i un tall porta a la porteria de front.
   */
  private perspectivaXut(c: any): 'darrere' | 'lateral' | 'davant' {
    if (!c.persp) { const d = c.d, n = (d.att.id + state.stats.xuts[0] + state.stats.xuts[1]) % 3; c.persp = (['lateral', 'davant', 'darrere'] as const)[n]; }
    return c.persp;
  }
  /** Costat (+1 dreta / -1 esquerra de la porteria vista de front) cap on va el xut: el de l'acció o, si és centrat, alternat per jugador. */
  private costatXut(d: any, tgPla: [number, number]): number {
    if (d.res === 'fora' && d.tanca) return d.tanca.x >= 10 ? 1 : -1;
    return tgPla[0] > 0 ? 1 : tgPla[0] < 0 ? -1 : (d.att.id % 2 ? 1 : -1);
  }

  /** Decorat de reserva del xut de front (aspecte clàssic): paret, tanca i parquet amb línies que convergeixen al fons. */
  private decoratFrontVector(b: number): void {
    const S = this.S, g = S.gBack, o = S.ox, X0 = o - PAD, WW = W + 2 * PAD, H0 = 184;
    g.fillGradientStyle(0x2a3a70, 0x2a3a70, 0x141a38, 0x141a38, 1); g.fillRect(X0, -PAD, WW, PAD + 150);
    for (let i = -2; i < 6; i++) { g.fillStyle(0xffffff, 0.06); g.fillRect(o + i * 90 + 6, 70, 78, 44); g.fillStyle(0x7fd1ff, 0.35); g.fillRect(o + i * 90 + 6, 70, 78, 4); }
    g.fillStyle(0xa9c4e0, 1); g.fillRect(X0, 150, WW, H0 - 150); g.fillStyle(0xe8f0f8, 1); g.fillRect(X0, 150, WW, 4);
    g.fillGradientStyle(0xe6b274, 0xe6b274, 0xb67a40, 0xb67a40, 1); g.fillRect(X0, H0, WW, 420);
    g.lineStyle(2, 0x8a5628, 0.3); for (let i = -16; i <= 16; i++) g.lineBetween(o + 180 + i * 7, H0, o + 180 + i * 78, 560);
    const ph = (state.t * 0.55 * (b === 0 ? 1 : 0)) % 1;
    for (let k = 0; k < 9; k++) { const z = (k + ph) / 9, y = H0 + 380 * z * z; g.lineStyle(2, 0x8a5628, 0.28); g.lineBetween(X0, y, X0 + WW, y); }
    g.lineStyle(3, 0xffffff, 0.8); g.strokeEllipse(o + 180, 222, 250, 38);
  }
  /** Porteria de front (PNG o dibuix de reserva) amb la boca centrada a `cx`, ample `gw`, alt `gh` i base `gb`. */
  private porteriaFront(cx: number, gw: number, gh: number, gb: number): void {
    const S = this.S, g = S.gBack, o = S.ox;
    if (this.scene.textures.exists('png_porteria_frontal')) { // PNG: boca de 456 x 259 px, base a y = 455 (peus a 471)
      const sc = gw / 456; S.sprite('porta', 'png_porteria_frontal', undefined, cx + (256 - 255) * sc, gb + (471 - 455) * sc, { ox: 0.5, oy: 0.92, s: sc * PX, z: 150 }); return;
    }
    const gx0 = o + cx - gw / 2, gx1 = o + cx + gw / 2, gtop = gb - gh, dh = gh * 0.1, bw = gw * 0.12;
    g.fillStyle(0xffffff, 0.1); g.fillRect(gx0 + bw, gtop - dh, gw - 2 * bw, gh);
    g.lineStyle(1, 0xffffff, 0.3); for (let i = 0; i <= 14; i++) { const x = gx0 + (gw / 14) * i; g.lineBetween(x, gtop, lerp(x, o + cx, 0.12), gtop - dh); g.lineBetween(x, gb, lerp(x, o + cx, 0.12), gb - dh); }
    for (let j = 0; j <= 6; j++) g.lineBetween(gx0, gtop + (gh / 6) * j, gx1, gtop + (gh / 6) * j);
    for (const w of [6, 3]) { g.lineStyle(w, w === 6 ? 0x14121f : 0xff7a2a, 1); g.lineBetween(gx0, gb, gx0, gtop); g.lineBetween(gx0, gtop, gx1, gtop); g.lineBetween(gx1, gtop, gx1, gb); }
  }

  /**
   * Xut amb la porteria de front: des de DARRERE (el xutador d'esquena en primer pla, la porteria al fons que s'apropa, una escena
   * contínua) o, als beats 3-4 del xut DE DAVANT, la porteria sola amb la pilota que hi arriba des de la càmera. El porter és sempre
   * ajupit i de cara; quan la pilota arriba treu el braç o la cama (si para, el guant o la guarda és just on toca la pilota).
   */
  private cineXutFront(c: any, b: number, p: number, davant: boolean): void {
    if (davant && b <= 2) return this.xutadorDeCara(c, b, p);
    const d = c.d, att = d.att, def = d.def, A = ACT[d.atkAct], base = A.base || d.atkAct, S = this.S, t = state.t;
    const erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora', e = ease(p), salva = !erra && !fora && !d.pal;
    // ---- decorat: al Tsubasa, el mateix pavelló i parquet que la vista de joc (el parquet flueix cap a nosaltres mentre el xutador s'enfila)
    const av = davant || b > 0 ? 1 : e;
    if (TSUBASA) S.fons('pista', { scroll: 0, flux: davant ? 0 : -av * 90 }); else this.decoratFrontVector(b);
    // ---- porteria al fons: durant l'enfilada s'apropa (creix i baixa)
    const GW = 150, GH = 84, GB = 214, CX = 180;
    const gw = lerp(70, GW, av), gh = lerp(40, GH, av), gb = lerp(190, GB, av);
    this.porteriaFront(CX, gw, gh, gb);
    // ---- on va la pilota i què fa el porter
    const tgPla = OBJ_XUT[base] || [0, -40], alt = typeof d.alcada === 'number' ? d.alcada >= 0.5 : -tgPla[1] / 80 > 0.45, side = this.costatXut(d, tgPla);
    const ks = (1.45 * gh * PX) / 450, KY = GB - 2;                               // ajupit, però gran: ocupa la boca de la porteria (~1,4 cops l'alçada de la boca per l'espai que perden les poses)
    const tipus = this.tipusParada(d, alt), poseK = this.posePorter(tipus, true), poseB = this.posePorter('base', true);
    const xk = salva ? CX + side * GW * 0.12 : erra ? CX - side * GW * 0.1 : CX + side * 6;   // si és gol, el porter va cap a l'altre costat
    const ct = this.contacte(poseK, (1.08 * GH * PX) / 450, salva ? side : -side);
    let tx: number, ty: number;
    if (fora) { tx = CX + side * (GW / 2 + 24); ty = GB - GH * (alt ? 1.2 : 0.5); }        // passa pel costat (o per sobre) de la porteria
    else if (salva) { tx = xk + ct.x; ty = KY + ct.y; }                                       // just al guant o a la guarda
    else if (d.pal) { tx = CX + side * GW / 2; ty = GB - GH * (alt ? 0.75 : 0.35); }
    else { tx = CX + side * GW * 0.36; ty = GB - GH * (alt ? 0.8 : 0.2); }                    // gol: al racó que el porter deixa lliure
    const porter = (u: number): void => {
      if (!def) return;
      const shuffle = b <= 1 && !davant ? Math.sin(t * 3) * 4 : 0, ue = ease(seg(u, 0.1, 0.75));
      const treu = !fora && u > 0.55, x = lerp(CX, xk, ue) + shuffle, mira = salva ? side : -side;
      this.sp('por', def, treu ? poseK : poseB, x, gb - 2, ks, treu ? mira < 0 : false, { fixa: true, z: 400 });
    };
    // ---- xutador d'esquena en primer pla (només des de darrere)
    // el xutador queda a l'altra banda d'on va la pilota, perquè el vol es vegi net (no passa per darrere del seu cos)
    const fl = side < 0, sx = fl ? 262 : 98, syb = 340 + (b === 0 ? Math.sin(t * 9) * 2 : 0), ss = 2.8;
    if (!davant) this.sp('att', att, b >= 2 && (b > 2 || p > 0.12) ? 'esquena' : 'esq_xut0', sx, syb, ss, fl, { z: 800, fixa: true });
    // ---- pilota: des de l'estic (darrere) o des de la càmera (davant) fins a la porteria, en un sol vol continu
    const t0 = puntaEstic('esq_xut0', fl ? -1 : 1), P0 = davant ? { x: CX + 34, y: TOP_H + 30, s: 9 } : { x: sx + t0.x * ss, y: syb + t0.y * ss, s: 2.8 };
    const vol = (u: number) => { const w = davant ? 1 - Math.pow(1 - u, 2.2) : u; return { x: lerp(P0.x, tx, w), y: lerp(P0.y, ty, w) - (davant ? 26 : 12) * Math.sin(Math.PI * u), s: lerp(P0.s, 1.4, w) }; };
    const volAnim = (u: number, estira: number) => { const q = vol(u), q2 = vol(Math.min(1, u + 0.03)); this.bolaAnime(q.x, q.y, q.s, Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI, estira); };
    if (b <= 1) { this.bola(P0.x, P0.y, 2.8, 900); porter(0); }
    else if (b === 2) { // al cop s'aixafa; després surt cap a la porteria
      const u = Math.min(1, seg(p, 0.1, 1)) * 0.5, q = vol(u);
      if (p < 0.1) this.bolaAnime(q.x, q.y, q.s, 0, 0, 1); else volAnim(u, 0.7); porter(0);
    } else if (b === 3) {
      const u = davant ? p : 0.5 + 0.5 * p; volAnim(u, lerp(0.8, 0.2, p)); porter(seg(p, 0.05, 1));
      if (davant) { if (p < 0.35) this.liniesConc(CX, 176, lerp(40, 150, p / 0.35), 0.7 * (1 - p / 0.35)); this.tallSurt(seg(p, 0, 0.16)); }
    } else this.resultatFront(c, p, { tx, ty, side, alt, tipus, GW, GH, GB, CX, KY }, porter);
    // ---- càmera: recta (sense gir); només una mica d'ampliació
    const cam = (zoom: number, fx: number, fy: number): void => S.camera({ roll: 0, zoom, dx: fx - W / 2, dy: fy - TOP_H / 2 });
    if (davant) cam(b === 3 ? lerp(1.1, 1.3, e) : 1.3, 180, b === 3 ? lerp(240, 225, e) : 225);
    else if (b === 0) cam(lerp(1.0, 1.1, e), 180, 250); else if (b === 1) cam(lerp(1.1, 1.25, e), lerp(165, 172, e), 280);
    else if (b === 2) cam(1.25, 175, lerp(280, 255, e)); else if (b === 3) cam(lerp(1.25, 1.35, e), 180, lerp(255, 228, e)); else cam(1.35, 180, 228);
  }
  /** Beat 4 del xut de front: gol a la xarxa, aturada (esclat al guant o a la guarda), rebot, pal o fora (xoca a la tanca del fons i torna). */
  private resultatFront(c: any, p: number, g: { tx: number; ty: number; side: number; alt: boolean; tipus: string; GW: number; GH: number; GB: number; CX: number; KY: number }, porter: (u: number) => void): void {
    const d = c.d, S = this.S, o = S.ox, gF = S.gFront, e = ease(p), { tx, ty, side, CX, GW, KY } = g;
    const erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora';
    porter(1); let bx = tx, by = ty, bs = 1.0;
    if (fora) { // segueix fins a la tanca del fons, hi xoca (esclat i so de fusta) i torna rebotant cap a la pista
      const k = seg(p, 0, 0.28), r = seg(p, 0.28, 1), fx = tx + side * 30, fy = TSUBASA ? 132 : 170;
      if (r <= 0) { bx = lerp(tx, fx, k); by = lerp(ty, fy, k); bs = lerp(1.0, 0.7, k); }
      else { bx = lerp(fx, CX + side * 40, r); by = lerp(fy, 318, ease(r)) - 46 * Math.sin(Math.PI * r); bs = lerp(0.7, 2.4, ease(r)); this.xocTanca(c, fx, fy - 2); }
      if (r > 0 && r < 0.2) { this.bolaAnime(fx, fy, 0.9, 0, 0, 1 - r / 0.2); return; }
    } else if (erra) { by = ty - 6 * ease(seg(p, 0, 0.5)); bs = 0.9; gF.lineStyle(2, 0xffffff, 1 - p); gF.strokeCircle(o + tx, ty, 6 + p * 36); gF.strokeCircle(o + tx, ty, 3 + p * 20); }
    else if (d.pal) {
      const post = CX + side * GW / 2, k = seg(p, 0, 0.4), r = seg(p, 0.4, 1);
      bx = r > 0 ? lerp(post, post - side * 60, r) : lerp(tx, post, k); by = r > 0 ? lerp(ty, 332, r) - 40 * Math.sin(Math.PI * r) : ty; bs = r > 0 ? lerp(1.1, 2.8, r) : 1.0;
      if (r > 0) this.impacte(c, 'pal', post, ty, 0.5, [0xffffff, 0xff7a2a]);
    } else { // aturada: la pilota toca el guant o la guarda
      this.impacte(c, 'para', tx, ty - 2, 1.1);
      const k = seg(p, 0, 0.22);
      if (d.res === 'rebound') { const r = ease(seg(p, 0.12, 1)); bx = lerp(tx, tx + side * 90, r); by = lerp(ty, 332, r) - 50 * Math.sin(Math.PI * r); bs = lerp(1.1, 3.0, r); }
      else if (g.tipus === 'cama') { by = lerp(ty, KY, ease(seg(p, 0.15, 0.5))); bs = 1.1; }   // la guarda la mata i cau davant del porter
      else bs = 1.1;                                                                             // el guant l'atrapa
      if (k < 1) { this.bolaAnime(tx, ty, 1.6, 0, 0, 1 - k); return; }
    }
    this.bola(bx, by, bs, 900);
  }

  /**
   * Xut DE DAVANT (beats 0-2): el xutador ve de cara a la càmera (el parquet flueix cap al fons), arma i xuta cap a nosaltres; la pilota
   * creix fins a omplir el quadre amb línies de concentració i un tall diagonal porta a la porteria de front.
   */
  private xutadorDeCara(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, S = this.S, e = ease(p), esp = this.especial(d), front = this.tex('xut_front_carrega') && this.tex('xut_front_copeja');
    const pCar = front ? 'xut_front_carrega' : 'xut_pala_carrega', pCop = front ? 'xut_front_copeja' : 'xut_pala_copeja', anf = this.tex('anim_xut_front_00');
    const X = 180, Y = 334, s = 3.3, fulla = (pose: string, x: number, y: number, sc: number) => { const f = FULLA[pose], q = f ? { x: (f[0] - 256) / PX, y: (f[1] - BASE * 512) / PX } : puntaEstic(pose, 1); return { x: x + q.x * sc, y: y + q.y * sc }; };
    c.flux = (c.flux ?? 0) - (b === 0 ? 150 : b === 2 ? 40 : 0) * this.dt;   // corre cap a la càmera: el parquet baixa cap a nosaltres (verticalment)
    if (b === 1 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else S.fons('pista', { scroll: 0, flux: c.flux });
    S.camera({ roll: 0, zoom: 1, dx: 0, dy: 0 });
    if (b === 0) { // s'acosta patinant: de cara (si hi ha el cicle patina_cam) o en diagonal cap a la càmera
      const nova = this.tex('anim_corre_cam_00'), cam = nova || this.tex('patina_cam_00'), sc = lerp(2.1, 3.0, e), x = cam ? X : lerp(110, 168, e), y = lerp(262, 326, e);
      const pa = nova ? this.anim('corre_cam', 0, 'idle', true, 10) : cam ? `patina_cam_${String(Math.floor(state.t * 11) % 12).padStart(2, '0')}` : this.cadencia(4);   // corre cap a la càmera amb la pala a terra (animació en bucle)
      this.sp('att', att, pa, x, y, sc, false, { fixa: true, vel: 4 });
      const q = nova ? fulla(pa, x, y, sc) : cam ? { x: x + 7 * sc, y: y + 1 } : fulla(pa, x, y, sc); this.bola(q.x, q.y, sc * 0.95);
      if (p > 0.6) this.liniesConc(x, y - 70, 150, 0.35 * seg(p, 0.6, 1));
    } else if (b === 1) { // arma el xut, gran i centrat, amb línies de concentració
      this.sp('att', att, anf ? this.anim('xut_front', p * 0.36, pCar) : pCar, X, Y, s, false, { fixa: true });   // armada: primera part de l'animació del xut de front
      const q = fulla(anf ? 'anim_xut_front_03' : pCar, X, Y, s); this.bola(q.x, q.y + 4, 3.4);
      this.liniesConc(X, Y - 80, 130, 0.5);
    } else { // xuta cap a nosaltres: aixafada al cop i la pilota creix (perspectiva) fins a omplir el quadre; tall diagonal al final
      this.sp('att', att, anf ? this.anim('xut_front', (3 + 5 * p) / 8, pCop) : pCop, X, Y, s, false, { fixa: true });   // cop i seguiment
      const c0 = fulla(anf ? 'anim_xut_front_03' : pCop, X, Y, s), k = seg(p, 0.16, 0.82), sc = 3.4 / (1 - 0.86 * k);
      if (p < 0.16) this.bolaAnime(c0.x, c0.y + 4, 3.4, 0, 0, 1);
      else { this.liniesConc(lerp(c0.x, 186, k), lerp(c0.y, 176, k), 18 + sc * 2.2, 0.8); this.bolaAnime(lerp(c0.x, 186, ease(k)), lerp(c0.y + 4, 176 + sc * 1.9, ease(k)), sc, 0, 0, 0, 1200); }
      if (esp && p > 0.1 && p < 0.2) this.flaix(0.55);
      this.tall(seg(p, 0.8, 1));
    }
  }

  // ---------------------------------------------------------------- xut per plans (estil Captain Tsubasa 4)
  /**
   * Un xut és una llista de plans curts (core/Plans.ts, data/plans.json) que avancen sols: cara en primer pla → cos sobre línies de velocitat →
   * inserció de la bota → pilota al cel → porter → resultat. Els dos darrers reaprofiten l'escena de la porteria (`cineXut` amb els beats 3 i 4).
   * Referència: docs/ok-legends/REFERENCIA_TSUBASA4.md.
   */
  private cinePlans(c: any, b: number, p: number): void {
    const pl = c.d.plans[b] as Pla; this.sonsPlans(c, b, pl);
    if (c.kind === 'shot') {
      if (pl.pla === 'cara') this.plaCara(c, p);
      else if (pl.pla === 'cos') this.plaCos(c, p);
      else if (pl.pla === 'insert_bota') this.plaInsert(c, p);
      else if (pl.pla === 'cel') this.plaCel(c, p);
      else this.cineXut(c, pl.pla === 'porter' ? 3 : 4, p, 'lateral');
    } else if (c.kind === 'pass') { // busca → passa → cel (la pilota ja vola) → vol (el defensor pot tallar) → resultat; reaprofiten els beats 0-3 de la passada
      if (pl.pla === 'cel_passada') this.plaCel(c, p, 'passada');
      else this.cinePassada(c, pl.pla === 'busca' ? 0 : pl.pla === 'passa' ? 1 : pl.pla === 'vol' ? 2 : 3, p, pl.pla === 'vol' ? 0.15 : 0);
    } else { // regat: avança → es troba → (estrelles) → jugada → resultat; reaprofiten els beats 0-3 del regat
      if (pl.pla === 'estrelles') this.plaEstrelles(c, p);
      else this.cineRegat(c, pl.pla === 'avanca' ? 0 : pl.pla === 'troba' ? 1 : pl.pla === 'jugada' ? 2 : 3, p);
    }
  }
  /** Sons i efectes d'impacte d'un pla (una sola vegada per pla): el cop surt a la inserció de la bota, al cel de la passada o a la jugada del regat; el resultat té el seu so. */
  private sonsPlans(c: any, b: number, pl: Pla): void {
    const f = c.fx || (c.fx = {}), d = c.d, J = this.juice, k = 'b' + b; if (f[k]) return; f[k] = 1;
    const xut = c.kind === 'shot', fort = xut && this.especial(d);
    if (pl.pla === 'insert_bota' || pl.pla === 'cel_passada' || pl.pla === 'jugada') { so('cop'); if (J) { J.congela(fort ? 0.12 : xut ? 0.08 : 0.05); J.tremola(fort ? 6 : xut ? 4 : 2); J.flaixa(0xffffff, fort ? 0.4 : xut ? 0.18 : 0.1); J.vibra(fort ? 45 : xut ? 25 : 15); } }
    else if (pl.pla === 'resultat') {
      if (d.foul) so('xiulet');
      else if (!xut) so(d.win ? 'ding' : 'baix');
      else if (d.res === 'goal') so('estrelles'); else if (d.res === 'anul') so('buzzer');
      else if (d.pal) so('fusta'); else if (d.res === 'save' || d.res === 'rebound') so('parada'); else if (d.res !== 'fora') so('baix');   // 'fora': el so de fusta el fa l'escena quan la pilota xoca contra la tanca
    } else if (pl.pla !== 'porter') so('whoosh');
  }
  /** Fons de línies verticals verdes que corren (el cos va «a tota velocitat»); `v` px/s. */
  private liniesVerticals(v: number): void {
    const g = this.S.gBack, o = this.S.ox, T = W + 60;
    g.fillStyle(0x07300f, 1); g.fillRect(o - 20, -20, W + 40, TOP_H + 40);
    for (let i = 0; i < 46; i++) {
      const w = 2 + Math.floor(hashN(i * 1.7) * 6), x = ((((hashN(i * 3.3) * T - state.t * v * (0.6 + hashN(i * 5.1) * 0.9)) % T) + T) % T) - 30;
      g.fillStyle(i % 3 ? 0x2fd24a : 0x8dff9f, 0.35 + 0.5 * hashN(i * 9.7)); g.fillRect(o + x, -20, w, TOP_H + 40);
    }
  }
  /** Pla de la cara: franja panoràmica amb barres negres i ratlles vermelles de velocitat; el xutador es veu de cara, molt ampliat, amb el seu nom a sota. */
  private plaCara(c: any, p: number): void {
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, att = c.d.att, e = ease(p), Y0 = 64, Y1 = 252, CY = (Y0 + Y1) / 2, t = state.t;
    S.fons('color', { color: 0x000000 });
    g.fillStyle(0xc4141c, 1); g.fillRect(o, Y0, W, Y1 - Y0);
    for (let i = 0; i < 26; i++) {   // ratlles horitzontals que passen a tota velocitat
      const l = 60 + hashN(i * 4.1) * 160, v = 500 + hashN(i * 6.7) * 700, T = W + 200, x = ((((hashN(i * 1.3) * T - t * v) % T) + T) % T) - 100;
      g.fillStyle(i % 2 ? 0xff7a3a : 0xffd0a0, 0.55 + 0.4 * hashN(i * 8.1)); g.fillRect(o + x, Y0 + hashN(i * 2.3) * (Y1 - Y0), l, 1 + (i % 3));
    }
    const s = lerp(9, 11.5, e), HX = 1.7, HY = -38.9, tremol = Math.sin(t * 70) * 1.4;   // el cap és ~(1,7 ; -38,9) unitats sobre els peus de la pose de cara
    this.sp('cara', att, this.tex('xut_front_carrega') ? 'xut_front_carrega' : 'idle', 180 - HX * s + tremol, CY - HY * s, s, false, { fixa: true, z: 50 });
    gF.fillStyle(0x000000, 1); gF.fillRect(o - 300, -300, W + 600, 300 + Y0); gF.fillRect(o - 300, Y1, W + 600, TOP_H + 300 - Y1);
    S.text('nom', String(att.name).toUpperCase(), W / 2, Y1 + 16, 9, COL.blanc, { z: 4000 });
  }
  /** Pla del cos: el xutador sobre línies de velocitat verdes, armant el xut (la primera part de l'animació); la pilota espera on la colpejarà. */
  private plaCos(c: any, p: number): void {
    const d = c.d, att = d.att, esp = this.especial(d), davant = this.perspectivaXut(c) === 'davant' && this.tex('anim_xut_front_00'), tg = ease(seg(p, 0, 1));
    this.liniesVerticals(esp ? 900 : 520);
    if (davant) {
      const s = lerp(3.3, 3.8, tg), q = puntaEstic('anim_xut_front_04', 1);
      this.sp('att', att, this.anim('xut_front', p * 0.45, 'xut_front_carrega'), 180, 336, s, false, { fixa: true });
      this.bola(180 + q.x * s, 336 + q.y * s, s * 0.9);
    } else {
      const s = lerp(3.6, 4.2, tg), q = puntaEstic(this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : 'xut_pala_copeja', 1);
      this.spn('att', att, this.anim('xut_lat', p * 0.45, 'xut_pala_carrega'), 150, 326, s, 1, { fixa: true });
      this.bn(150 + q.x * s, 326 + q.y * s, 3.2);
    }
    if (esp) this.liniesConc(180, 200, 110, 0.22 * ease(p));
  }
  /** Pla d'inserció: un quadre petit sobre fons fosc amb la bota (la pala) colpejant la pilota, ampliada, i un esclat al contacte. */
  private plaInsert(c: any, p: number): void {
    const S = this.S, gF = S.gFront, g = S.gBack, o = S.ox, d = c.d, att = d.att, FX = 70, FY = 78, FW = 220, FH = 150, CX = FX + FW / 2, CY = FY + FH / 2;
    const davant = this.perspectivaXut(c) === 'davant' && this.tex('anim_xut_front_04'), nom = davant ? 'anim_xut_front_04' : this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : 'xut_pala_copeja';
    const cara = davant || this.dir === 1 ? 1 : -1, s = lerp(6.5, 7.6, ease(p)), q = puntaEstic(nom, cara);
    S.fons('color', { color: 0x0a0f2c });
    g.fillStyle(0x0d4a1a, 1); g.fillRect(o + FX, FY, FW, FH);
    for (let i = 0; i < 14; i++) { g.fillStyle(0x4be06a, 0.55); g.fillRect(o + FX + hashN(i * 2.9) * FW, FY, 2 + (i % 3), FH); }
    this.sp('ins', att, nom, CX - q.x * s, CY - q.y * s, s, !davant && this.dir === -1, { fixa: true, z: 50 });
    this.bolaAnime(CX, CY + 4.5 * 4.2 * BOLA_K, 4.2, 0, 0, 1 - seg(p, 0, 0.4));
    gF.fillStyle(0x0a0f2c, 1);   // tapa tot el que queda fora del quadre
    gF.fillRect(o - 300, -300, W + 600, 300 + FY); gF.fillRect(o - 300, FY + FH, W + 600, TOP_H + 300 - FY - FH);
    gF.fillRect(o - 300, FY, 300 + FX, FH); gF.fillRect(o + FX + FW, FY, W + 300 - FX - FW, FH);
    gF.lineStyle(3, 0xffffff, 1); gF.strokeRect(o + FX, FY, FW, FH);
  }
  /** Pla del cel: cel blau amb núvols que passen i la pilota, que puja en diagonal i creix cap a la càmera. */
  private plaCel(c: any, p: number, modo: 'xut' | 'passada' = 'xut'): void {
    const S = this.S, g = S.gBack, o = S.ox, e = ease(p), t = state.t, T = W + 200;
    g.fillGradientStyle(0x2f7bf0, 0x2f7bf0, 0x8fd0ff, 0x8fd0ff, 1); g.fillRect(o - 20, -20, W + 40, TOP_H + 40);
    for (let i = 0; i < 9; i++) {   // núvols en tres capes: els de més a prop passen més de pressa
      const lluny = i % 3, x = ((((hashN(i * 3.7) * T - t * (25 + lluny * 35) * this.dir) % T) + T) % T) - 100, y = 40 + hashN(i * 5.9) * (TOP_H - 120), r = 18 + lluny * 10;
      g.fillStyle(0xffffff, 0.92); g.fillEllipse(o + x, y, r * 3.2, r * 1.1); g.fillEllipse(o + x - r * 0.7, y - r * 0.35, r * 1.8, r); g.fillEllipse(o + x + r * 0.8, y - r * 0.2, r * 2, r * 0.9);
    }
    if (modo === 'passada') { // la passada va arran de cel d'una banda a l'altra, sense créixer gaire
      this.bolaAnime(this.N(lerp(20, 330, e)), 200 - 30 * Math.sin(Math.PI * e), lerp(1.6, 2.6, e), this.dir === 1 ? -4 : -176, 0.8); return;
    }
    const nx = lerp(40, 300, e), y = lerp(290, 110, e) - 36 * Math.sin(Math.PI * e);
    this.bolaAnime(this.N(nx), y, lerp(1.1, 6.5, e * e), this.dir === 1 ? -35 : -145, 0.9);
  }

  /** Pla del regat especial: el jugador gran i quiet sobre un fons negre ple d'estrelles que espurnegen (com la Passió Estampida de Tsubasa 4). */
  private plaEstrelles(c: any, p: number): void {
    const S = this.S, g = S.gBack, o = S.ox, att = c.d.att, e = ease(p), t = state.t, tintes = [0xff7a9a, 0x7fd1ff, 0xffe14a, 0xffffff];
    S.fons('color', { color: 0x050818 });
    for (let i = 0; i < 46; i++) {   // estrelles de quatre puntes que creixen i s'apaguen a ritmes diferents
      const x = hashN(i * 3.1) * W, y = hashN(i * 7.3) * TOP_H, k = Math.max(0, Math.sin(t * (3 + hashN(i * 1.9) * 5) + i)), r = (3 + hashN(i * 5.5) * 9) * k;
      g.lineStyle(2, tintes[i % 4], 0.5 + 0.5 * k); g.lineBetween(o + x - r, y, o + x + r, y); g.lineBetween(o + x, y - r, o + x, y + r);
    }
    const s = lerp(4.0, 4.6, e), q = puntaEstic('regat', 1);
    this.spn('att', att, 'regat', 170, 330, s, 1, { fixa: true });
    this.bn(170 + q.x * s, 330 + q.y * s, 3.2);
  }

  private cineXut(c: any, b: number, p: number, forca?: 'lateral'): void {
    const persp = forca ?? this.perspectivaXut(c);
    if (persp !== 'lateral') return this.cineXutFront(c, b, p, persp === 'davant');
    const d = c.d, att = d.att, A = ACT[d.atkAct], base = A.base || d.atkAct, S = this.S, esp = this.especial(d), e = ease(p);
    const erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora', yb = 324, salva = !erra && !fora && !d.pal;
    const tgPla = OBJ_XUT[base] || [0, -40];
    // ---- porter de perfil (mira cap a -x normalitzada, d'on ve la pilota): ajupit i, quan arriba la pilota, treu el braç o la cama
    const def = d.def, kx = POR.cx, ky = POR.yb - 4, nous = this.tex('porter_ajupit'), ks = nous ? 4.2 : 3.9;
    const alt = typeof d.alcada === 'number' ? d.alcada >= 0.5 : tgPla[1] < -30;
    const tipus = salva ? this.tipusParada(d, alt) : (alt ? 'cama' : 'braç');   // si és gol, s'equivoca d'alçada: la pilota li passa per on no tapa
    const poseK = this.posePorter(tipus, false), poseB = this.posePorter('base', false), xk = salva ? kx - 6 : kx + 14, ct = this.contacte(poseK, ks, -1);
    let tgx: number, tgy: number;
    if (fora) { tgx = alt ? POR.cx + 10 : POR.x1 + 30; tgy = alt ? POR.top - 28 : POR.top - 8; }       // per sobre del travesser o just per fora del racó llunyà
    else if (salva) { tgx = xk + ct.x; tgy = ky + ct.y; }                                                // just al guant o a la guarda
    else { tgx = POR.cx + tgPla[0]; tgy = 292 + tgPla[1] * 1.6; if (!alt && tgy > ky - 30) tgy = ky - 30; }
    if (b <= 2) { // ---- escena del xutador: SENSE porteria
      const nx0 = 130, v = this.varXut(d), pCar = `xut_${v}_carrega`, pCop = `xut_${v}_copeja`, golpe = this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : pCop;
      if (b === 1 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 0 ? 85 : b === 2 ? 220 : 0);
      if (b === 0) { // s'enfila: càmera baixa, ell creix cap a la lent
        const nx = lerp(95, 150, e), s = lerp(3.0, 3.5, e);
        this.camN(-3, 1.15, nx + 20, 205);
        { const pa = this.cadencia(4), t = this.punta(pa, nx, yb, s); this.spn('att', att, pa, nx, yb, s, 1); this.bn(t.x, t.y, 2.7); }
      } else if (b === 1) { // arma el xut: primer pla tancat
        this.camN(-4, lerp(1.3, 1.8, e), nx0 + 40, lerp(240, 265, e));
        { const t = this.punta(golpe, nx0, yb, 4.0); this.spn('att', att, this.anim('xut_lat', p * 0.36, pCar), nx0, yb, 4.0, 1); this.bn(t.x, t.y, 3.4); }   // l'armada és la primera part de l'animació del xut; la pilota espera on la colpejarà
        this.liniesConc(this.N(nx0 + 10), yb - 90, 120, 0.35 * e);
      } else { // xuta: la pilota surt a tota velocitat de l'escena (cap a +x, on és l'atac) i un tall diagonal ens porta a la porteria
        const k = seg(p, 0.16, 0.85), kk = 1 - Math.pow(1 - k, 2.6) /* surt disparada de l'estic i després es frena */, tc = this.punta(golpe, nx0, yb, 4.0), xBola = lerp(tc.x, nx0 + 700, kk), yBola = lerp(tc.y, tc.y - 55 + (base === 'x_cullera' ? -40 : 0), k);
        this.camN(lerp(-4, 3, seg(p, 0.1, 0.9)), lerp(1.8, 1.2, ease(seg(p, 0.05, 0.8))), lerp(nx0 + 40, nx0 + 230, ease(seg(p, 0.12, 0.85))), lerp(265, 235, e));
        this.spn('att', att, this.anim('xut_lat', (3 + 5 * p) / 8, pCop), nx0, yb, 4.0, 1);   // el cop i el seguiment: la resta de l'animació
        if (p < 0.16) this.bolaAnime(this.N(tc.x), tc.y, 3.4, 0, 0, 1); // aixafada al cop
        else this.bolaAnime(this.N(xBola), yBola, lerp(3.4, 1.4, k), this.dir === 1 ? -12 : 12, 0.9); // surt estirada
        if (esp && p > 0.1 && p < 0.2) this.flaix(0.55);
        this.tall(seg(p, 0.78, 1));
      }
      return;
    }
    // ---- escena de la porteria i el porter (un sol tall): la pilota hi entra des del costat per on ha sortit
    this.pista(0); this.porteriaObliqua();
    const porter = (u: number): void => {
      if (!def) return;
      const treu = !fora && u > 0.55, x = lerp(kx, xk, ease(seg(u, 0.05, 0.75)));
      this.spn('por', def, treu ? poseK : poseB, x, ky, ks, -1, { fixa: true });
    };
    if (b === 3) { // la pilota hi entra volant per l'esquerra normalitzada i arriba al porter
      const pb = lerp(-40, tgx, p * p * 0.35 + p * 0.65), yBola = lerp(tgy - 70, tgy, p) - (base === 'x_cullera' ? 30 * Math.sin(p * Math.PI) : 0);
      this.camN(lerp(2, 3, e), lerp(1.0, 1.15, e), lerp(150, tgx - 20, e), lerp(190, tgy + 10, e));
      porter(p); this.bolaAnime(this.N(pb), yBola, lerp(3.4, 2.3, p), this.angVol(pb, yBola, tgx, tgy), lerp(1.2, 0.2, p));
      this.tallSurt(seg(p, 0, 0.16));
      return;
    }
    // b === 4: resultat — xarxa, parada, rebot, pal o fora
    this.camN(3, 1.15, lerp(tgx - 20, tgx - 5, e), tgy + 10);
    porter(1);
    let bx = tgx, by = tgy, bs = 2.3;
    if (fora) { // passa de llarg, xoca contra la tanca del fons (esclat i fusta) i torna rebotant cap a la pista
      const k = seg(p, 0, 0.3), r = seg(p, 0.3, 1), fx = POR.x1 + DEP[0] + 40, fy = TSUBASA ? 128 : 150;
      if (r <= 0) { bx = lerp(tgx, fx, k); by = lerp(tgy, fy, k); bs = lerp(2.3, 1.5, k); }
      else { bx = lerp(fx, POR.x1 - 40, r); by = lerp(fy, 330, ease(r)) - 50 * Math.sin(Math.PI * r); bs = lerp(1.5, 2.8, ease(r)); this.xocTanca(c, this.N(fx), fy - 3); }
      if (r > 0 && r < 0.2) { this.bolaAnime(this.N(fx), fy, 1.5, 0, 0, 1 - r / 0.2); return; }
    } else if (erra) { // a la xarxa: la pilota s'enfonsa cap al fons i la xarxa fa onades
      const k = ease(seg(p, 0, 0.6)); bx = lerp(tgx, tgx + DEP[0] * 0.55, k); by = lerp(tgy, tgy + DEP[1] * 0.55 + 38, k); bs = lerp(2.3, 1.9, k);
      const g = S.gFront, o = S.ox; g.lineStyle(2, 0xffffff, 1 - p); g.strokeCircle(o + this.N(bx), by, 8 + p * 46); g.strokeCircle(o + this.N(bx), by, 4 + p * 26);
    } else if (d.pal) { // toca el pal i torna
      const post = tgPla[0] >= 0 ? POR.x1 : POR.x0, k = seg(p, 0, 0.45), r = seg(p, 0.45, 1);
      bx = r > 0 ? lerp(post, post - 90, r) : lerp(tgx, post, k); by = r > 0 ? lerp(tgy, 304, r) - 44 * Math.sin(r * Math.PI) : lerp(tgy, tgy - 6, k);
      if (r > 0) this.impacte(c, 'pal', this.N(post), tgy, 0.5, [0xffffff, 0xff7a2a]);
    } else { // aturada: esclat on la pilota toca el guant o la guarda
      this.impacte(c, 'para', this.N(tgx), tgy - 4, 1.1);
      const k = seg(p, 0, 0.22);
      if (d.res === 'rebound') { const r = ease(seg(p, 0.12, 1)); bx = lerp(tgx, kx - 95, r); by = lerp(tgy, 300, r) - 70 * Math.sin(r * Math.PI); }
      else if (tipus === 'cama') { by = lerp(tgy, ky - 2, ease(seg(p, 0.15, 0.5))); }
      if (k < 1) { this.bolaAnime(this.N(tgx), tgy, 2.6, 0, 0, 1 - k); return; }
    }
    this.bn(bx, by, bs);
  }

  private cineGol(c: any): void {
    const S = this.S, t = c.t, sc = c.scorer; this.dir = c.team === 0 ? 1 : -1; S.fons('pista', { scroll: 0 }); this.camN(-4, lerp(1.0, 1.25, ease(seg(t, 0, 0.5))), 180, 230);
    if (sc) this.sp('sc', sc, 'celebra', 180, 322, 3.6);
    S.text('gol', T.res.goal, W / 2, 70, 16, COL.groc, { z: 4000, s: rebot(seg(t, 0, 0.35)) * 1.4 });
    S.text('eq', state.teams[c.team].name.toUpperCase().slice(0, 18), W / 2, 100, 8, COL.blanc, { z: 4000 });
  }
  private cineBanner(c: any): void {
    const S = this.S, t = c.t, Bn = T.banner[c.clau], yb = 300, s = 2.7, jugs = c.jugs as any[] | undefined;
    if (jugs) { // bully: la pista, els dos jugadors cara a cara i la bola entre els estics
      const [a, r] = jugs, guanya = c.guanya;
      S.fons('pista', { scroll: 0 });
      this.sp('att', a, guanya === a ? 'idle' : 'defensa', 150, yb, s); this.sp('def', r, guanya === r ? 'idle' : 'defensa', 270, yb, s, true);
      const bx = guanya ? (guanya === a ? 150 + 56 : 270 - 56) : 210 + Math.sin(t * 16) * 3;
      this.bola(bx, yb + 2, 2.4);
    } else S.fons('color', { color: 0x0a0f2c });
    const y0 = jugs ? 40 : 130;
    S.gFront.fillStyle(parseInt(c.color.replace('#', ''), 16) || 0xffffff, 0.9); S.gFront.fillRect(S.ox, y0, W, 70);
    S.text('tit', Bn.t, W / 2, y0 + 35, 16, COL.blanc, { z: 4000, s: Math.min(1, 15 / Math.max(15, Bn.t.length)) * rebot(seg(t, 0, 0.3)) });
  }

  /** Sons per beat; l'efecte visual només hi és als xuts especials i als gols. */
  private sons(c: any, b: number): void {
    const f = c.fx || (c.fx = {}), d = c.d, J = this.juice, k = 'b' + b, nou = !f[k]; f[k] = 1;
    if (c.kind === 'sacada') { if (b === 1) so('xoc'); else if (b === 2) so('ding'); return; }
    const shot = c.kind === 'shot', clau = shot ? 2 : (c.kind === 'dribble' ? 2 : 1);
    const tc = c.kind === 'pass' ? beatPla(c.kind, b).dur * 0.7 : shot ? beatPla(c.kind, b).dur * 0.16 : 0;   // quan l'estic toca la pilota dins del beat
    if (b === clau && !f.cop && c.bt >= tc) { f.cop = 1; // el cop d'estic: so sec, aturada de fotogrames, sacsejada i flaix (més fort als xuts potents i especials)
      const fort = shot && this.especial(d); so('cop'); J.congela(fort ? 0.12 : shot ? 0.08 : 0.05); J.tremola(fort ? 6 : shot ? 4 : 2); J.flaixa(0xffffff, fort ? 0.4 : 0.18); J.vibra(fort ? 45 : 25);
    }
    if (!nou) return;
    if (b !== clau && b > 0) so('whoosh');
    if (b === (shot ? 4 : 3)) {
      if (d.foul) so('xiulet'); else if (d.res === 'goal') so('estrelles'); else if (d.res === 'anul') so('buzzer');
      else if (d.pal) so('fusta'); else if (d.res === 'save' || d.res === 'rebound') so('parada');
      else if (d.res === 'fora') { /* el so de fusta el fa l'escena quan la pilota xoca contra la tanca (xocTanca) */ } else if (d.win) so('ding'); else so('baix');
    }
  }
}
