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
import { capita } from '../core/Obertura';
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { W, TOP_H, COL, FONT_TITOL, seg, rebot, suau, hashN } from './Estil';
import type { Pla } from '../core/Plans';
import { state, tune } from '../core/rt';
import { codiColorPla } from './CodiColor';
import { jugadorsPista, dist } from '../core/MatchEngine';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';
import { decoraCansament, franjaTecnica } from './EscenesGuio';
import { Juice } from './Juice';
import { spriteJugador, spriteBola, spriteArbitre, TEX } from './VectorArt';
import { so } from './Sfx';
import { puntaEstic, PX, BASE, texturaExpressio } from './Sprites';
import { puntaAlpicat } from './ArtAlpicat';
import { puntaComodi } from './ArtComodins';
import { nomRetrat } from './ArtRetrats';
import { fotogramaNou } from './ArtNou';
import { beatPla, finalAuto } from '../core/Beats';
import { PAD } from './PanelSlot';
import { Z } from './Estil';
import { tint, lent, liniesDir, liniesRadials, vinyeta, barresInclinades, escombratge, flaixContrast, estela, copDeZoom, type CamPla } from './CamPlans';
import { mescla, mesclaColor, angDir, dilata, liniesDir as liniesDirR, radials, panellsDiagonals, vora, tallPla, vinyeta as vinyetaR, raigs, espurna, paralelogram } from './CamRegat';
import { plaCarrega, plaNoArribaEsp, plaPorterEsp, impacteInvers, bolaOvalada, estelaFoc, type CtxEsp } from './CamEspecial';
import { plaPassada, plaCamp as plaCampPas, plaPilota as plaPilotaPas, plaArbitre as plaArbitrePas, type CtxPas } from './PlansPassada';

const BOOST_VEL_BASE = 2.8;                                  // multiplicador del desplaçament visual del terra i el fons en patinar (sensació de velocitat)
const S_M = 26;                                        // píxels per metre a la vista lateral
const ZOOM_PAT = 1.6;
/** «Aixeca i pica»: moment del cop (fracció del pla) i alçada de la cara on es pica la pilota (unitats del sprite sobre els patins). */
const T_COP_AIXECA = 0.74, ALT_CARA_AIXECA = 27;
/** Sacada de centre: el sacador i el company que rep, més grans que a la resta d'escenes. */
const CERCLE_K = 1.9;                                    // el cercle central es fa més gran: els jugadors es veuen amb zoom i un cercle de 3 m reals quedava petit
const ZOOM_SAC = 1.45;                                   // patinant sol, el jugador i la pilota es veuen més grans (primer pla)
const FOCUS_X = 180;                                   // la bola/portador queda al centre
const YB = (xm: number) => 236 + (xm / 20) * 84;       // línia de terra segons la profunditat (amplada de la pista)
/**
 * Mida d'un jugador segons la línia on té els peus (perspectiva única per a totes les escenes): més avall = més a prop = més gran.
 * Així la proporció amb la tanca de fusta (que no canvia) és sempre la mateixa i el jugador és més alt que la valla; el dramatisme
 * es fa amb el zoom de la càmera, no canviant la mida del jugador. A y = 190 (peus al peu de la tanca) fa 2,0; a y = 322, 3,4.
 */
const ESC_Y = (yb: number): number => (TSUBASA ? 0.0092 : 0.01056) * yb;   // a l'aspecte Tsubasa el jugador és de mida mitjana (~45 % de l'escenari)
const OBJ_XUT: Record<string, [number, number]> = { x_ras: [-52, -8], x_cullera: [52, -70], x_aixeca: [30, -75], x_slap: [0, -40], xut_forcat: [0, -20], x_pati: [0, -12] };
/** Porteria en projecció oblíqua (vista de tres quarts): boca davanter x0..x1, travesser `top`, terra `yb`, fons desplaçat `DEP`. */
const POR = { x0: 60, x1: 270, top: 140, yb: 316, cx: 165 };
const DEP: [number, number] = [48, -30];
/** Mida de la pilota respecte a l'escala que reben les escenes: una pilota de tennis, ~7 % de l'alçada d'un jugador (abans 14 %). */
const BOLA_K = 0.55;
/** Mida mínima (unitats de `bolaAnime`) de la pilota quan va volant: sempre es veu bé, també de lluny. */
const BOLA_VOL_MIN = 3.8;
/** Il·lustracions del gol (assets/art/manga/xarxa): PNG, centre (`bx`,`by`) i radi `br` de la pilota (fraccions de l'ample), inclinació de l'eix de gir i on es vol la pilota a pantalla (`cx`, fracció de l'ample). */
const XARXA_IMG = {
  front: { key: 'xarxa_front', bx: 0.498, by: 0.501, br: 0.156, tilt: 0.35, cx: 0.5 },
  front2: { key: 'xarxa_front2', bx: 0.501, by: 0.502, br: 0.154, tilt: 0.3, cx: 0.5 },
  lat: { key: 'xarxa_lat', bx: 0.287, by: 0.514, br: 0.136, tilt: -0.2, cx: 0.36 },
} as const;
/** Proporcions reals: porteria 170 cm d'ample x 105 cm d'alt x 110 cm de fons; jugador i porter ~175 cm. El porter és, doncs, 1,67 cops l'alçada de la boca de la porteria. */
export const PORTERIA_CM = { ample: 170, alt: 105, fons: 110, jugador: 175 };
/** Escala del porter (frontal) per px d'ample de la boca: boca del PNG = 456 x 259 px; el cos fa ~50,4 · s px; porter = jugador/alt · alçada de la boca. */
const PORTER_K = (PORTERIA_CM.jugador / PORTERIA_CM.alt) * 259 / 50.4;
/** On és el cap (unitats dels peus: x, y) a la pose `porter_cara_ajupit`, per al primer pla del porter. */
const PORTER_CARA: [number, number] = [0, -42];
const STICK = 22;                                       // la punta de l'estic és a ~22·escala píxels del cos
/**
 * Punt de contacte de cada pose de porter (el guant o la guarda que toca la pilota), en píxels del PNG de 512 amb el porter mirant a la dreta.
 * Mesurat sobre les imatges; les poses antigues (k_*, kf*) són de reserva i el punt és aproximat.
 */
const CONTACTE: Record<string, [number, number]> = {   // on toca la pilota a cada pose del porter (píxels del PNG de 512)
  porter_ajupit: [215, 380], 'porter_braç': [428, 59], porter_cama: [80, 432], porter_estic: [492, 442], porter_gran: [255, 176],
  porter_cara_ajupit: [254, 357], 'porter_cara_braç': [429, 80], porter_cara_cama: [452, 392], porter_cara_estic: [256, 468], porter_cara_gran: [255, 176],
};
/** Fulla de l'estic de les poses noves que puntaEstic() encara no coneix (px del PNG, mirant a la dreta). */
const FULLA: Record<string, [number, number]> = { intercepta: [500, 440], xut_front_carrega: [300, 476], xut_front_copeja: [286, 458] };
/**
 * Paleta dels plans, un color per significat: franges d'acció (atac = taronja; defensa: entrada vermella, bloqueig blau, marcatge verda), fons de pla
 * (xut = verd de velocitat, especial = fosc amb estrelles, inserció i sostre = blau nit) i cares (xutador vermell, porter blau, golejador groc).
 */
const PAL = {
  atac: 0xd9701a, entrada: 0xc4141c, bloqueig: 0x1a4fc4, marcatge: 0x1b8f3a,
  fonsXut: 0x07300f, fonsEspecial: 0x050818, fonsInsert: 0x0a0f2c,
  caraXutador: 0xc4141c, caraPorter: 0x1a4fc4, caraGol: 0xe0a800, arbitre: 0xc4141c,
};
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
  /** Animació «no fluida» d'anime: a les cinemàtiques la pose de cada personatge només canvia a `tune.fps_cinema` fps (0 = fluid); càmera i fons segueixen fluids. */
  private posesCine = new Map<string, { pose: string; tick: number }>(); private cineRef: any = null; private beatCine = -1;
  private poseCine(id: string, pose: string): string {
    const fps = tune.fps_cinema; if (!(fps > 0) || state.mode !== 'CINEMATICA') return pose;
    const tick = Math.floor(state.t * fps), u = this.posesCine.get(id);
    if (!u) { this.posesCine.set(id, { pose, tick }); return pose; }
    if (u.tick !== tick) { u.tick = tick; u.pose = pose; }
    return u.pose;
  }
  /** Fotogrames d'impacte invertits en un moment clau (gol, parada, entrada guanyada): `clau` el fa disparar una sola vegada per jugada. */
  private invers(c: any, clau: string, nx: number, y: number): void { impacteInvers(this.ctxEsp(), c, this.N(nx), y, this.dir === 1 ? -0.35 : Math.PI + 0.35, clau); }
  /** Dibuixa un jugador a la vista (x i terra en píxels de la pantalla). */
  private sp(id: string, p: any, pose: string, x: number, yb: number, s: number, flip = false, o: any = {}): void {
    if (!o.fixa) s = ESC_Y(yb) * (o.zoom ?? 1) * (p.keeper ? 0.62 : 1);                                    // proporció uniforme amb l'entorn (o.fixa: porters a la porteria i vistes especials)
    pose = this.poseCine(id, pose);
    if (p.keeper && !/^(porter|k_|kf)/.test(pose) && this.tex('porter_ajupit')) pose = 'porter_ajupit';   // el porter surt sempre com a porter (ajupit), mai amb les poses de camp
    const clau = spriteJugador(this.scene, p, this.kit(p), pose), cd = ((this.scene.textures.get(clau) as any).customData || {}) as { u?: number; ox?: number; oy?: number };
    const centrat = pose === 'cau' || pose === 'esquena' || pose.startsWith('esq_xut') || pose.startsWith('kf');
    const ox = cd.ox ?? (centrat ? 0.5 : 0.42), oy = o.oy ?? cd.oy ?? (pose === 'cau' ? 1 : 0.93);
    const v = o.vel ?? 0, balanceig = pose.startsWith('patina') ? Math.sin(state.t * (5 + v * 1.4) + x * 0.04) * (1.3 + Math.min(2, v * 0.5)) * Math.min(1, s / 2) : 0; // puja-baixa mentre patina, més marcat com més ràpid
    this.S.sprite(id, clau, undefined, x, yb + balanceig, { ox, oy, s, flip, z: o.z ?? yb, alpha: o.alpha, angle: o.angle ?? (pose.startsWith('patina') && !pose.startsWith('patina_cam') ? (flip ? -1 : 1) * Math.min(7, v * 1.8) : 0) });   // inclina el cos endavant segons la velocitat
    // sense dorsals a la samarreta: no encaixaven bé a l'esquena en cap pose
  }
  /**
   * Pilota d'anime: s'ESTIRA en la direcció del vol (`estira` 0..1.5, `ang` en graus a la pantalla) i s'AIXAFA al cop (`aixafa` 0..1).
   * És la mateixa textura; només canvia l'escala i el gir, així no cal cap sprite per fotograma.
   */
  private bolaAnime(x: number, y: number, s: number, ang = 0, estira = 0, aixafa = 0, z = 900): void {
    if (estira > 0) s = Math.max(s, BOLA_VOL_MIN);   // en vol: mai minúscula i sense cua ni estela (només la pilota)
    s *= BOLA_K;   // la pilota no es deforma mai: sempre rodona i sense gir
    const g = this.S.gFront, o = this.S.ox, cy = y - 4.5 * s, r0 = 4.5 * s;
    if (aixafa > 0) { // impacte del cop d'estic: esclat de ratlles i anell al punt del cop
      const fase = (state.t * 40) % 1;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + fase * 0.3, r1 = r0 * 1.8, r2 = r0 * (4.2 + (i % 3) * 1.4) * aixafa; g.lineStyle(i % 2 ? 2 : 3, i % 3 ? 0xffffff : 0xffe14a, 0.95); g.lineBetween(o + x + Math.cos(a) * r1, cy + Math.sin(a) * r1, o + x + Math.cos(a) * r2, cy + Math.sin(a) * r2); }
      g.lineStyle(3, 0xffffff, 0.9); g.strokeCircle(o + x, cy, r0 * 2.6 * aixafa); g.fillStyle(0xffffff, 0.55); g.fillCircle(o + x, cy, r0 * 2);
    }
    if (estira > 0) { // pilota en vol: halo, ombra a terra, imatges fantasma enrere i gir; més «pes» i vida (no és cap sprite nou)
      const ar = ang * Math.PI / 180, dx = Math.cos(ar), dy = Math.sin(ar), pulse = 0.8 + 0.2 * Math.sin(state.t * 30);
      g.fillStyle(0x000000, 0.22); g.fillEllipse(o + x, y + r0 * 1.2, r0 * 2.2, r0 * 0.7);
      g.fillStyle(0xfff3b0, 0.12 * pulse); g.fillCircle(o + x, cy, r0 * 1.7);   // halo càlid suau (sense anell blanc al voltant de la bola)
      for (let i = 3; i >= 1; i--) this.S.sprite('bola_f' + i, spriteBola(this.scene), undefined, x - dx * r0 * 1.5 * i, cy - dy * r0 * 1.5 * i, { ox: 0.5, oy: 0.5, s: s * (1 - i * 0.12), z: z - i, alpha: 0.38 - i * 0.09 });
      this.S.sprite('bola', spriteBola(this.scene), undefined, x, cy, { ox: 0.5, oy: 0.5, s, z, angle: (state.t * 720) % 360 });
      return;
    }
    this.S.sprite('bola', spriteBola(this.scene), undefined, x, cy, { ox: 0.5, oy: 0.5, s, z });
  }
  /** Textura d'un reflex de llum (halo suau amb estrella de quatre puntes), creada una sola vegada. */
  private glint(): string {
    const k = 'okl_glint';
    if (!this.scene.textures.exists(k)) {
      const cv = this.scene.textures.createCanvas(k, 64, 64)!, c = cv.getContext();
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,250,220,0.7)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; c.beginPath(); c.moveTo(32, 2); c.lineTo(32, 62); c.moveTo(2, 32); c.lineTo(62, 32); c.stroke(); cv.refresh();
    }
    return k;
  }
  /**
   * Pilota que RODA arran de terra (passades): gira molt de pressa, deixa una estela de ratlles de llum al parquet, aixeca polseguera,
   * té una ombra allargada i el seu reflex al terra, i un llampec de llum li rellisca per la superfície. `ang` = direcció del moviment (graus a la pantalla).
   * Mai s'aixeca: per al vol (xuts) hi ha `bolaAnime`.
   */
  private bolaRodant(x: number, y: number, s: number, ang = 0, z = 900): void {
    s *= BOLA_K;   // mateixa mida que la pilota portada (coherència)
    const S = this.S, gB = S.gBack, gF = S.gFront, o = S.ox, t = state.t, r0 = 4.5 * s, cy = y - r0, ar = ang * Math.PI / 180, dx = Math.cos(ar), sg = dx >= 0 ? 1 : -1;
    gB.fillStyle(0x000000, 0.34); gB.fillEllipse(o + x, y + r0 * 0.1, r0 * 2.2, r0 * 0.7);   // ombra sota la pilota
    // sense estries, pols ni imatges residuals darrere la pilota: només gira ràpid pel parquet
    S.sprite('bola_rf', spriteBola(this.scene), undefined, x, y + r0 * 0.95, { ox: 0.5, oy: 0.5, s: s * 0.92, z: z - 6, alpha: 0.18, angle: 180 });   // reflex al parquet
    S.sprite('bola', spriteBola(this.scene), undefined, x, cy, { ox: 0.5, oy: 0.5, s, z, angle: (t * 4800 * sg) % 360 });   // gira molt de pressa
    const sp = (t * 22 * sg) % (Math.PI * 2), gx = x + Math.cos(sp) * r0 * 0.45, gy = cy - r0 * 0.4 + Math.sin(sp) * r0 * 0.15, pols = 0.55 + 0.45 * Math.sin(t * 38);
    S.sprite('bola_gl', this.glint(), undefined, gx, gy, { ox: 0.5, oy: 0.5, s: s * 0.3 * (0.6 + pols), z: z + 2, alpha: 0.55 + 0.4 * pols, angle: t * 90 });   // llampec de llum que rellisca per la bola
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
    S.comenca(); this.camPla = null;
    if (state.mode === 'CINEMATICA' && state.cine) { this.cine(state.cine); this.cellula(); }
    else if (state.mode === 'DUEL' && state.duel && state.duel.att) this.duel();
    else this.patinatge();
    S.mou(off.x, off.y);
    if (this.camPla) { const c = this.camPla; S.cam.setZoom(Z * c.zoom); S.cam.setRotation(c.roll * Math.PI / 180); S.cam.setScroll(S.ox + S.w / 2 + c.dx + off.x - S.w * Z / 2, S.h / 2 + c.dy + off.y - S.h * Z / 2); }   // càmera de cinema dels plans de xut i de gol (PanelSlot.camera() no fa res a l'aspecte Tsubasa)
  }
  /**
   * Filtre de cel·luloide (bloc 3, anime dels 80) damunt de les cinemàtiques: to crema suau, negres una mica aixecats, vinyeta i gra
   * que canvia a 12 fotogrames per segon. Intensitat `cellula` (0 = sense filtre). Sense memòria nova per fotograma (només dibuix).
   */
  private cellula(): void {
    const k = tune.cellula; if (!(k > 0)) return;
    const g = this.S.gFront, o = this.S.ox, M = 300;
    g.fillStyle(0xfff0d0, 0.07 * k); g.fillRect(o - M, -M, W + 2 * M, TOP_H + 2 * M);   // blancs crema
    g.fillStyle(0x221a30, 0.05 * k); g.fillRect(o - M, -M, W + 2 * M, TOP_H + 2 * M);   // negres trencats
    for (let i = 0; i < 12; i++) { g.lineStyle(4, 0x140c08, 0.018 * k * (12 - i)); g.strokeRect(o + 2 + i * 4, 2 + i * 4, W - 4 - i * 8, TOP_H - 4 - i * 8); }   // vinyeta: anells fins i molt suaus (sense franges visibles)
    const fr = Math.floor(state.t * 12);
    for (let i = 0; i < 70; i++) { const x = hashN(fr * 131 + i * 7.13) * W, y = hashN(fr * 71 + i * 3.71) * TOP_H; g.fillStyle(i & 1 ? 0xffffff : 0x000000, 0.14 * k); g.fillRect(o + x, y, 1.2, 1.2); }   // gra
  }
  /** Càmera de cinema del pla en curs (gir, ampliació i punt de mira), o `null`; s'aplica al final de `actualitza()`. Es reinicia a cada fotograma. */
  private camPla: CamPla | null = null;
  /** Posa la càmera de cinema mirant al punt (`fx`,`fy`) del visor amb `zoom` i `roll` (graus); amb `this.dir` el gir s'emmiralla per a l'equip que ataca cap a l'esquerra. */
  private camCine(zoom: number, roll: number, fx = W / 2, fy = TOP_H / 2): void {
    const mx = (W / 2) * (1 - 1 / Math.max(1, zoom)), my = (TOP_H / 2) * (1 - 1 / Math.max(1, zoom));   // el punt de mira no pot sortir del que cobreix el zoom
    this.camPla = { roll: roll * this.dir, zoom, dx: Math.max(-mx, Math.min(mx, fx - W / 2)), dy: Math.max(-my, Math.min(my, fy - TOP_H / 2)) };
  }
  /** Fons abstracte de velocitat amb el color de l'equip: base fosca, banda més clara en diagonal, ratlles dirigides (angle `ang`, radians) i, si es vol, línies radials al punt de mira. */
  private fonsVel(color: number, ang: number, v: number, o: { fx?: number; fy?: number; radials?: boolean; n?: number; a?: number } = {}): void {
    const S = this.S, g = S.gBack, ox = S.ox, t = state.t, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, cx = o.fx ?? W / 2, cy = o.fy ?? TOP_H / 2, R = 700, B = 70;
    S.fons('color', { color: tint(color, -0.75) });
    g.fillStyle(tint(color, -0.55), 1); g.fillRect(ox - 260, -260, W + 520, TOP_H + 520);
    g.fillStyle(tint(color, -0.28), 1);   // banda més clara paral·lela al moviment
    g.fillTriangle(ox + cx + dx * R + nx * B, cy + dy * R + ny * B, ox + cx - dx * R + nx * B, cy - dy * R + ny * B, ox + cx - dx * R - nx * B, cy - dy * R - ny * B);
    g.fillTriangle(ox + cx + dx * R + nx * B, cy + dy * R + ny * B, ox + cx - dx * R - nx * B, cy - dy * R - ny * B, ox + cx + dx * R - nx * B, cy + dy * R - ny * B);
    if (o.radials) liniesRadials(g, ox, cx, cy, t, { n: 28, r0: 70, col: tint(color, 0.3), a: 0.4 });
    liniesDir(g, ox, ang, t, { n: o.n ?? 46, cols: [tint(color, 0.45), 0xffffff, tint(color, 0.2)], a: o.a ?? 0.55, vel: v, llarg: 170, gruix: 3, cx, cy });
  }

  // ---------------------------------------------------------------- patinatge: l'escena del partit
  /** Focus suavitzat de la vista de joc (metres): `focoY` llarg de la pista (horitzontal a la pantalla), `focoX` profunditat. */
  private focoY: number | null = null; private focoX = 10;
  /** Fase del cicle de patinar de cada jugador (0..12) i si patina de cara a la càmera (amb histèresi). */
  private fasePat = new Map<number, number>(); private capCam = new Map<number, boolean>();
  /** Distància acumulada de les ratlles de velocitat (px), perquè no salten quan canvia la velocitat. */
  private dRatlles = 0;
  /** Gir acumulat de la pilota portada (graus): avança amb la velocitat del portador i es queda quieta si no es mou. */
  private girBola = 0;
  /** Embranzida: si ja era plena al fotograma anterior i temps que queda del crit «EMBRANZIDA!». */
  private ritmePle = false; private tEmbranzida = 0;
  /** Sensació de velocitat en patinar: el terra i el fons es mouen més que el moviment real (ULT_* = darrera posició per acumular el sobredesplaçament), i de tant en tant el jugador ve de cara a la càmera (ràfega). */
  private extraScroll = 0; private extraFlux = 0; private ultFoco: number | null = null; private ultOfY = 0; private velT = 0; private rafega = 0; private cdRafega = 0;
  /** Si l'art té la pose `nom` (l'art nou dóna fotograma a totes les poses de les cinemàtiques; les que no hi són fan servir la seva reserva). */
  private tex(nom: string): boolean { return fotogramaNou(nom, /^(porter|k_|kf)/.test(nom)) !== null; }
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
    // mentre es tria el plantejament: la bola al punt central, al mig de la pantalla, i els dos jugadors encarats a banda i banda
    const bully = !!state.menu?.stack?.[0]?.plantejament;
    const fy = bully ? 20 : c ? c.y + (c.vy || 0) / 7 : b.y, fx = bully ? 10 : c ? c.x : b.x;   // + v/k compensa el retard del lerp: el portador queda centrat
    if (this.focoY == null || Math.abs(fy - this.focoY) > 14) { this.focoY = fy; this.focoX = fx; }
    else { const k = 1 - Math.exp(-dt * 7); this.focoY += (fy - this.focoY) * k; this.focoX += (fx - this.focoX) * k * 0.6; }
    const focus = this.focoY, X = (ym: number) => FOCUS_X + (focus - ym) * S_M;
    this.ofY = (this.focoX - 10) * (84 / 20) * 0.5;
    const YV = (xm: number) => YB(xm) - this.ofY;
    { // sobredesplaçament: el parquet (llistons) i el fons es mouen BOOST_VEL vegades més de pressa que el moviment real al mapa
      const cc = b.carrier || state.ctrl, vcc = cc ? Math.hypot(cc.vx || 0, cc.vy || 0) : 0;
      if (this.ultFoco != null && Math.abs(focus - this.ultFoco) < 6) { this.extraScroll += -(focus - this.ultFoco) * S_M * (BOOST_VEL_BASE * tune.parallax_pista / 3.2 * 2 - 1); this.extraFlux += (this.ofY - this.ultOfY) * (BOOST_VEL_BASE * tune.parallax_pista / 3.2 * 2 - 1); }
      this.ultFoco = focus; this.ultOfY = this.ofY;
      this.velT = cc && !cc.keeper && vcc > 1.8 ? this.velT + dt : Math.max(0, this.velT - 2 * dt);
      if (this.rafega > 0) this.rafega -= dt; else if (this.velT > 1.4 && this.cdRafega <= 0) { this.rafega = 1.4; this.cdRafega = 5; }
      this.cdRafega -= dt;
      if (this.rafega > 0) this.extraFlux += 330 * dt * Math.sin(Math.PI * Math.min(1, (1.4 - this.rafega) / 1.4)) * 1.4;   // en la ràfega el terra flueix cap a la càmera
    }
    S.fons('pista', { scroll: -(focus * S_M) + this.extraScroll, flux: this.ofY + this.extraFlux });
    this.liniaMig(X);   // la porteria (i el porter) no es veuen mai en joc: només a les escenes de xut
    // com a Captain Tsubasa: patines sol; només surten rivals o companys quan hi has d'interactuar
    const visibles = new Set<any>();
    if (c && !c.keeper) { // el rival més proper que s'acosta entra a la vista abans del duel (avís): UN sol rival, mai piles de jugadors
      let rv: any = null, dm = tune.avis_rival_radi;
      for (const q of state.players) {
        if (q.out || q.bench || q.keeper || q.team === c.team || q.stun > 0) continue;
        const dq = Math.hypot(q.x - c.x, q.y - c.y); if (dq < dm) { dm = dq; rv = q; }
      }
      if (bully) { const cap: any = capita(state.teams[1 - c.team]); if (!cap.out && !cap.bench && !cap.keeper) rv = cap; }   // al plantejament, cara a cara els dos capitans
      if (rv) visibles.add(rv);
    }
    if (c) visibles.add(c);   // només el portador (o qui té la pilota més a prop): ni companys ni rivals surten a la vista si no hi ha un menú d'acció amb ells; el porter mai
    let bolaPortador: { x: number; y: number } | null = null;
    // on cau la pilota del portador a la pantalla (aprox.: fulla de l'estic de la pose de patinar), per apartar-hi qui la taparia
    const bolaX = c && !c.keeper ? X(c.y) + puntaEstic('patinac_00', c.team === 0 ? 1 : -1).x * ESC_Y(YV(c.x)) * ZOOM_PAT : null;
    for (const p of state.players) {
      if (p.out || p.bench || !visibles.has(p)) continue;
      let x = X(p.y); if (x < -50 || x > W + 50) continue;
      if (bolaX != null && c && p !== c && YV(p.x) > YV(c.x) - 4) { // un jugador més a prop de la càmera que el portador no tapa mai la pilota: s'aparta de costat
        const marge = 26 * ESC_Y(YV(p.x)) * ZOOM_PAT, dx = x - bolaX;   // ~mitja amplada del cos més un pam (unitats de puntaEstic)
        if (Math.abs(dx) < marge) x = bolaX + (dx >= 0 ? marge : -marge);
      }
      const vel = Math.hypot(p.vx, p.vy), dreta = p === b.carrier && !p.keeper ? p.team === 0 : p.vy < -0.35 ? true : p.vy > 0.35 ? false : p.team === 0;   // el portador sempre mira cap a la porteria rival
      const abans = this.patina.get(p.id) ?? false, patina = abans ? vel > 0.3 : vel > 1.0; this.patina.set(p.id, patina);
      // de cara a la càmera quan s'hi apropa molt (al mapa, +x és cap a la càmera), si ja hi ha els sprites patina_cam_*
      const ac = this.capCam.get(p.id) ?? false, ràfega = p === b.carrier && !p.keeper && this.rafega > 0 && !!this.tex('patina_cam_00'), cam = ràfega || patina && !p.keeper && this.tex('patina_cam_00') && (ac ? p.vx > 0.8 && p.vx > Math.abs(p.vy) * 0.8 : p.vx > 1.4 && p.vx > Math.abs(p.vy) * 1.3);
      this.capCam.set(p.id, !!cam);
      const pose = bully && !p.keeper && this.tex('repos') ? 'repos' : p.keeper ? (this.tex('porter_ajupit') ? 'porter_ajupit' : 'k_idle') : p.stun > 0 ? 'cau'
        : patina ? this.cicle(cam ? 'patina_cam' : 'patinac', p, vel) : (p.team === b.lastTeam || p === b.carrier ? 'idle' : 'defensa');   // quiet: l'equip amb la pilota 'idle', l'altre en posició de defensa
      let yb = YV(p.x); let flip = p.keeper ? p.team === 1 : !dreta;
      if (bully && c && (p === c || p.team !== c.team)) { // plantejament: els dos capitans dempeus i quiets, un a cada banda de la bola (el de l'usuari a l'esquerra), cadascú mirant l'altre
        yb = YV(10); const esq = p === c ? c.team === 0 : c.team !== 0;
        x = esq ? 112 : W - 112; flip = !esq;
      }
      const rit = p === c ? (p.ritme || 0) : 0;
      if (rit > 0.45 && patina && !cam) for (const [i, a] of [[2, 0.13], [1, 0.26]] as [number, number][]) // embranzida: deixa una estela d'imatges darrere
        this.sp('j' + p.id + '_e' + i, p, pose, Math.round(x) - (flip ? -1 : 1) * i * 16 * rit, yb, 0, flip, { vel, zoom: ZOOM_PAT, alpha: a * rit, z: yb - i });
      this.sp('j' + p.id, p, pose, Math.round(x), yb, 0, flip, { vel, zoom: ZOOM_PAT * (ràfega ? 1 + 0.22 * Math.sin(Math.PI * Math.min(1, (1.4 - this.rafega) / 1.4)) : 1) });
      if (p === b.carrier) { // la pilota, a la fulla de l'estic de la pose (de cara a la càmera: davant dels patins)
        const s = ESC_Y(yb) * ZOOM_PAT, t = cam ? { x: 7 * (flip ? -1 : 1), y: 1 } : puntaAlpicat(p, this.kit(p), 'patinac_00', flip ? -1 : 1) ?? puntaComodi(p, 'patinac_00', flip ? -1 : 1) ?? puntaEstic('patinac_00', flip ? -1 : 1);   // desplaçament FIX: la pilota va enganxada a l'estic i no salta amb els fotogrames
        bolaPortador = p.keeper ? { x: Math.round(x), y: yb - 3 } : bully ? { x: W / 2, y: yb - 2 } : { x: Math.round(x) + t.x * s, y: yb + t.y * s };   // al plantejament, la bola quieta al punt central, entre els dos capitans
      }
    }
    if (c && !c.keeper) { // ratlles de velocitat proporcionals a la velocitat real (també en diagonal), quan va ràpid
      const vc = Math.hypot(c.vx, c.vy), sg = c.vy < -0.2 ? 1 : c.vy > 0.2 ? -1 : (c.team === 0 ? 1 : -1), v = vc * S_M * 1.2;
      this.dRatlles += sg * v * dt;
      const rit = c.ritme || 0;
      if (rit >= 1 && !this.ritmePle) this.tEmbranzida = 0.9;   // el moment que agafa tota l'embranzida: crit breu
      this.ritmePle = rit >= 1; this.tEmbranzida = Math.max(0, this.tEmbranzida - dt);
      if (this.tEmbranzida > 0 && c.team === 0) { const u = 1 - this.tEmbranzida / 0.9; S.text('embranzida', T.embranzidaCrit, FOCUS_X, 96 - 10 * u, 15, '#ffe14a', { z: 3500, s: rebot(Math.min(1, u * 3)), alpha: Math.min(1, (1 - u) * 3) }); }
      if (vc > 0.8) S.ratlles(v * (2.2 + 1.6 * rit), 1, this.dRatlles / v);   // ratlles de velocitat des de velocitats baixes (més intenses com més corre)
      if (this.rafega > 0) this.liniesConc(FOCUS_X, 255, 70, 0.55 * Math.sin(Math.PI * Math.min(1, (1.4 - this.rafega) / 1.4)));
    }
    if (bolaPortador) { // portada: enganxada a l'estic i rodant (gira segons la velocitat i el sentit de la marxa)
      const vc = c ? Math.hypot(c.vx, c.vy) : 0, sg = c && c.vy > 0.2 ? -1 : 1, k = 2 * ZOOM_PAT * BOLA_K;
      if (vc > 0.15) this.girBola = (this.girBola + vc * 260 * sg * dt) % 360;   // només roda quan es mou: aturada (sacada, plantejament) no gira
      this.S.sprite('bola', spriteBola(this.scene), undefined, bolaPortador.x, bolaPortador.y, { ox: 0.5, oy: 0.5, s: k, z: 900, angle: this.girBola });
    }
    else this.bola(Math.round(X(b.y)), YV(b.x) - 3, 2 * ZOOM_PAT);
  }
  /** Línia de mig i cercle central en perspectiva, de marge a marge de la pista, quan són a la vista. */
  private liniaMig(X: (ym: number) => number): void {
    const x = X(20); if (x < -120 || x > W + 120) return;
    const g = this.S.gBack, o = this.S.ox, yc = YB(10) - this.ofY;   // de la tanca (y 140) fins al marge de sota de la pantalla
    g.lineStyle(3, 0xffffff, 0.8); g.lineBetween(o + x, 138, o + x, TOP_H + 260); g.strokeEllipse(o + x, yc, 6 * S_M * CERCLE_K, 30 * CERCLE_K);   // cercle central a l'escala dels jugadors (que es dibuixen amb zoom)
    g.fillStyle(0xffffff, 0.9); g.fillEllipse(o + x, yc, 7, 3);   // punt central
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
      const ax = 96, ay = 286 + Math.sin(t * 3) * 1.5, z = tune.duel_atacant_zoom;   // el portador de la pilota, més gran que l'escala de l'entorn: és el protagonista del duel
      this.spn('att', d.att, 'idle', ax, ay, 0, 1, { zoom: z }); { const q = this.punta('idle', ax, ay, 0); this.bnEstic(ax + (q.x - ax) * z, ay + (q.y - ay) * z, 2.6 * z, 790); }   // la pilota és més lluny que els defensors d'esquena (z 800): queda darrere seu
      const grans: [any, number][] = d.def2 ? [[d.def, 262], [d.def2, 340]] : [[d.def, 304]];   // només el defensor del duel (el de l'acció del menú): cap altre jugador a la cinemàtica
      grans.forEach(([q, nx], i) => { const bal = Math.sin(t * 2.4 + i * 1.7) * 2; this.sp('def' + i, q, 'def_esquena', Math.round(this.N(nx)) + bal, TOP_H + 150, d.def2 ? 5.2 : 6.4, this.N(nx) > this.N(ax), { z: 800 + i, fixa: true }); /* d'esquena, mirant cap a l'atacant: la pose mira a l'esquerra i es gira si l'atacant queda a la dreta */ });
    } else if (d.kind === 'shot' && d.def && d.def.keeper && d.att.team === 1) { // el rival xuta i l'usuari decideix com para: primer pla de la cara del porter (el menú porta el seu nom), no del xutador
      this.bandaCara(d.def, 0.85 + 0.05 * Math.sin(t * 2), this.colorEquip(d.def, PAL.caraPorter), this.posePorter('base', true), PORTER_CARA[0], PORTER_CARA[1]);
    } else if (d.def && d.def.keeper) { // cara a cara amb el porter: la mateixa escena que el regat al porter (porteria al fons, l'atacant d'esquena i gran), quieta mentre es decideix
      this.regatPorter({ d: { ...d, win: false } }, { pla: 'troba' } as Pla, 0.35);
    } else { // xut: només el xutador, en contrapicat (sense porteria: surt de l'escena)
      this.camN(-7, 1.3, 150, 215 + Math.sin(t * 2) * 2);
      this.spn('att', d.att, 'idle', 120, 326, 3.8, 1); { const t = this.punta('idle', 120, 326, 3.8); this.bnEstic(t.x, t.y, 3); }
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
  /** Pilota a la punta de l'estic: a nivell de terra, al costat de la pala (el seu centre és a l'alçada de la punta, no a sobre), com si l'estic la colpegés i la conduís. */
  private bnEstic(nx: number, y: number, s = 2.4, z = 900): void { this.bn(nx, y + 2.4 * s, s, z); }
  private bn(nx: number, y: number, s = 2.4, z = 900): void { this.bola(Math.round(this.N(nx)), y, s, z); }
  /** Càmera normalitzada: gir (positiu = horari cap a l'atac), ampliació i punt de mira. */
  private camN(roll: number, zoom: number, fnx = 180, fy = TOP_H / 2): void { this.S.camera({ roll: roll * this.dir, zoom, dx: this.N(fnx) - W / 2, dy: fy - TOP_H / 2 }); }
  /** Fons de pista que es mou en sentit contrari a l'atac (el jugador «avança» sense moure's de la càmera). */
  private pista(v0: number): void { const v = v0 * tune.parallax_pista; this.S.fons('pista', { scroll: this.dir * state.t * v }); if (v0 >= 60) this.S.ratlles(v, this.dir, state.t); }   // parallax molt ràpid del parquet (config parallax_pista)
  /** Tall diagonal de manga (cobreix `k`=0..1 des de l'esquerra, o es retira `k`=1..0 si `surt`). Sense flaix blanc. */
  private tall(k: number): void {
    if (k <= 0) return;
    if (tune.tall_cortina < 0.5) { if (k >= 0.97) { this.S.gFront.fillStyle(0x0a0f2c, 1); this.S.gFront.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600); } return; }   // tall sec: un sol fotograma fosc al final
    const g = this.S.gFront, o = this.S.ox, base = lerp(-130, W + 300, Math.min(1, k)), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o - 400, y0, o + xb(y0), y0, o - 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o - 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  /** Tall que es retira (la imatge nova apareix de dreta a esquerra... de dalt a baix, `u`=0..1). */
  private tallSurt(u: number): void {
    if (u >= 1) return;
    if (tune.tall_cortina < 0.5) { if (u <= 0.03) { this.S.gFront.fillStyle(0x0a0f2c, 1); this.S.gFront.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600); } return; }   // tall sec: un sol fotograma fosc a l'inici
    const g = this.S.gFront, o = this.S.ox, base = lerp(-380, W + 300, u), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o + xb(y0), y0, o + W + 400, y0, o + W + 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o + W + 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  private flaix(a: number): void { const g = this.S.gFront; g.fillStyle(0xffffff, a); g.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600); }

  // ---------------------------------------------------------------- cinemàtiques per beats
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'guio') return this.cineGuio(c);   // esdeveniments de guió (ui/EscenesGuio.ts)
    if (c.kind === 'banner' || c.kind === 'bully') return this.cineBanner(c);
    this.dir = c.d.att.team === 0 ? 1 : -1;
    if (this.cineRef !== c || this.beatCine !== c.beat) { this.cineRef = c; this.beatCine = c.beat; this.posesCine.clear(); }   // pla nou: les poses es mostren de seguida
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
    // la càmera no fa zoom a l'aspecte Tsubasa: els jugadors (i la pilota) es fan grans amb ZOOM_SAC, i la pilota a l'estic s'escala igual
    const Z = ZOOM_SAC, A = { x: 190, y: 304, s: 2.9 }, M = { x: 110, y: 310, s: 3.1 }, zo = { zoom: Z };
    const pz = (pose: string, P: { x: number; y: number; s: number }, cara = 1) => { const q = this.punta(pose, P.x, P.y, P.s, cara); return { x: P.x + (q.x - P.x) * Z, y: P.y + (q.y - P.y) * Z }; };
    { const t0 = pz('idle', A); A.x += 180 - t0.x; }   // el sacador es col·loca de manera que la fulla de l'estic toqui la pilota al punt central (no entre les cames)
    const bolaP = pz('passada', A, -1), bolaM = pz('patina_2', M), BS = 2.6 * Z;
    this.camN(0, 1.1, 150, 200);
    if (b === 0) { const t0 = pz('idle', A); this.spn('att', a, 'idle', A.x, A.y, A.s, 1, zo); this.bnEstic(t0.x, t0.y, BS); }   // la pilota, EXACTAMENT al centre del cercle                       // xiulet: només el sacador
    else if (b === 1) { // passada enrere: el sacador gira l'estic cap a la seva porteria i la pilota surt cap a l'esquerra
      // el sacador es queda congelat amb la postura de passada fins al final del pla (com als animes), sense tornar a la postura de preparat
      const w = seg(p, 0.15, 1), q = { x: lerp(bolaP.x, -30, ease(w)), y: lerp(bolaP.y, bolaM.y, ease(w)), s: BS };
      this.spn('att', a, 'passada', A.x, A.y, A.s, -1, zo);
      if (w > 0) this.bolaRodant(this.N(q.x), q.y, q.s, this.dir === 1 ? 180 : 0); else this.bnEstic(bolaP.x, bolaP.y, q.s); }   // la passada rodant pel parquet
    else { const w = ease(Math.min(1, p * 1.6)), q = { x: lerp(340, bolaM.x, w), y: bolaM.y, s: BS };   // el company la rep patinant: la pilota li arriba des de la dreta (continuïtat del moviment cap a l'esquerra)
      this.spn('tg', m, 'patina_2', M.x, M.y, M.s, 1, zo); this.bnEstic(q.x, q.y, q.s); }
  }

  // ---------------------------------------------------------------- regat
  /** Regat: persecució baixa, el defensa creix des del fons, primer pla de peus i pilota, i la sortida (o la robada). */
  private cineRegat(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, def = d.def, win = d.win && !d.foul, S = this.S, esp = this.especial(d), yb = 322, e = ease(p);
    if (b === 2 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 3 && win ? 150 : 80);
    if (b === 0) { // avança amb la pilota: càmera baixa que el persegueix; el defensa, minúscul al fons
      this.camN(-5, 1.15, 150, 190);
      { const pa = this.cadencia(4), t = this.punta(pa, 150, yb, 3.2); this.spn('att', att, pa, 150, yb, 3.2); this.bnEstic(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, this.cadencia(3), lerp(310, 290, e), lerp(266, 272, e), lerp(1.45, 1.7, e), -1);
    } else if (b === 1) { // el defensa li surt a l'encontre: creix cap a la càmera
      this.camN(lerp(-5, 5, e), lerp(1.15, 1.4, e), lerp(150, 205, e), lerp(190, 200, e));
      { const pa = this.cadencia(4), x = lerp(150, 165, e), t = this.punta(pa, x, yb, 3.2); this.spn('att', att, pa, x, yb, 3.2); this.bnEstic(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, this.cadencia(3), lerp(320, 250, e), lerp(272, 320, e), lerp(1.7, 3.3, e), -1);   // van l'un cap a l'altre
    } else if (b === 2) { // la jugada: primer pla extrem dels peus i la pilota (el cap queda fora del quadre)
      this.camN(-10, 2.0, 215, 292);
      // el xoc: l'atacant s'hi llança amb el regat i el defensa fa l'entrada (poses exagerades); esclat al punt de contacte
      this.spn('att', att, p > 0.12 ? 'regat' : 'driblat', 172, yb, 3.8);
      if (def) this.spn('def', def, p > 0.08 ? this.anim('intercepta', seg(p, 0.08, 0.5), 'entrada') : 'defensa', lerp(275, 262, ease(seg(p, 0, 0.5))), yb, 3.8, -1);
      if (p < 0.22) this.bolaAnime(this.N(224), yb - 2, 3.4, 0, 0, 1 - p / 0.22); else this.bn(224 + Math.sin(p * 11) * 9, yb - 6, 3.4);
    } else if (d.foul) { // falta
      this.camN(-6, 1.35, 215, 262);
      this.spn('att', att, 'cau', 175, yb, 3.5); if (def) this.spn('def', def, 'defensa', 262, yb, 3.7, -1); this.bn(220, yb - 4, 2.8);
    } else if (d.res === 'embolicada') { // s'embolica: els dos s'hi barallen i la pilota queda entre els estics
      this.camN(0, 1.45, 218, 270);
      this.spn('att', att, 'defensa', 190, yb, 3.5); if (def) this.spn('def', def, 'defensa', 250, yb, 3.5, -1); this.bn(220 + Math.sin(p * 14) * 3, yb + 2, 3);
    } else if (win) { // el deixa enrere: la càmera l'acompanya en un gir ràpid
      this.camN(lerp(2, 9, e), 1.2, lerp(195, 285, e), 236);
      { const pa = this.cadencia(4), x = lerp(175, 330, e), sa = lerp(3.5, 3.1, e), t = this.punta(pa, x, yb + 6, sa); this.spn('att', att, pa, x, yb + 6, sa); this.bnEstic(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, p > 0.2 ? 'cau' : 'defensa', 250, yb, 3.3, -1);
    } else if (def) { // el defensa li roba la pilota i se'n va cap a la seva porteria (cap a -x)
      const k = seg(p, 0.3, 1), dx = lerp(250, 150, ease(k));
      this.camN(lerp(-3, -9, e), 1.3, lerp(225, 185, e), 240);
      this.spn('att', att, p > 0.2 ? 'cau' : 'driblat', 175, yb, 3.4);
      { const pd = p > 0.3 ? this.cadencia(4) : 'entrada', t = this.punta(pd, dx, yb + 6, 3.6, -1); this.spn('def', def, pd, dx, yb + 6, 3.6, -1); this.bnEstic(t.x, t.y, 2.8); }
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
      return { x, y, s: lerp(2.5, 1.5, w) };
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
      this.spn('att', att, this.anim('passa', p * 0.3, 'idle'), P0.x, P0.y, P0.s, 1); this.bnEstic(b0.x, b0.y, 2.9);   // la passada és UNA animació (spritesheet) de tota l'escena
      if (tg) this.spn('tg', tg, this.cadencia(3), lerp(P1.x - 60, P1.x, e), P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 1) { // passa: primer pla del xutador amb l'estic enrere
      this.camN(-9, 1.5, P0.x + 70, 270);
      this.spn('att', att, this.anim('passa', 0.3 + 0.7 * p, p < 0.7 ? 'driblat' : 'passada'), P0.x, P0.y, P0.s, 1); this.bnEstic(b0.x, b0.y, 2.9);   // prepara amb l'estic baix i escombra
      if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 2) { // la pilota viatja (la càmera la segueix): avança sola
      const w = ok ? lerp(ini, 1, e) : lerp(ini, WI, e), q = bola(w);   // `ini`: part del carril que la pilota ja ha fet quan comença el pla (el pla del cel hi ha passat abans)
      this.camN(lerp(-9, 4, e), lerp(1.5, 1.1, e), lerp(P0.x + 70, 235, e), lerp(275, 262, e));
      this.spn('att', att, this.anim('passa', 1, 'passada'), P0.x, P0.y, P0.s, 1);   // es queda al final de l'animació (sense tornar a 'idle')
      if (tg) this.spn('tg', tg, this.cadencia(3), P1.x, P1.y, P1.s, 1);
      if (def && tall && p > 0.5) { const k = ease(seg(p, 0.5, 0.88)); this.spn('def', def, k > 0.1 ? this.anim('intercepta', k, pInt) : 'defensa', lerp(dpos.x, posLl.x, k), lerp(dpos.y, posLl.y, k), dpos.s, -1); }   // es llança just abans que hi arribi la pilota
      else if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
      const q2 = bola(Math.min(1, w + 0.03)), aire = A.bank || d.atkAct === 'p_aixecada', ang = this.angVol(q.x, q.y, q2.x, q2.y);
      if (aire) this.bolaAnime(this.N(q.x), q.y, q.s, ang, 0.8); else this.bolaRodant(this.N(q.x), q.y, q.s, ang);   // la passada va per terra (rodant); només la de banda i l'aixecada van per l'aire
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
      if (!def || d.portaBuida) return;
      const shuffle = b <= 1 && !davant ? Math.sin(t * 3) * 4 : 0, ue = ease(seg(u, 0.1, 0.75));
      const treu = !fora && u > 0.55, x = lerp(CX, xk, ue) + shuffle, mira = salva ? side : -side;
      const salt = !fora ? Math.sin(Math.PI * seg(u, 0.4, 0.75)) : 0;   // pas intermedi entre ajupit i parada: s'inclina cap al costat i fa un petit salt
      this.sp('por', def, treu ? poseK : poseB, x, gb - 2 - salt * 5, ks, treu ? mira < 0 : false, { fixa: true, z: 400, angle: salt * 9 * (salva ? side : -side) * (treu ? 0.4 : 1) });
    };
    // ---- xutador d'esquena en primer pla (només des de darrere)
    // el xutador queda a l'altra banda d'on va la pilota, perquè el vol es vegi net (no passa per darrere del seu cos)
    const fl = side < 0, sx = fl ? 262 : 98, syb = 340 + (b === 0 ? Math.sin(t * 9) * 2 : 0), ss = 2.8;
    if (!davant) this.sp('att', att, b >= 2 && (b > 2 || p > 0.12) ? 'esquena' : 'esq_xut0', sx, syb, ss, fl, { z: 800, fixa: true });
    // ---- pilota: des de l'estic (darrere) o des de la càmera (davant) fins a la porteria, en un sol vol continu
    const t0 = puntaEstic('esq_xut0', fl ? -1 : 1), P0 = davant ? { x: CX + 34, y: TOP_H + 30, s: 9 } : { x: sx + t0.x * ss, y: syb + t0.y * ss, s: 2.8 };
    const vol = (u: number) => { const w = davant ? 1 - Math.pow(1 - u, 2.2) : u; return { x: lerp(P0.x, tx, w), y: lerp(P0.y, ty, w) - (davant ? 26 : 12) * Math.sin(Math.PI * u), s: lerp(P0.s, 2.8, w) }; };
    const zB = davant ? 900 : 780;   // des de darrere, la pilota sempre és més lluny que el xutador d'esquena (z 800): mai per davant del seu cos
    const volAnim = (u: number, estira: number) => { const q = vol(u), q2 = vol(Math.min(1, u + 0.03)); this.bolaAnime(q.x, q.y, q.s, Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI, estira, 0, zB); };
    if (b <= 1) { this.bola(P0.x, P0.y, 2.8, zB); porter(0); }
    else if (b === 2) { // al cop s'aixafa; després surt cap a la porteria
      const u = Math.min(1, seg(p, 0.1, 1)) * 0.5, q = vol(u);
      if (p < 0.1) this.bolaAnime(q.x, q.y, q.s, 0, 0, 1, zB); else volAnim(u, 0.7); porter(0);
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
    porter(1); let bx = tx, by = ty, bs = 2.6;
    if (fora) { // segueix fins a la tanca del fons, hi xoca (esclat i so de fusta) i torna rebotant cap a la pista
      const k = seg(p, 0, 0.28), r = seg(p, 0.28, 1), fx = tx + side * 30, fy = TSUBASA ? 132 : 170;
      if (r <= 0) { bx = lerp(tx, fx, k); by = lerp(ty, fy, k); bs = lerp(2.6, 2.1, k); }
      else { bx = lerp(fx, CX + side * 40, r); by = lerp(fy, 318, ease(r)) - 46 * Math.sin(Math.PI * r); bs = lerp(2.1, 3.4, ease(r)); this.xocTanca(c, fx, fy - 2); }
      if (r > 0 && r < 0.2) { this.bolaAnime(fx, fy, 1.6, 0, 0, 1 - r / 0.2); return; }
    } else if (erra) { by = ty - 6 * ease(seg(p, 0, 0.5)); bs = 2.6; gF.lineStyle(2, 0xffffff, 1 - p); gF.strokeCircle(o + tx, ty, 6 + p * 36); gF.strokeCircle(o + tx, ty, 3 + p * 20); }
    else if (d.pal) {
      const post = CX + side * GW / 2, k = seg(p, 0, 0.4), r = seg(p, 0.4, 1);
      bx = r > 0 ? lerp(post, post - side * 60, r) : lerp(tx, post, k); by = r > 0 ? lerp(ty, 332, r) - 40 * Math.sin(Math.PI * r) : ty; bs = r > 0 ? lerp(2.6, 3.4, r) : 2.6;
      if (r > 0) this.impacte(c, 'pal', post, ty, 0.5, [0xffffff, 0xff7a2a]);
    } else { // aturada: la pilota toca el guant o la guarda
      this.impacte(c, 'para', tx, ty - 2, 1.1);
      const k = seg(p, 0, 0.22);
      if (d.res === 'rebound') { const r = ease(seg(p, 0.12, 1)); bx = lerp(tx, tx + side * 90, r); by = lerp(ty, 332, r) - 50 * Math.sin(Math.PI * r); bs = lerp(2.6, 3.4, r); }
      else if (g.tipus === 'cama') { by = lerp(ty, KY, ease(seg(p, 0.15, 0.5))); bs = 2.6; }   // la guarda la mata i cau davant del porter
      else bs = 2.6;                                                                             // el guant l'atrapa
      if (k < 1) { this.bolaAnime(tx, ty, 3.2, 0, 0, 1 - k); return; }
    }
    if (erra) { gF.fillStyle(0xfff3b0, 0.28 * (1 - p * 0.6)); gF.fillCircle(o + bx, by - 4.5 * bs * BOLA_K, 5.5 * bs * BOLA_K * 1.5); }   // halo: la pilota que supera el porter es veu clarament, darrere seu
    this.bola(bx, by, bs, erra ? 200 : 790);   // mai per davant del xutador d'esquena (z 800)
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
    this.cinePla(c, b, pl, p);
    codiColorPla(this.S, c.d.att?.team, pl.pla);   // càlid (atac nostre) / fred (atac rival) / neutre (porter, àrbitre)
    if (b === 0 && (c.d.esperitAtt || c.d.esperitDef)) { // esperit d'equip encès: marc daurat i crit al primer pla de la jugada
      const g = this.S.gFront, a = 0.5 + 0.4 * Math.sin(state.t * 14); g.lineStyle(6, 0xffe14a, a); g.strokeRect(this.S.ox + 3, 3, W - 6, TOP_H - 6);
      this.S.text('esperit', T.esperitCrit, W / 2, 96, 13, '#ffe14a', { z: 4200, s: rebot(seg(p, 0, 0.35)) });
    }
    if (['cos', 'passa', 'jugada'].includes(pl.pla) && ACT[c.d.atkAct]) this.franja(String(ACT[c.d.atkAct].name).toUpperCase(), PAL.atac, p);   // el nom de la jugada de l'atacant, a la mateixa franja que el del defensor
  }
  /** Cert mentre dura el congelat final del gol (`gol_congela_s`). */
  private congelat(c: any): boolean { return !!c.fx && c.fx.congelaFins != null && state.t < c.fx.congelaFins; }
  /** Fotograma fix d'anime: to càlid i dessaturat i un marc clar fi, com la imatge aturada del final d'un episodi. */
  private fotoFixa(): void {
    const g = this.S.gFront, o = this.S.ox;
    g.fillStyle(0xf3dfb8, 0.2); g.fillRect(o, 0, W, TOP_H);
    g.lineStyle(3, 0xfff4dc, 0.85); g.strokeRect(o + 6, 6, W - 12, TOP_H - 12);
  }
  /** Dibuixa el pla `pl` (el b-èsim) de la jugada. */
  private cinePla(c: any, b: number, pl: Pla, p: number): void {
    if (pl.pla === 'defensor') return this.plaDefensor(c, p);   // passada i regat: la resposta del defensor (entrada, bloqueig o marcatge)
    if (pl.pla === 'arbitre') return plaArbitrePas(this.ctxPas(), c, p);     // falta: l'àrbitre xiula (ui/PlansPassada.ts)
    if (c.kind === 'pilota') return plaPilotaPas(this.ctxPas(), c, pl.pla, p);   // duel per la pilota solta o per una passada rival en vol
    if (pl.pla === 'camp') return plaCampPas(this.ctxPas(), c, p);           // passada: vista de dalt, inclinada i que s'apropa
    if (c.kind === 'shot' && (pl.pla === 'bloca' || (pl.pla === 'resultat' && c.d.res === 'blocat'))) return this.plaBloca(c, pl.pla === 'bloca' ? p : 1 + p);   // xut tallat per un jugador de camp
    if (c.kind === 'shot' && pl.pla === 'resultat' && c.d.res === 'goal') { this.plaXarxa(c, 1 + p); if (this.congelat(c)) this.fotoFixa(); return; }   // gol: la pilota continua rodant a la xarxa estirada (després d'un instant congelat)
    if (c.kind === 'shot') {
      if (pl.pla === 'record') this.plaRecord(c, p);
      else if (pl.pla === 'cara') this.plaCara(c, p);
      else if (pl.pla === 'no_arriba') this.plaNoArriba(c, p);
      else if (pl.pla === 'porter_cara') this.plaPorterCara(c, p);
      else if (pl.pla === 'xarxa') this.plaXarxa(c, p);
      else if (pl.pla === 'cos') this.plaCos(c, p);
      else if (pl.pla === 'aixeca') this.plaAixeca(c, p);
      else if (pl.pla === 'silenci') this.plaSilenci(c, p);
      else if (pl.pla === 'insert_bota') this.plaInsert(c, p);
      else if (pl.pla === 'sorpresa') this.plaSorpresa(c, p);
      else if (pl.pla === 'carrega') plaCarrega(this.ctxEsp(), c, p);
      else if (pl.pla === 'cama') this.plaCama(c, p);
      else if (pl.pla === 'ull_porter') this.plaUllPorter(c, p);
      else if (pl.pla === 'cel') this.plaBolaXut(c, p);
      else if (pl.pla === 'porter') this.plaPorter(c, p);
      else this.plaResultatXut(c, p);
    } else if (c.kind === 'pass') {   // la paret (el portador rep la tornada i deixa enrere el defensor, o el defensor la talla) també és a ui/PlansPassada.ts
      // passa → insert_bota → (defensor, camp) → vol (el defensor pot tallar) → resultat
      if (pl.pla === 'cel_passada') this.plaCel(c, p, 'passada');
      else plaPassada(this.ctxPas(), c, pl.pla, p);   // passa, insert_bota, vol i resultat: ui/PlansPassada.ts
    } else { // regat: avança → es troba → (estrelles) → jugada → resultat; reaprofiten els beats 0-3 del regat
      if (pl.pla === 'estrelles') this.plaEstrelles(c, p);
      else this.regatPla(c, pl, p);   // càmera d'anime (ui/CamRegat.ts)
    }
  }
  /** Sons i efectes d'impacte d'un pla (una sola vegada per pla): el cop surt a la inserció de la bota, al cel de la passada o a la jugada del regat; el resultat té el seu so. */
  private sonsPlans(c: any, b: number, pl: Pla): void {
    const f = c.fx || (c.fx = {}), d = c.d, J = this.juice, k = 'b' + b; if (f[k]) return; f[k] = 1;
    const xut = c.kind === 'shot', fort = xut && this.especial(d);
    const base = d.defAct && ACT[d.defAct] ? (ACT[d.defAct].base || d.defAct) : '';
    if (pl.pla === 'insert_bota' || pl.pla === 'cel_passada' || pl.pla === 'jugada') {
      so(fort ? 'copFort' : xut ? 'cop' : pl.pla === 'cel_passada' ? 'copSuau' : base === 'd_entrada' ? 'tacle' : 'cop');   // cada cop sona segons la jugada: xut potent, xut, toc de passada o entrada
      if (J) {   // pressupost d'efectes (bloc 3): un sol efecte fort per jugada. Sacsejada i vibració només a l'especial; el xut normal, un instant quiet; passades i regats, només l'espurna
        if (fort) { J.congela(0.24); J.tremola(9); J.vibra(60); }   // als especials, el flaix és el fotograma d'impacte invertit (CamEspecial)
        else if (xut) J.congela(0.13);
        J.esclat(180, 170, fort ? 30 : xut ? 14 : 8, { forma: 'estrella', cols: [0xffffff, 0xffe14a, 0x7fd1ff], vmin: 90, vmax: fort ? 300 : 200, g: 30, vida: 0.4, mida: 3 }); if (xut) J.anell(180, 170, 0xffffff, fort ? 90 : 60, 4);
      }
    }
    else if (pl.pla === 'bloca') { so('tacle'); if (J) J.congela(0.08); }
    else if (pl.pla === 'defensor') so(base === 'd_entrada' ? 'tacle' : base === 'd_bloqueig' ? 'parada' : 'whoosh');
    else if (pl.pla === 'pilota_disputa') so(d.opcio === 'arriba' ? 'whoosh' : 'xoc');
    else if (pl.pla === 'camp') so('whoosh');
    else if (pl.pla === 'resultat') {
      if (d.foul) so('baix');
      else if (!xut) so(d.win ? 'ding' : 'baix');
      else if (d.res === 'goal') { so('estrelles'); f.tCongela = state.t; f.congelaFins = state.t + tune.gol_congela_s; J?.congela(tune.gol_congela_s); }   // congelat final d'episodi: la imatge del gol queda quieta un instant else if (d.res === 'anul') so('buzzer');
      else if (d.pal) so('fusta'); else if (d.res === 'blocat') so(d.blocat === 'queda' ? 'ding' : 'parada'); else if (d.res === 'save' || d.res === 'rebound') so('parada'); else if (d.res !== 'fora') so('baix');   // 'fora': el so de fusta el fa l'escena quan la pilota xoca contra la tanca
    } else if (pl.pla === 'arbitre') so('xiulet');
    else if (pl.pla !== 'porter' && pl.pla !== 'silenci' && pl.pla !== 'record') so('whoosh');   // el silenci abans del xut no sona
  }
  /** Fons de línies verticals verdes que corren (el cos va «a tota velocitat»); `v` px/s. */
  private liniesVerticals(v: number): void {
    const g = this.S.gBack, o = this.S.ox, T = W + 60;
    g.fillStyle(PAL.fonsXut, 1); g.fillRect(o - 20, -20, W + 40, TOP_H + 40);
    for (let i = 0; i < 46; i++) {
      const w = 2 + Math.floor(hashN(i * 1.7) * 6), x = ((((hashN(i * 3.3) * T - state.t * v * (0.6 + hashN(i * 5.1) * 0.9)) % T) + T) % T) - 30;
      g.fillStyle(i % 3 ? 0x2fd24a : 0x8dff9f, 0.35 + 0.5 * hashN(i * 9.7)); g.fillRect(o + x, -20, w, TOP_H + 40);
    }
  }
  /**
   * Franja panoràmica de color amb barres negres i ratlles de velocitat; el jugador `jug` es veu de cara, molt ampliat (el cap a `HX`,`HY` unitats
   * dels peus de la pose), amb el seu nom a sota. Es fa servir a la cara del xutador, a la del porter i a la del golejador.
   */
  /** Cara del jugador en un primer pla: el seu retrat amb l'expressió `expr` (decidida, sorpresa o pànic); buit si no en té. */
  nomExpressio(jug: any, expr: string): string {
    return nomRetrat(jug, expr) ?? '';   // retrat de l'art nou (decidida, sorpresa o pànic)
  }
  /**
   * Primer pla d'una cara a l'estil Tsubasa: franja PANORÀMICA INCLINADA (barres negres en diagonal) amb el color de l'equip, línies radials que
   * convergeixen a la cara i ratlles de velocitat diagonals; la cara entra «a cop de zoom» (amb sobrepàs), després s'apropa lentament, queda
   * descentrada cap a un costat (`op.lado`, ±1: composició asimètrica) i té un reflex a l'ull. `op.entrada` tria el tall d'entrada: `flaix` (per defecte),
   * `whip` (escombratge) o `contrast` (blanc i negre alternats).
   */
  private bandaCara(jug: any, p: number, color: number, pose: string, HX: number, HY: number, expr?: string, op: { lado?: number; entrada?: 'flaix' | 'whip' | 'contrast'; ull?: [number, number]; mirada?: boolean; titol?: string } = {}): void {
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, e = ease(p), mir = !!op.mirada, Y0 = mir ? 78 : 36, Y1 = mir ? 238 : 290, CY = (Y0 + Y1) / 2 + 14, t = state.t, lado = op.lado ?? 1, incl = 0.06 * lado;
    const zk = copDeZoom(p, 0.15), fx = 180 - 26 * lado - 12 * lado * e;   // x del centre de la cara: descentrada, i es desplaça lentament enrere
    S.fons('color', { color: tint(color, -0.6) });
    g.fillStyle(color, 1); g.fillRect(o - 40, -40, W + 80, TOP_H + 80);
    liniesRadials(g, o, fx, CY, t, { n: 30, r0: 80, r1: 460, col: tint(color, 0.4), a: 0.5, gruix: 0.05, seed: lado });   // línies d'impacte que apunten a la cara
    liniesDir(g, o, 0.2 * lado, t, { n: 30, cols: [tint(color, 0.55), 0xffffff, 0xff9a5a], a: 0.55, vel: 1300, llarg: 190, gruix: 2.6, cy: CY, buit: 70, seed: 3 });   // ratlles de velocitat diagonals que passen per darrere
    const sc = mir ? 0.82 * lerp(0.9, 1.0, zk) * lerp(1, 1.1, e) : (Y1 - Y0) / 512 * lerp(0.8, 1.0, zk) * lerp(1, 1.13, e), tremol = Math.sin(t * 70) * 1.4;
    const kx = expr ? texturaExpressio(this.scene, this.nomExpressio(jug, expr), this.kit(jug)) : null;
    if (kx) {
      const ullp = op.ull ?? [0.63, 0.43], x0 = mir ? 180 - 8 * lado - ullp[0] * 512 * sc + 0.12 * 512 * sc * lado + tremol : fx - 256 * sc + tremol, y0 = mir ? CY - ullp[1] * 512 * sc : CY - 285 * sc;
      S.sprite('cara', kx, undefined, x0, y0, { ox: 0, oy: 0, s: sc, z: 50 });   // cara expressiva (AutoSprite)
      const ull = op.ull ?? [0.63, 0.43], pu = seg(p, 0.3, 0.55);
      if (pu > 0 && pu < 1) S.sprite('lluentor', this.glint(), undefined, x0 + ull[0] * 512 * sc, y0 + ull[1] * 512 * sc, { ox: 0.5, oy: 0.5, s: 3.4 * Math.sin(pu * Math.PI), z: 60, angle: pu * 60 });   // reflex a l'ull
    } else this.sp('cara', jug, pose, fx - HX * lerp(10, 12.5, e) + tremol, CY - HY * lerp(10, 12.5, e), lerp(10, 12.5, e), false, { fixa: true, z: 50 });
    if (mir) { liniesDir(gF, o, 0.03 * lado, t, { n: 44, cols: [0xff1a1a, 0xff2a2a, 0xff4a2a, 0xffffff], a: 0.9, vel: 2600, llarg: 380, gruix: 6, cy: CY, buit: 0, seed: 9 }); liniesDir(g, o, 0.03 * lado, t, { n: 40, cols: [0xe01818, 0xff3a2a], a: 0.9, vel: 1500, llarg: 280, gruix: 7, cy: CY, seed: 4 }); }   // línies cinètiques vermelles
    vinyeta(gF, o, 0.4);
    const ent = op.entrada ?? 'flaix';
    if (ent === 'whip') escombratge(gF, o, p, -lado, color, 0.2); else if (ent === 'contrast') flaixContrast(gF, o, 1 - p / 0.06, this.scene.time.now / 1000); else if (this.flaixEntrada(state.cine, p, 0.1)) this.flaix(0.5 * (1 - p / 0.1));
    barresInclinades(gF, o, Y0, Y1, incl);
    const f = (y: number, x: number): number => y - incl * (x - W / 2);   // franja fosca a baix, inclinada com la barra
    if (!op.titol) { gF.fillStyle(0x000000, 0.7); gF.fillTriangle(o, f(Y1 - 34, 0), o + W, f(Y1 - 34, W), o + W, f(Y1, W)); gF.fillTriangle(o, f(Y1 - 34, 0), o + W, f(Y1, W), o, f(Y1, 0)); }
    if (op.titol) { // franja del NOM DE LA TÈCNICA (sense onomatopeies) sota la mirada, i el del jugador a sobre
      const yt = Y1 + 12, ft = rebot(seg(p, 0.05, 0.35)), dx = (1 - Math.min(1, ft)) * 360 * lado;
      gF.fillStyle(0x000000, 0.75); gF.fillTriangle(o - 20 + dx, f(yt - 4, 0), o + W + 20 + dx, f(yt - 4, W), o + W + 20 + dx, f(yt + 46, W)); gF.fillTriangle(o - 20 + dx, f(yt - 4, 0), o - 20 + dx, f(yt + 46, 0), o + W + 20 + dx, f(yt + 46, W));
      gF.fillStyle(0xffe14a, 1); gF.fillTriangle(o - 20 + dx, f(yt + 41, 0), o + W + 20 + dx, f(yt + 41, W), o + W + 20 + dx, f(yt + 46, W)); gF.fillTriangle(o - 20 + dx, f(yt + 41, 0), o - 20 + dx, f(yt + 46, 0), o + W + 20 + dx, f(yt + 46, W));
      S.text('nom', String(jug.name).toUpperCase(), W / 2 + dx, Y0 - 16, 11, COL.blanc, { z: 4000, angle: -Math.atan(incl) * 180 / Math.PI });
      S.text('tecnica', op.titol.toUpperCase(), W / 2 + dx, yt + 20, 21, '#ffe14a', { z: 4000, angle: -Math.atan(incl) * 180 / Math.PI });
    } else S.text('nom', String(jug.name).toUpperCase(), W / 2, Y1 - 17, 16, COL.blanc, { z: 4000, s: rebot(seg(p, 0, 0.3)), angle: -Math.atan(incl) * 180 / Math.PI });
  }
  /** Pla de la cara del xutador (franja vermella). */
  /** Color de la franja de cara d'un jugador: la samarreta del seu equip una mica fosca (vinyeta amb els colors de l'equip); si no es pot llegir, `reserva`. */
  private colorEquip(jug: any, reserva: number): number {
    const h = String(this.kit(jug)?.shirt ?? ''), m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return reserva;
    const n = parseInt(m[1], 16), f = 0.72; return (Math.round(((n >> 16) & 255) * f) << 16) | (Math.round(((n >> 8) & 255) * f) << 8) | Math.round((n & 255) * f);
  }
  private plaCara(c: any, p: number): void {
    const esp = this.especial(c.d), nom = esp ? String(ACT[c.d.atkAct].name) : undefined;   // especial: cut-in panoràmic de la mirada amb línies vermelles i el nom de la tècnica a la franja
    this.bandaCara(c.d.att, p, this.colorEquip(c.d.att, PAL.caraXutador), this.tex('xut_front_carrega') ? 'xut_front_carrega' : 'idle', 1.7, -38.9, esp ? 'esforc' : 'decidida', { lado: this.dir, entrada: 'whip', mirada: esp, titol: nom });
  }
  /** Pla de la cara del porter, abans que es llanci (franja blava): primer pla de cara, ajupit i tens. */
  /** Pla de sorpresa (com a Tsubasa): primer pla de la cara del rival que veu venir el xut (el defensor que no hi arriba o el porter), amb línies de concentració, flaix i tremolor. */
  private plaSorpresa(c: any, p: number): void {
    const d = c.d, q = d.noArriba && !d.noArriba.keeper ? d.noArriba : d.def && d.def.keeper ? d.def : null; if (!q) return;   // només qui hi intervé: el rival que intenta tallar el xut o el porter
    const kp = !!q.keeper, J = this.juice, f = c.fx || (c.fx = {});
    this.bandaCara(q, Math.min(1, p * 2.2), this.colorEquip(q, PAL.caraPorter), kp ? this.posePorter('base', true) : (this.tex('xut_front_carrega') ? 'xut_front_carrega' : 'idle'), kp ? PORTER_CARA[0] : 1.7, kp ? PORTER_CARA[1] : -38.9, kp ? 'panic' : 'sorpresa', { lado: -this.dir, entrada: 'contrast', ull: [0.6, 0.43] });
    this.liniesConc(180, 168, 128 - 20 * ease(Math.min(1, p * 3)), 0.6);
    if (!f.sorpresa) { f.sorpresa = 1; so('sorpresa'); if (J) { J.flaixa(0xffffff, 0.45); J.tremola(5); J.congela(0.06); J.esclat(228, 120, 6, { forma: 'xispa', cols: [0x7fd1ff, 0xffffff], vmin: 30, vmax: 90, g: 220, vida: 0.7, angle: -0.6, obertura: 0.5 }); } }
  }
  private plaPorterCara(c: any, p: number): void {
    const esp = this.especial(c.d), gol = c.d.res === 'goal' || c.d.res === 'anul', canvia = esp && gol && p > 0.45;   // especial: la cara passa de la concentració al terror (si és gol); si l'atura, es manté màxima concentració
    this.bandaCara(c.d.def, p, this.colorEquip(c.d.def, PAL.caraPorter), this.posePorter('base', true), PORTER_CARA[0], PORTER_CARA[1], canvia ? 'panic' : 'decidida', { lado: -this.dir, entrada: 'whip', mirada: esp, ull: [0.6, 0.43] });
    if (!esp) return;
    const f = c.fx || (c.fx = {});
    if (canvia) { if (!f.terror) { f.terror = 1; this.juice?.flaixa(0xffffff, 0.5); this.juice?.tremola(6); } this.liniesConc(180, 160, 120 - 30 * seg(p, 0.45, 0.6), 0.6); }
    else this.liniesConc(180, 160, lerp(150, 70, ease(p)), 0.35);   // concentració: les línies s'estrenyen als ulls
  }
  /**
   * Pla del gol: primer pla de la xarxa i la pilota negra (illustracions manga `xarxa_front`, `xarxa_front2` i `xarxa_lat`); a cada gol en surt una de les tres a l'atzar. La pilota gira
   * (taques i reflexos que rodolen sobre l'esfera) i la imatge vibra amb l'impacte i s'apropa a poc a poc. `p` > 1 (el pla del resultat) manté la imatge i el gir.
   */
  private plaXarxa(c: any, p: number): void {
    const S = this.S, g = S.gFront, o = S.ox, t = this.congelat(c) ? c.fx.tCongela : state.t, d = c.d, v: keyof typeof XARXA_IMG = d.xarxaVar in XARXA_IMG ? d.xarxaVar : 'front';
    const I = XARXA_IMG[v], key = `png_${I.key}`; if (!this.scene.textures.exists(key)) return;
    const fr = this.scene.textures.get(key).getSourceImage() as HTMLImageElement, iw = fr.width, ih = fr.height;
    const flip = d.att.team === 0, bx = flip ? 1 - I.bx : I.bx, fx = flip ? 1 - I.cx : I.cx;   // les il·lustracions són dibuixades amb la pilota anant de dreta a esquerra: quan el xut va d'esquerra a dreta (equip de l'usuari) s'emmiralla, perquè correspongui a la direcció del xut
    const q = Math.min(1, p), impacte = 1 - seg(q, 0, 0.35), fx0 = c.fx || (c.fx = {});
    if (fx0.t0Xarxa == null) fx0.t0Xarxa = this.scene.time.now;
    const kx = this.especial(d) ? Math.floor((this.scene.time.now - fx0.t0Xarxa) / 1000 / 0.07) : 9, sacsa = kx === 0 ? 1 : kx === 1 ? -1 : 0;   // especial: la xarxa es sacseja en 2 fotogrames (estirada cap endavant i recollida cap enrere)
    const sc = Math.max(W / iw, TOP_H / ih) * (1 + 0.1 * ease(q)) * (sacsa > 0 ? 1.15 : sacsa < 0 ? 0.975 : 1);
    const tremol = (impacte * 7 + 0.8) * Math.sin(t * 55) + sacsa * 24 * (flip ? 1 : -1), tx = fx * W + tremol, ty = TOP_H / 2 + tremol * 0.6;   // on volem que quedi el centre de la pilota
    const left = Math.min(0, Math.max(W - iw * sc, tx - bx * iw * sc)), top = Math.min(0, Math.max(TOP_H - ih * sc, ty - I.by * ih * sc));
    S.sprite('xarxa', key, undefined, flip ? left + iw * sc : left, top, { ox: 0, oy: 0, s: sc * PX, flip, z: 50 });   // per sota de gFront (profunditat 100), on es dibuixa el gir de la pilota
    // la pilota gira: taques fosques i reflexos clars que es mouen per l'esfera amb escorç (eix lleugerament inclinat)
    const cx = o + left + bx * iw * sc, cy = top + I.by * ih * sc, R = I.br * iw * sc * 0.93, w = 3 + 4 * (1 - seg(q, 0, 1)), tilt = flip ? -I.tilt : I.tilt, ca = Math.cos(tilt), sa = Math.sin(tilt);
    const punt = (lat: number, th: number): { x: number; y: number; z: number } => {
      const x0 = Math.cos(lat) * Math.sin(th), y0 = Math.sin(lat), z = Math.cos(lat) * Math.cos(th);
      return { x: cx + R * (x0 * ca - y0 * sa), y: cy + R * (x0 * sa + y0 * ca), z };
    };
    for (let i = 0; i < 7; i++) {   // reflexos mats (imperfeccions de la goma)
      const P = punt(((i * 0.9) % 1.6) - 0.8, t * w + i * 1.9); if (P.z <= 0.2) continue;
      g.fillStyle(0xa4abc4, 0.62 * P.z); g.fillEllipse(P.x, P.y, R * 0.34 * P.z, R * 0.26);
    }
    for (let i = 0; i < 2; i++) {   // brillantors que passen per davant
      const P = punt(-0.45 + i * 0.5, t * w * 1.35 + i * 3.1); if (P.z <= 0.15) continue;
      g.fillStyle(0xffffff, 0.85 * P.z); g.fillEllipse(P.x, P.y, R * 0.42 * P.z, R * 0.15);
    }
    // l'impacte (ralentí): flaix de contrast, línies radials i ones des de la pilota; el cop de zoom enrere s'assenta lentament
    flaixContrast(g, o, 1 - q / 0.06, this.scene.time.now / 1000);
    if (q < 0.4) liniesRadials(g, o, cx - o, cy, t, { n: 30, r0: R * 1.5, r1: R * 1.5 + 330, col: 0xffffff, a: 0.85 * (1 - q / 0.4), gruix: 0.05 });
    for (let i = 0; i < 3; i++) { const k = q * 1.4 - i * 0.18; if (k > 0 && k < 1) { g.lineStyle(3 * (1 - k) + 1, 0xffffff, 0.7 * (1 - k)); g.strokeCircle(cx, cy, R * (1.2 + k * 3.2)); } }
    const zk = Math.pow(1 - seg(q, 0, 0.3), 2); this.camCine(1 + 0.18 * zk, 0, lerp(W / 2, cx - o, zk), lerp(TOP_H / 2, cy, zk));
    impacteInvers(this.ctxEsp(), c, cx - o, cy, flip ? -0.35 : Math.PI + 0.35, 'gol');   // gol: fotograma d'impacte invers (blanc i negre) en entrar la pilota a la xarxa
  }
  /** Pla del defensor de camp que intenta tallar un xut especial i no hi arriba: es llança sobre línies de velocitat mentre la pilota passa i acaba a terra. */
  private plaNoArriba(c: any, p: number): void {
    if (this.especial(c.d)) return plaNoArribaEsp(this.ctxEsp(), c, p);   // xut especial: el defensa surt projectat pel ventall de pressió
    const q = c.d.noArriba, e = ease(p), cau = p > 0.55;
    this.fonsVel(this.colorEquip(c.d.att, PAL.caraXutador), -0.2 * this.dir, 1400);
    this.spn('rival', q, cau ? 'cau' : p > 0.25 ? 'entrada' : this.cadencia(4), lerp(30, 200, e), 342, 4.8, 1, { fixa: true, angle: cau ? 0 : -8 * this.dir });
    this.bolaAnime(this.N(lerp(-30, 390, seg(p, 0.1, 0.55))), 238, 2.8, this.dir === 1 ? 0 : 180, 1.1);
    escombratge(this.S.gFront, this.S.ox, p, this.dir, 0xffffff, 0.2); vinyeta(this.S.gFront, this.S.ox, 0.3);
  }
  /**
   * Xut tallat per un jugador de camp. Primera part (p 0..1): es llança sobre línies de velocitat i l'estic troba la pilota (impacte).
   * Segona part (p 1..2, el resultat): si se la queda, arrenca patinant amb la pilota a l'estic; si la desvia, la pilota surt rebotada cap amunt.
   */
  private plaBloca(c: any, p: number): void {
    const d = c.d, q = d.blocador, queda = d.blocat === 'queda', X = 215, Y = 336;
    if (p <= 1) {
      const arriba = seg(p, 0.1, 0.6), toc = p >= 0.6;
      this.fonsVel(this.colorEquip(d.att, PAL.caraXutador), -0.2 * this.dir, toc ? 300 : 1400);
      this.spn('rival', q, p < 0.15 ? this.cadencia(4) : this.anim('intercepta', seg(p, 0.15, 0.6), 'entrada'), lerp(330, X, ease(seg(p, 0, 0.6))), Y, 3.9, -1, { fixa: true });
      const t = this.punta('intercepta', X, Y, 3.9, -1);
      if (!toc) this.bolaAnime(this.N(lerp(-30, t.x, arriba)), lerp(238, t.y, arriba), 3, this.dir === 1 ? 0 : 180, 1.1);
      else { this.bnEstic(t.x, t.y, 3); this.liniesConc(this.N(t.x), t.y - 8, lerp(30, 120, seg(p, 0.6, 1)), 1 - seg(p, 0.6, 1)); this.impacte(c, 'bloca', this.N(t.x), t.y - 8, 1.2); }
      this.franja(String(queda ? T.bloqueigXut.queda : T.bloqueigXut.desvia).toUpperCase(), PAL.bloqueig, p);
      return;
    }
    const u = p - 1, e = ease(u);
    if (queda) { // se l'endú patinant cap a l'altra porteria
      this.pista(-160);
      const pa = this.cadencia(4), x = lerp(X, 150, e), t = this.punta(pa, x, Y, 3.9, -1);
      this.spn('rival', q, pa, x, Y, 3.9, -1); this.bnEstic(t.x, t.y, 2.8);
    } else { // rebotada: la pilota surt cap amunt i enrere, viva
      this.liniesVerticals(120);
      this.spn('rival', q, 'defensa', X, Y, 3.9, -1, { fixa: true });
      this.bolaAnime(this.N(lerp(X - 30, 60, e)), lerp(300, 110, e) + Math.sin(u * Math.PI) * -40, lerp(3, 2.2, e), this.dir === 1 ? 215 : -35, 0.6);
    }
  }
  /** Franja d'acció (nom de la jugada) a dalt de la pantalla: sempre a la mateixa alçada i amb el color del seu significat (PAL). */
  private franja(nom: string, color: number, p: number): void {
    this.S.gFront.fillStyle(color, 0.92); this.S.gFront.fillRect(this.S.ox, 30, W, 42);
    this.S.text('accio', nom, W / 2, 51, 13, COL.blanc, { z: 4000, s: rebot(seg(p, 0, 0.3)) });
  }
  /** Context que els plans de la passada, del duel per la pilota i de l'àrbitre (ui/PlansPassada.ts) necessiten d'aquesta vista. */
  private ctxPas(): CtxPas {
    return {
      S: this.S, juice: this.juice ?? null, scene: this.scene, dir: this.dir,
      sp: (id, p, pose, x, yb, s, flip, o) => this.sp(id, p, pose, x, yb, s, flip, o),
      tex: n => this.tex(n), anim: (n, p, r) => this.anim(n, p, r), cadencia: () => this.cadencia(),
      cara: (jug, expr) => texturaExpressio(this.scene, this.nomExpressio(jug, expr), this.kit(jug)),
      color: (jug, r) => this.colorEquip(jug, r), pista: v => this.pista(v),
    };
  }
  /** Context dels plans del xut especial (ui/CamEspecial.ts). */
  private ctxEsp(): CtxEsp {
    return {
      S: this.S, scene: this.scene, dir: this.dir, N: x => this.N(x), tex: n => this.tex(n), bolaK: BOLA_K,
      spx: (id, p, pose, x, yb, s, flip, o) => this.spx(id, p, pose, x, yb, s, flip, o), spn: (id, p, pose, nx, yb, s, cara, o) => this.spn(id, p, pose, nx, yb, s, cara, o),
      color: (jug, r) => this.colorEquip(jug, r), fonsVel: (col, ang, v, o) => this.fonsVel(col, ang, v, o), glint: () => this.glint(),
      posePorter: (t, cara) => this.posePorter(t, cara), contacte: (pose, s, mira) => this.contacte(pose, s, mira), tipusParada: (d, alt) => this.tipusParada(d, alt),
    };
  }
  /**
   * Pla del cos: el xutador arma el xut sobre un fons abstracte amb el color de l'equip i ratlles de velocitat diagonals (en la direcció del xut). Entra amb un
   * escombratge, s'apropa (el cos creix: contrapicat, amb el gir del cos) i la darrera part s'alenteix (temps dilatat just abans del cop) amb una tremolor.
   * La pilota espera on la colpejarà.
   */
  /**
   * Silenci abans del xut (estil anime dels 80): la postura carregada queda quieta, la imatge s'enfosqueix una mica i no sona res.
   * Després, el cop (`insert_bota`) arriba amb més força. Ex.: guió del xut normal: … cama → silenci (0,5 s) → insert_bota → …
   */
  /**
   * Flashback (pla `record`): el mateix jugador entrenant sol a la pista buida, en sèpia, amb la vinyeta fosca i una fosa a blanc
   * a l'entrada i a la sortida. Només art existent (fons de pista i sprite del jugador).
   */
  private plaRecord(c: any, p: number): void {
    const S = this.S, g = S.gTop, o = S.ox, M = 300, att = c.d.att;   // gTop: per sobre del sprite del jugador
    S.fons('pista', { scroll: p * 30, public_ms: 1e9 });
    this.sp('att', att, p < 0.55 ? 'idle' : (this.tex('xut_front_carrega') ? 'xut_front_carrega' : 'idle'), W / 2 + lerp(-14, 14, p), 300, 0, false, { zoom: 1.25 });
    g.fillStyle(0x6b4423, 0.5); g.fillRect(o - M, -M, W + 2 * M, TOP_H + 2 * M);    // to sèpia
    g.fillStyle(0xf2dcae, 0.22); g.fillRect(o - M, -M, W + 2 * M, TOP_H + 2 * M);   // paper vell
    for (let i = 0; i < 14; i++) { g.lineStyle(5, 0x2a1a0c, 0.035 * (14 - i)); g.strokeRect(o + i * 5, i * 5, W - i * 10, TOP_H - i * 10); }   // vinyeta marcada
    const fr = Math.floor(state.t * 8);
    for (let i = 0; i < 3; i++) { const x = hashN(fr * 17 + i * 5.3) * W; g.fillStyle(0xfff4dc, 0.18); g.fillRect(o + x, 0, 1, TOP_H); }   // ratllades de pel·lícula vella
    const blanc = Math.max(1 - seg(p, 0, 0.18), seg(p, 0.82, 1));                  // fosa a blanc: entra i surt del record
    if (blanc > 0) { g.fillStyle(0xffffff, 0.85 * blanc); g.fillRect(o - M, -M, W + 2 * M, TOP_H + 2 * M); }
  }
  private plaSilenci(c: any, p: number): void {
    this.plaCos(c, 0.77);   // la postura carregada, just abans del tremolor del cop
    const g = this.S.gFront; g.fillStyle(0x05070f, tune.silenci_fosc * ease(Math.min(1, p * 3))); g.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600);
  }
  private plaCos(c: any, p: number): void {
    const d = c.d, att = d.att, esp = this.especial(d), davant = this.perspectivaXut(c) === 'davant' && this.tex('anim_xut_front_00'), e = ease(p), S = this.S, gF = S.gFront, o = S.ox, t = state.t;
    const q = lent(p, 0.7, 1, 0.3), col = this.colorEquip(att, PAL.caraXutador), tr = p > 0.78 ? Math.sin(t * 90) * 1.4 * seg(p, 0.78, 1) : 0, ang = lerp(-6, 0, e) * this.dir;
    this.fonsVel(col, -0.32 * this.dir, esp ? 1500 : 1000, { fx: this.N(170), fy: 230, radials: esp });
    if (davant) {
      const s = lerp(3.3, esp ? 4.9 : 4.3, ease(q)), qp = puntaEstic('anim_xut_front_04', 1);
      this.sp('att', att, this.anim('xut_front', q * 0.45, 'xut_front_carrega'), 180 + tr, 338, s, false, { fixa: true, angle: ang });
      this.bola(180 + qp.x * s, 338 + qp.y * s, s * 0.9);
    } else {
      const s = lerp(4.0, esp ? 5.1 : 4.6, ease(q)), qp = puntaEstic(this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : 'xut_pala_copeja', 1);
      this.spn('att', att, this.anim('xut_lat', q * 0.45, 'xut_pala_carrega'), 150 + tr, 332, s, 1, { fixa: true, angle: ang });
      this.bn(150 + qp.x * s + tr, 332 + qp.y * s, 3.2);
    }
    if (esp) this.liniesConc(180, 200, 110, 0.22 * e);
    liniesDir(gF, o, -0.32 * this.dir, t, { n: esp ? 16 : 9, a: 0.22, vel: 2300, llarg: 280, gruix: 2, seed: 11 });   // ratlles ràpides per davant del cos
    escombratge(gF, o, p, this.dir, col, 0.18); vinyeta(gF, o, 0.35);
  }
  /**
   * Pla de la cama (contrapicat): primer pla dels patins i de la cama que s'estén per armar el xut, vistos des de baix, amb el gir de la càmera (angle holandès),
   * un fons de ratlles diagonals i línies radials que convergeixen al patí. Curt (0,3-0,5 s) i entre el cos i l'impacte: talls ràpids.
   */
  private plaCama(c: any, p: number): void {
    const att = c.d.att, S = this.S, gF = S.gFront, o = S.ox, t = state.t, e = ease(p), col = this.colorEquip(att, PAL.caraXutador);
    this.fonsVel(col, -0.85 * this.dir, 1800, { fx: this.N(235), fy: 255, radials: true });
    this.camCine(lerp(1.0, 1.16, e), lerp(-9, -4, e), this.N(215), 250);
    const pose = this.poseCine('att', this.anim('xut_lat', lerp(0.13, 0.37, p), 'xut_pala_carrega')), clau = spriteJugador(this.scene, att, this.kit(att), pose);
    const ax = this.N(236) + Math.sin(t * 80) * 1.2 * seg(p, 0.5, 1), ay = 262;
    S.sprite('att', clau, undefined, ax, ay, { ox: 0.7, oy: 0.86, s: lerp(9.4, 10.6, e), flip: this.dir < 0, z: 30 });
    liniesRadials(gF, o, ax, ay - 30, t, { n: 24, r0: 110, r1: 420, col: 0xffffff, a: 0.32, gruix: 0.05, seed: 4 });
    const gl = seg(p, 0.25, 0.75); if (gl > 0 && gl < 1) S.sprite('lluentor', this.glint(), undefined, ax, ay + 38, { ox: 0.5, oy: 0.5, s: 4.2 * Math.sin(gl * Math.PI), z: 60, angle: gl * 80 });   // llampec a les rodes
    escombratge(gF, o, p, this.dir, col, 0.3); vinyeta(gF, o, 0.45);
  }
  /**
   * Pla dels ulls del porter: una ranura panoràmica inclinada que només deixa veure els ulls (cara expressiva del porter molt ampliada), amb la ranura que
   * s'obre com un iris, la cara que s'acosta, reflexos als ulls i ratlles de velocitat que la creuen. És la tensió just abans del cop.
   */
  private plaUllPorter(c: any, p: number): void {
    const q = c.d.def; if (!q) return;
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, e = ease(p), col = this.colorEquip(q, PAL.caraPorter), EY = TOP_H / 2;
    const kx = texturaExpressio(this.scene, this.nomExpressio(q, 'decidida'), this.kit(q));
    if (!kx) return this.plaPorterCara(c, p);
    S.fons('color', { color: tint(col, -0.6) }); g.fillStyle(col, 1); g.fillRect(o - 40, -40, W + 80, TOP_H + 80);
    liniesRadials(g, o, 180, EY, t, { n: 28, r0: 60, col: tint(col, 0.45), a: 0.5, gruix: 0.05, seed: 9 });
    const sc = lerp(1.05, 1.3, e), tremol = Math.sin(t * 75) * 1.6, x0 = 180 - 256 * sc + tremol, y0 = EY - 0.41 * 512 * sc;
    S.sprite('cara', kx, undefined, x0, y0, { ox: 0, oy: 0, s: sc, z: 50 });
    const gl = seg(p, 0.3, 0.8);
    if (gl > 0 && gl < 1) for (const ex of [0.36, 0.64]) S.sprite('lluentor' + ex, this.glint(), undefined, x0 + ex * 512 * sc, y0 + 0.4 * 512 * sc, { ox: 0.5, oy: 0.5, s: 4.6 * Math.sin(gl * Math.PI), z: 60, angle: gl * 70 });   // reflexos als ulls
    const h = Math.max(8, 104 * ease(seg(p, 0, 0.16))), incl = 0.05 * -this.dir;
    liniesDir(gF, o, 0.04, t, { n: 14, a: 0.3, vel: 2000, llarg: 220, gruix: 2.4, cy: EY, seed: 2 });
    barresInclinades(gF, o, EY - h / 2, EY + h / 2, incl);
    gF.lineStyle(3, 0xffffff, 0.9); for (const sg of [-1, 1]) gF.lineBetween(o, EY + sg * h / 2 + incl * 180, o + W, EY + sg * h / 2 - incl * 180);
    if (this.flaixEntrada(c, p, 0.08)) this.flaix(0.4 * (1 - p / 0.08));
  }
  /**
   * Pla de la pilota que creua la pantalla: de baix a l'esquerra a dalt a la dreta (cap a l'atac), cada cop més gran, amb una estela afilada del color de
   * l'equip, ratlles de velocitat en la direcció del vol, una càmera que l'escombra i un ralentí quan s'apropa a la càmera. Fons abstracte, mai realista.
   */
  private plaBolaXut(c: any, p: number): void {
    const d = c.d, att = d.att, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, col = this.colorEquip(att, PAL.caraXutador);
    const u = lent(p, 0.62, 0.92, 0.28), e = ease(u);
    const pos = (k: number): { x: number; y: number } => ({ x: this.N(lerp(-50, 345, k)), y: lerp(310, 112, k) - 46 * Math.sin(Math.PI * k) });
    const b = pos(u), b2 = pos(Math.min(1, u + 0.02)), ang = Math.atan2(b2.y - b.y, b2.x - b.x);
    this.fonsVel(col, ang, 1800, { fx: b.x, fy: b.y });
    this.camCine(lerp(1.0, 1.25, e), lerp(-5, -1, e), lerp(W / 2, b.x, 0.5), lerp(TOP_H / 2, b.y, 0.5));
    const s0 = lerp(1.4, 14, e * e), sEf = Math.max(s0, BOLA_VOL_MIN) * BOLA_K, w = 9 * sEf;
    if (this.especial(d)) { // només als xuts especials: pilota ovalada (12 x 6, en el sentit del moviment) amb estela incandescent i línies de velocitat
      estelaFoc(gF, o, pos, u, 0.6, w * 0.9, t); bolaOvalada(this.ctxEsp(), 'bola', b.x, b.y, Math.max(s0, BOLA_VOL_MIN), ang * 180 / Math.PI);
      liniesDir(gF, o, ang, t, { n: 16, a: 0.4, vel: 2400, llarg: 300, gruix: 2.4, seed: 5 });
    } else { // xut normal: com sempre
      estela(g, o, pos, u, 0.6, w * 1.6, tint(col, 0.5), 0.55); estela(g, o, pos, u, 0.42, w * 0.7, 0xffffff, 0.85);
      this.bolaAnime(b.x, b.y + 4.5 * sEf, s0, ang * 180 / Math.PI, 1);
      liniesDir(gF, o, ang, t, { n: 16, a: 0.4, vel: 2400, llarg: 300, gruix: 2.4, seed: 5 });
    }
    escombratge(gF, o, p, this.dir, col, 0.18); vinyeta(gF, o, 0.4 + 0.2 * seg(u, 0.6, 1));
    void d;
  }
  /** Pla del porter: la pilota hi arriba i, quan és a prop del guant, el temps s'alenteix; la càmera s'apropa i unes ratlles de velocitat s'esvaeixen amb el ralentí. */
  private plaPorter(c: any, p: number): void {
    if (this.especial(c.d) && c.d.def && !c.d.portaBuida) return plaPorterEsp(this.ctxEsp(), c, p);   // xut especial: estirada a càmera lenta sobre fons fosc
    const pp = lent(p, 0.6, 0.94, 0.3), e = ease(pp), gF = this.S.gFront, o = this.S.ox, t = state.t;
    this.camCine(lerp(1.0, 1.22, e), lerp(-2.5, 1.5, e), W / 2 + this.dir * lerp(-10, 40, e), 205);
    this.cineXut(c, 3, pp, 'lateral');
    liniesDir(gF, o, 0.12 * this.dir, t, { n: 16, a: 0.3 * (1 - seg(pp, 0.55, 0.9)), vel: 2000, llarg: 260, gruix: 2.2, seed: 21 });
    vinyeta(gF, o, 0.2 + 0.3 * seg(pp, 0.6, 0.95));
  }
  /** Pla del resultat d'un xut que no és gol (parada, rebot, pal, fora): cop de zoom enrere i flaix de contrast a l'impacte. */
  private plaResultatXut(c: any, p: number): void {
    const gF = this.S.gFront, o = this.S.ox, t = state.t, k = 1 - seg(p, 0, 0.3);
    this.camCine(1 + 0.2 * k * k, 2.5 * k * Math.sin(t * 30), W / 2, 190);
    this.cineXut(c, 4, p, 'lateral');
    flaixContrast(gF, o, 1 - p / 0.06, this.scene.time.now / 1000); vinyeta(gF, o, 0.25);
    if (this.especial(c.d) && (c.d.res === 'save' || c.d.res === 'rebound') && p < 0.4) { const k = 1 - p / 0.4; liniesRadials(gF, o, W / 2, 200, t, { n: 30, r0: 50, r1: 430, col: 0xffffff, a: 0.85 * k, gruix: 0.06 }); gF.lineStyle(5, 0xffe14a, k); gF.strokeCircle(o + W / 2, 200, 30 + 110 * p); }   // bloqueig ferm
    if (c.d.res === 'save' || c.d.res === 'rebound') this.invers(c, 'parada', W / 2, 200);   // parada del porter: fotograma d'impacte invers
  }
  /**
   * «Aixeca i pica»: el xutador (de perfil) ensuca la pilota amb l'estic a terra i l'AIXECA amb un gest de cullera (la pilota puja en vertical, gira i
   * queda penjada a l'aire); llavors la PICA en baixar (pose de cop, aixafada i flaix). Cada part és la meitat del pla.
   */
  private plaAixeca(c: any, p: number): void {
    const att = c.d.att;
    if (this.tex('anim_xut_lat_00')) return this.plaAixecaAnim(att, p);
    const s = lerp(3.6, 4.2, ease(p)), X = 150, YB = 326;
    const pujada = seg(p, 0.05, 0.5), baixada = seg(p, 0.5, 0.78), cop = p >= 0.5, q = puntaEstic(cop ? 'xut_pala_copeja' : 'xut_pala_carrega', 1);
    this.liniesVerticals(300);
    this.spn('att', att, cop ? 'xut_pala_copeja' : 'xut_pala_carrega', X, YB, s, 1, { fixa: true });
    const x0 = X + q.x * s, y0 = YB + q.y * s, alt = 120;
    const y = p < 0.5 ? y0 - alt * Math.sin(pujada * Math.PI / 2) : lerp(y0 - alt, y0 - 20, ease(baixada));   // puja frenant-se (arc) i cau sobre l'estic
    const x = x0 + (p < 0.5 ? 4 * pujada : 4 + 10 * baixada);
    this.bolaAnime(Math.round(this.N(x)), y, 3.2, 0, 0, p >= 0.5 && p < 0.58 ? 1 : 0);
    if (p > 0.5 && p < 0.6) this.flaix(0.4 * (1 - (p - 0.5) / 0.1));   // flaix al cop
    if (p < 0.5) this.liniesConc(this.N(x), y + 30, 40 + 30 * pujada, 0.12 * pujada);
  }
  /**
   * «Aixeca i pica» amb l'animació de perfil del xut (`anim_xut_lat_0N`): 1) l'estic entra per baix (fotograma 3 → 4) i AIXECA la pilota de terra, que puja amb un arc;
   * 2) el jugador torna a armar el bateig (fotogrames 0 → 1 → 2, estic per sobre del cap) mentre la pilota és a dalt; 3) la pilota cau i la PICA a l'aire quan és a la pala
   * a l'alçada de la cara (aturada, flaix i el gest acabat amb l'estic amunt). La pilota no torna mai a terra.
   */
  private plaAixecaAnim(att: any, p: number): void {
    const s = 4.5, X = 150, YB = 332, ap = (f: number) => { const q = puntaEstic(`anim_xut_lat_0${f}`, 1); return { x: X + q.x * s, y: YB + q.y * s }; };
    // aixeca (B) → arma el bateig (A) → la PICA a l'aire, a l'alçada de la cara, i acaba el gest amb l'estic amunt (C): mai no la deixa caure fins a terra
    const f = p < 0.1 ? 3 : p < 0.34 ? 4 : p < 0.44 ? 0 : p < 0.54 ? 1 : p < T_COP_AIXECA ? 2 : 5;
    this.liniesVerticals(300);
    this.spn('att', att, `anim_xut_lat_0${f}`, X, YB, s, 1, { fixa: true });
    const P = ap(4), alt = 165, cara = ALT_CARA_AIXECA * s, ANG = 6;   // P: la pala a terra, on la pilota espera; `cara`: alçada (px sobre els patins) on es colpeja
    let x = P.x, y = P.y, aixafa = 0;
    if (p >= 0.1 && p < 0.42) { const u = seg(p, 0.1, 0.42), e = Math.sin(u * Math.PI / 2); x = P.x + 8 * e; y = P.y - alt * e; }       // la pala l'aixeca de terra
    else if (p >= 0.42 && p < 0.56) { x = P.x + 8; y = P.y - alt; }                                                                       // penjada a dalt mentre s'arma el bateig
    else if (p < T_COP_AIXECA) { const e = seg(p, 0.56, T_COP_AIXECA) ** 2; x = lerp(P.x + 8, P.x + 4, e); y = lerp(P.y - alt, YB - cara, e); }   // baixa fins a l'alçada de la cara
    else { const u = seg(p, T_COP_AIXECA + 0.08, 1); x = P.x + 4 + 260 * u * u; y = YB - cara - 30 * u; aixafa = p < T_COP_AIXECA + 0.08 ? 1 : 0; }   // el cop: aixafada i surt disparada
    this.bolaAnime(Math.round(this.N(x)), y, 3.2, ANG * p, 0, aixafa);
    if (p >= T_COP_AIXECA && p < T_COP_AIXECA + 0.1) { this.flaix(0.45 * (1 - (p - T_COP_AIXECA) / 0.1)); this.liniesConc(this.N(x), y, 30, 0.3); }   // flaix i línies al cop
    if (p >= 0.1 && p < 0.42) this.liniesConc(this.N(x), y + 30, 40 + 30 * seg(p, 0.1, 0.42), 0.12);
  }
  /**
   * Pla d'inserció, el moment de l'impacte: un quadre petit inclinat (gir de càmera), amb línies radials del color de l'equip que
   * apunten al contacte, la bota (la pala) colpejant la pilota ampliada, un flaix de contrast i una sacsejada que s'esvaeix (el temps es congela al cop).
   */
  private plaInsert(c: any, p: number): void {
    const S = this.S, gF = S.gFront, g = S.gBack, o = S.ox, d = c.d, att = d.att, FX = 16, FY = 46, FW = 328, FH = 232, CX = FX + FW / 2, CY = FY + FH / 2, t = state.t, col = this.colorEquip(att, PAL.caraXutador);
    const davant = this.perspectivaXut(c) === 'davant' && this.tex('anim_xut_front_04'), nom = davant ? 'anim_xut_front_04' : this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : 'xut_pala_copeja';
    const cara = davant || this.dir === 1 ? 1 : -1, s = lerp(9.5, 11, ease(p)), q = puntaEstic(nom, cara);
    const h = FH, top = FY, sac = 1 - seg(p, 0, 0.35), tx = Math.sin(t * 90) * 5 * sac, ty = Math.cos(t * 83) * 4 * sac;   // sacsejada del cop (el pla comença ja al cop: el temps es congela just aquí)
    this.camCine(lerp(1.0, 1.06, ease(p)), -4);
    S.fons('color', { color: 0x0a0f2c });
    g.fillStyle(tint(col, -0.5), 1); g.fillRect(o + FX, top, FW, h);
    liniesRadials(g, o, CX + tx, CY - 10 + ty, t, { n: 34, r0: 40, r1: 320, col: tint(col, 0.45), a: 0.7, gruix: 0.06, seed: 6 });
    liniesDir(g, o, -0.5 * this.dir, t, { n: 12, a: 0.4, vel: 1600, llarg: 200, gruix: 2.4, cx: CX, cy: CY, seed: 8 });
    if (this.scene.textures.exists('efecte_cop_estic')) { // primer pla manga (fet amb AutoSprite): la pala colpeja la pilota amb un esclat; entra amb un cop de zoom i tremola al contacte
      const W0 = this.scene.textures.get('efecte_cop_estic').getSourceImage() as HTMLImageElement, px = lerp(380, 320, ease(Math.min(1, p * 3))) * (1 + 0.04 * Math.sin(p * 40) * (1 - p)) * (1 + 0.1 * sac), fl = this.dir === -1;
      S.sprite('ins', 'efecte_cop_estic', undefined, CX + (fl ? 8 : -8) + tx, CY - 24 + ty, { ox: 0.5, oy: 0.5, s: px * TEX / W0.width, z: 50, flip: fl, angle: (fl ? 1 : -1) * 3 * (1 - p) });
    } else {
      this.sp('ins', att, nom, CX - q.x * s + tx, CY - q.y * s + ty, s, !davant && this.dir === -1, { fixa: true, z: 50 });
      this.bolaAnime(CX + tx, CY + ty + 4.5 * 6 * BOLA_K, 6, 0, 0, 1 - seg(p, 0, 0.5));
    }
    gF.fillStyle(0x0a0f2c, 1);   // tapa tot el que queda fora del quadre
    gF.fillRect(o - 300, -300, W + 600, 300 + top); gF.fillRect(o - 300, top + h, W + 600, TOP_H + 300 - top - h);
    gF.fillRect(o - 300, top, 300 + FX, h); gF.fillRect(o + FX + FW, top, W + 300 - FX - FW, h);
    gF.lineStyle(3, 0xffffff, 1); gF.strokeRect(o + FX, top, FW, h);
    if (this.especial(d)) impacteInvers(this.ctxEsp(), c, CX, CY - 10, (this.dir === 1 ? -0.35 : Math.PI + 0.35), 'ins');   // especial: 3 fotogrames de blanc i negre purs, entre el cop i la sortida de la pilota
    else flaixContrast(gF, o, 1 - p / 0.07, this.scene.time.now / 1000);   // flaix de contrast d'impacte
  }
  /** Pla del sostre: contrapicat del pavelló (fosc, amb armadura i focus) i la pilota que hi puja en diagonal i creix cap a la càmera (o creua d'una banda a l'altra en una passada). */
  private plaCel(c: any, p: number, modo: 'xut' | 'passada' = 'xut'): void {
    const S = this.S, g = S.gBack, o = S.ox, e = ease(p), t = state.t, cx = W / 2, fy = 40;   // fy: punt de fuga de l'armadura
    g.fillGradientStyle(0x070a22, 0x070a22, 0x24347a, 0x24347a, 1); g.fillRect(o - 20, -20, W + 40, TOP_H + 40);
    for (let i = -6; i <= 6; i++) { g.lineStyle(2, 0x4a5aa8, 0.55); g.lineBetween(o + cx + i * 14, fy, o + cx + i * 95, TOP_H); }   // bigues que fugen cap al fons
    for (let r = 0; r < 5; r++) { const y = fy + Math.pow(r / 4, 1.6) * (TOP_H - fy) + 10, a = (y - fy) / (TOP_H - fy); g.lineStyle(2, 0x4a5aa8, 0.5); g.lineBetween(o + cx - 560 * a, y, o + cx + 560 * a, y); }
    for (let i = 0; i < 7; i++) {   // focus: halo i feix que baixa
      const x = 30 + i * 50 + Math.sin(t * 0.8 + i) * 6, y = 50 + (i % 2) * 70, r = 16 + (i % 3) * 5;
      g.fillStyle(0xfff2c0, 0.12); g.fillTriangle(o + x, y, o + x - 46, TOP_H, o + x + 46, TOP_H); g.fillStyle(0xfff6d8, 0.95); g.fillCircle(o + x, y, r * 0.5); g.fillStyle(0xffe9a0, 0.3); g.fillCircle(o + x, y, r);
    }
    if (modo === 'passada') { // la passada va arran de sostre d'una banda a l'altra, sense créixer gaire
      this.bolaRodant(this.N(lerp(20, 330, e)), 258, lerp(1.6, 2.6, e), this.dir === 1 ? 0 : 180); return;   // la passada va per terra
    }
    const nx = lerp(40, 300, e), y = lerp(290, 110, e) - 36 * Math.sin(Math.PI * e);
    this.bolaAnime(this.N(nx), y, lerp(1.1, 6.5, e * e), this.dir === 1 ? -35 : -145, 0.9);
  }

  // ---------------------------------------------------------------- regat i resposta del defensor: càmera d'anime (ui/CamRegat.ts)
  // Aquests plans NO fan servir la càmera de Phaser (a l'aspecte Tsubasa és fixa): el zoom, el contrapicat i els girs es fan amb l'escala dels sprites
  // (`fixa`), els fons de color, les línies dirigides i els panells en diagonal. Tots els sprites van per sota de `gFront` (z < 100): els flaixos, les línies
  // de velocitat i els talls de transició es dibuixen a sobre de tot. Ritme: curt-curt-llarg; l'impacte s'atura un instant (dilata()).
  /** Sprite de jugador amb escala lliure, angle, to (silueta) i transparència; torna el sprite. */
  private spx(id: string, p: any, pose: string, x: number, yb: number, s: number, flip: boolean, o: any = {}): any {
    pose = this.poseCine(id, pose);
    if (p.keeper && !/^(porter|k_|kf)/.test(pose) && this.tex('porter_ajupit')) pose = 'porter_ajupit';
    const clau = spriteJugador(this.scene, p, this.kit(p), pose), cd = ((this.scene.textures.get(clau) as any).customData || {}) as { ox?: number; oy?: number };
    const centrat = pose === 'cau' || pose === 'esquena' || pose.startsWith('esq_xut') || pose.startsWith('kf');
    const sp = this.S.sprite(id, clau, undefined, x, yb, { ox: cd.ox ?? (centrat ? 0.5 : 0.42), oy: o.oy ?? cd.oy ?? (pose === 'cau' ? 1 : 0.93), s, flip, z: o.z ?? 50, alpha: o.alpha, angle: o.angle ?? 0 });
    if (o.tint != null) sp.setTint(o.tint); else sp.clearTint();
    return sp;
  }
  /** Igual que `spx` però en X normalitzada (l'atac cap a +x); `cara` +1 mira cap a l'atac. L'angle també es mirallitza. */
  private sprN(id: string, p: any, pose: string, nx: number, yb: number, s: number, cara = 1, o: any = {}): any {
    return this.spx(id, p, pose, this.N(nx), yb, s, cara * this.dir < 0, o.angle != null ? { ...o, angle: o.angle * this.dir } : o);
  }
  /** Ombra el·líptica als peus d'un sprite (a `gBack`, sota els sprites). */
  private ombraPeus(nx: number, yb: number, w: number, a = 0.3): void { this.S.gBack.fillStyle(0x000000, a); this.S.gBack.fillEllipse(this.S.ox + this.N(nx), yb + 2, w, w * 0.18); }
  /** Durada (s) del pla que es dibuixa ara. */
  private durPla(c: any): number { return c?.d?.plans?.[c.beat]?.dur ?? 0.8; }   // sense cinemàtica (saltada) o sense plans: la durada per defecte
  /** Cortina de transició diagonal als primers 0,13 s del pla; el sentit alterna a cada pla perquè els talls no es repeteixin. */
  private entraTall(c: any, p: number): void { tallPla(this.S, p * this.durPla(c), c.beat % 2 ? -1 : 1); }   // tall sec per defecte (tune.tall_cortina = 1: cortina)
  /** Fotogrames d'entrada d'un pla on es permet un flaix: tall sec = 1-2 fotogrames; amb cortina, el tram antic `pAntic` (fracció del pla). */
  private flaixEntrada(c: any, p: number, pAntic: number): boolean { return tune.tall_cortina >= 0.5 ? p < pAntic : p * this.durPla(c) < Math.max(1, Math.round(tune.tall_buit_fot)) / 60; }
  /** Cara expressiva (AutoSprite) centrada a (`cx`, `cy`) amb escala `sc`; si no hi és, el cos del jugador en gran. */
  private caraImg(id: string, jug: any, expr: string, cx: number, cy: number, sc: number, z = 50): void {
    const kx = texturaExpressio(this.scene, this.nomExpressio(jug, expr), this.kit(jug));
    if (kx) this.S.sprite(id, kx, undefined, cx, cy, { ox: 0.5, oy: 0.5, s: sc, z });
    else { const s = sc * 22; this.spx(id, jug, 'idle', cx - 1.7 * s, cy + 38.9 * s, s, false, { z }); }
  }
  /** Raig de llum que creua l'enquadrament per «picar» l'ull (línia blanca amb halo) a la posició `k` 0..1 del pla. */
  private llampec(k: number, a: number): void {
    const g = this.S.gFront, o = this.S.ox, x = lerp(-60, W + 60, k);
    g.lineStyle(14, 0xffffff, 0.2 * a); g.lineBetween(o + x + 50, -10, o + x - 50, TOP_H + 10); g.lineStyle(4, 0xffffff, a); g.lineBetween(o + x + 50, -10, o + x - 50, TOP_H + 10);
  }

  /**
   * Pla del defensor que respon a un regat o una passada, amb el nom de l'acció en una franja (entrada = vermella, bloqueig = blava, marcatge = verda).
   * Entrada: llisca des de fora a tota velocitat deixant imatges residuals i xoca amb flaix i esclat. Bloqueig: contrapicat, el defensor enorme amb
   * els braços oberts i les línies que es tanquen. Marcatge: la silueta fosca del defensor s'estreny al voltant de l'atacant (pressió d'ombra).
   */
  private plaDefensor(c: any, p: number): void {
    const d = c.d, base = ACT[d.defAct].base || d.defAct, nom = String(ACT[d.defAct].name).toUpperCase();
    if (base === 'd_entrada') this.defEntrada(c, p); else if (base === 'd_bloqueig') this.defBloqueig(c, p); else this.defMarcatge(c, p);
    this.entraTall(c, p);
    this.franja(nom, base === 'd_entrada' ? PAL.entrada : base === 'd_bloqueig' ? PAL.bloqueig : PAL.marcatge, p);
  }
  /** L'atacant de la jugada (regat o passada) al costat esquerre normalitzat, amb la pilota si és un regat. */
  private atacantEnVista(c: any, nx: number, yb: number, s: number, angle = 0, z = 60): void {
    const d = c.d, pa = d.att && c.kind === 'pass' ? 'passada' : this.cadencia(4);
    this.sprN('att', d.att, pa, nx, yb, s, 1, { z, angle }); this.ombraPeus(nx, yb, s * 22);
    if (c.kind !== 'pass') { const t = this.punta(pa, nx, yb, s); this.bnEstic(t.x, t.y, 2.4 * (s / 3.6)); }
  }
  private defEntrada(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, dir = this.dir, ix = 214, iy = 262, vel = 1 - seg(p, 0.46, 0.56);
    S.fons('color', { color: 0x230507 });
    radials(g, o, this.N(ix), iy, 36, mescla(170, 40, seg(p, 0, 0.5)), t, 0xff5a4a, 0.4, p < 0.5 ? 1 : 0, 520);   // abans del xoc, s'estrenyen; després, esclaten
    liniesDirR(g, o, angDir(dir, Math.PI + 0.2), 30, t, 0xffb0a0, 0.55 * vel + 0.15, 1500, 240, 2);
    const xd = lerp(450, 238, ease(seg(p, 0, 0.5))), jit = p > 0.5 && p < 0.72 ? Math.sin(t * 95) * 2.5 : 0;
    const pose = p < 0.18 ? this.cadencia(3) : this.anim('intercepta', seg(p, 0.18, 0.56), 'entrada');
    for (let i = 3; i >= 1; i--) if (vel > 0.05) this.sprN('dg' + i, d.def, pose, xd + i * 40 * vel, 322, 4.8, -1, { z: 40 - i, tint: 0xff4a3a, alpha: (0.42 - i * 0.1) * vel });
    this.ombraPeus(xd, 322, 110);
    this.sprN('def', d.def, pose, xd + jit, 322, 4.8, -1, { z: 55 });
    this.atacantEnVista(c, 112 - 12 * seg(p, 0.5, 0.72), 326, 3.9, -9 * seg(p, 0.5, 0.7));
    if (p >= 0.5) { // el xoc: congelació, flaix blanc i esclat de ratlles al punt de contacte
      this.impacte(c, 'defE', ix, iy, 1, [0xffffff, 0xff5a4a, 0xffe14a]);
      const k = seg(p, 0.5, 0.8); radials(gF, o, this.N(ix), iy, 30, mescla(14, 70, k), t, 0xffffff, 0.9 * (1 - k), 0, 330);
      gF.fillStyle(0xffffff, 0.8 * (1 - seg(p, 0.5, 0.6))); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600);
      if (!d.win && !d.foul) this.invers(c, 'defE', ix, iy);   // entrada guanyada pel defensor: fotograma d'impacte invers
    }
    vinyetaR(S, 0.55, 0x200000);
  }
  private defBloqueig(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, dir = this.dir, e = ease(p), cx = 205;
    S.fons('color', { color: 0x050b26 });
    g.fillStyle(0x0b1a5c, 1); g.fillRect(o, 282, W, TOP_H - 282); g.fillStyle(0x7fb0ff, 0.5); g.fillRect(o, 282, W, 2);   // el parquet, ben baix: càmera a ras de terra
    radials(g, o, this.N(cx), 150, 36, mescla(170, 70, e), t, 0x9fc4ff, 0.5, 1, 520);   // les línies es tanquen sobre el defensor
    const s = lerp(7.0, 8.3, e), yb = lerp(446, 468, e);   // contrapicat: el cos surt per baix del quadre i el cap és a dalt
    this.sprN('def', d.def, 'defensa', cx + Math.sin(t * 40) * (p > 0.5 ? 2 : 0), yb, s, -1, { z: 50, angle: 5 });
    this.atacantEnVista(c, 74, 338, 2.5, -4, 70);   // l'atacant, petit i a baix a l'esquerra, mirant cap amunt
    if (p >= 0.5) { this.impacte(c, 'defB', cx - 30, 200, 0.9, [0xffffff, 0x7fb0ff, 0xffe14a]); gF.fillStyle(0xcfe0ff, 0.6 * (1 - seg(p, 0.5, 0.62))); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }
    vinyetaR(S, 0.75, 0x00030f);
  }
  private defMarcatge(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, o = S.ox, t = state.t, dir = this.dir, e = ease(p);
    S.fons('color', { color: 0x041409 });
    g.fillStyle(0x07240f, 1); g.fillRect(o, 270, W, TOP_H - 270);
    liniesDirR(g, o, angDir(dir, Math.PI + 0.5), 14, t, 0x6fe58a, 0.22, 160, 200, 5);   // línies lentes i diagonals: pressió, no velocitat
    const xs = lerp(345, 222, e) + Math.sin(t * 6) * 10, s = lerp(6.2, 7.6, e);   // la silueta s'apropa i es balanceja (passos laterals)
    const fosc = mesclaColor(0x0b2a14, 0x3a6a46, seg(p, 0.7, 1) * 0.6);
    this.sprN('def', d.def, 'defensa', xs, 335, s, -1, { z: 40, tint: fosc, alpha: 0.98 });
    g.fillStyle(0x000000, 0.25 + 0.3 * e); g.fillEllipse(o + this.N(xs), 336, 300, 40);
    this.atacantEnVista(c, 100 + Math.sin(t * 5) * 5, 330, 4.2, -3, 70);
    S.gFront.lineStyle(2, 0x6fe58a, 0.55 * e); S.gFront.strokeRect(o + 4, 4, W - 8, TOP_H - 8);   // el marc es tanca sobre l'atacant
    vinyetaR(S, 0.45 + 0.5 * e, 0x000a03);
  }

  /** Dispatcher dels plans del regat (excepte `estrelles`). */
  private regatPla(c: any, pl: Pla, p: number): void {
    const d = c.d;
    if (d.def?.keeper && !d.foul) { this.regatPorter(c, pl, p); this.entraTall(c, p); return; }   // regatejar el porter: davant la seva porteria, no al mig de la pista
    if (pl.pla === 'troba') this.regatTroba(c, p);
    else if (pl.pla === 'avanca') this.regatAvanca(c, p);
    else if (pl.pla === 'jugada') this.regatJugada(c, p);
    else if (!d.foul && d.res !== 'embolicada' && d.def) this.regatResultat(c, p);
    else this.cineRegat(c, 3, p);   // falta o embolicada: l'escena de sempre
    this.entraTall(c, p);
  }
  /**
   * Regat al porter, com el xut des de darrere: l'atacant d'esquena en primer pla i la porteria al fons, amb el porter a la boca.
   * avança/troba: la porteria s'apropa i el porter surt a tapar i es fa gran; jugada: l'atacant fa la finta cap a un costat i el porter
   * s'hi llança amb l'estic; resultat: si guanya, el porter queda estirat a terra i l'atacant encara la porteria buida; si perd, el
   * porter es queda la pilota al guant. La pilota és sempre més lluny que l'atacant d'esquena (z 780 < 800).
   */
  private regatPorter(c: any, pl: Pla, p: number): void {
    const d = c.d, att = d.att, kp = d.def, S = this.S, t = state.t, e = ease(p), win = !!d.win;
    const fase = pl.pla === 'avanca' ? 0 : pl.pla === 'troba' ? 1 : pl.pla === 'jugada' ? 2 : 3;
    const av = fase === 0 ? 0.5 * e : fase === 1 ? 0.5 + 0.5 * e : 1;   // la porteria s'apropa mentre l'atacant hi va
    if (TSUBASA) S.fons('pista', { scroll: 0, flux: fase < 2 ? -90 : fase === 3 && win ? -60 * (1 - e) : 0 }); else this.decoratFrontVector(Math.min(fase, 2));
    const CX = 180, gw = lerp(70, 150, av), gh = lerp(40, 84, av), gb = lerp(190, 214, av);
    this.porteriaFront(CX, gw, gh, gb);
    const side = att.id % 2 ? 1 : -1;   // costat de la finta (fix per a cada atacant)
    // ---- porter: surt de la boca i es fa gran; a la jugada es llança cap a la pilota (si perd l'atacant) o cap a l'altre costat (si guanya)
    const surt = fase === 0 ? 0 : fase === 1 ? 0.45 * e : 0.45 + 0.55 * (fase === 2 ? ease(seg(p, 0, 0.5)) : 1);
    const cap = win ? -side : side, llanca = fase === 2 ? ease(seg(p, 0.35, 1)) : fase === 3 ? 1 : 0;
    const poseK = fase <= 1 ? this.posePorter(surt > 0.2 ? 'cos' : 'base', true) : fase === 2 ? this.posePorter(llanca > 0.1 ? 'estic' : 'cos', true) : this.posePorter(win ? 'cama' : 'braç', true);
    const kBase = poseK === this.posePorter('base', true) ? 1.45 : 1.0;   // ajupit omple la boca; dret o llançant-se, a la mida d'un jugador (com al xut)
    const ks = ((kBase * gh * PX) / 450) * lerp(1, 1.25, surt), ky = lerp(gb - 2, 262, surt), kx = CX + cap * 34 * llanca + (fase <= 1 ? Math.sin(t * 3) * 3 : 0);
    const estirat = fase === 3 && win ? 62 * cap * ease(seg(p, 0, 0.3)) : fase === 2 ? 10 * cap * llanca : 0;   // si el driblen, acaba estirat a terra
    this.sp('por', kp, poseK, kx, ky + (estirat ? Math.abs(estirat) * 0.12 : 0), ks, cap < 0, { fixa: true, z: 400, angle: estirat });
    // ---- atacant d'esquena: avança, fa la finta cap a `side` i, si guanya, se'n va cap a la porteria buida (es fa petit)
    const finta = fase === 2 ? ease(seg(p, 0.2, 0.8)) : fase === 3 ? 1 : 0, fuig = fase === 3 && win ? ease(seg(p, 0.15, 1)) : 0;
    const ax = lerp(150 + side * 78 * finta, CX + side * 30, fuig), ay = lerp(340, 262, fuig) + (fase < 2 ? Math.sin(t * 9) * 2 : 0), as = lerp(2.8, 1.7, fuig);
    const fl = side < 0;
    this.sp('att', att, 'esquena', ax, ay, as, fl, { z: 800, fixa: true });   // sempre d'esquena: mirem la porteria per sobre de la seva espatlla
    // ---- pilota: a l'estic de l'atacant o, si el porter guanya, al seu guant
    if (fase === 3 && !win) { const q = this.contacte(poseK, ks, cap); this.bola(kx + q.x, ky + q.y + 4, 2.6, 790); }
    else { const tp = puntaEstic('esquena', fl ? -1 : 1); this.bola(ax + tp.x * as, ay + tp.y * as, 2.8 * (as / 2.8), 780); }   // a la fulla de l'estic de la pose d'esquena, arran de terra
    // ---- càmera recta que s'acosta, com al xut des de darrere
    const zoom = fase === 0 ? lerp(1.0, 1.1, e) : fase === 1 ? lerp(1.1, 1.25, e) : 1.25 + 0.1 * (fase === 3 ? e : 0);
    S.camera({ roll: 0, zoom, dx: (fase >= 2 ? 180 + side * 10 * finta : lerp(165, 175, av)) - W / 2, dy: (fase >= 2 ? 262 : lerp(250, 280, av)) - TOP_H / 2 });
  }
  /** Primer pla de peus i pilota: el portador avança amb el cap fora del quadre, línies al sentit del moviment i una ombra al fons que s'hi acosta. */
  private regatAvanca(c: any, p: number): void {
    const d = c.d, S = this.S, t = state.t, dir = this.dir, e = ease(p);
    this.pista(170);
    liniesDirR(S.gFront, S.ox, angDir(dir, Math.PI + 0.1), 22, t, 0xffffff, 0.45, 1400, 260, 1);
    const pa = this.cadencia(4), s = lerp(8.2, 9.4, e), x = 150 + Math.sin(t * 7) * 3, yb = 350, tp = this.punta(pa, x, yb, s);
    this.sprN('att', d.att, pa, x, yb, s, 1, { z: 50, angle: -3 });
    this.bnEstic(tp.x, Math.min(tp.y, 322), 2.4 * (s / 3.6));
    if (d.def) this.sprN('def', d.def, 'defensa', lerp(380, 318, seg(p, 0.35, 1)), 256, 1.9, -1, { z: 20, tint: 0x15151d, alpha: 0.9 * seg(p, 0.3, 0.6) });
    vinyetaR(S, 0.55);
  }
  /**
   * Encontre cara a cara: la pantalla es parteix per una diagonal, a l'esquerra el panell de l'atacant (color de la seva samarreta) i a la dreta el del defensor;
   * entren des de fora, xoquen amb un llampec a la vora i queden enfrontats amb el nom a sota. Les línies de velocitat segueixen la diagonal.
   */
  private regatTroba(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, dir = this.dir, e = ease(seg(p, 0, 0.5)), cb = ACT[d.defAct]?.base || d.defAct;
    S.fons('color', { color: 0x000000 });
    const dx = 240 * (1 - e), xl = panellsDiagonals(S, dir, 186, 0.36, -dx, dx, mesclaColor(this.colorEquip(d.att, PAL.atac), 0x000000, 0.2), mesclaColor(this.colorEquip(d.def, PAL.entrada), 0x000000, 0.2));
    liniesDirR(g, o, angDir(dir, 1.915), 22, t, 0xffffff, 0.35, 1300, 200, 3); liniesDirR(g, o, angDir(dir, 1.915 + Math.PI), 18, t, 0xffd9a0, 0.3, 1100, 170, 8);
    const sc = 0.41 * (1 + 0.12 * p), ap = 12 * e;
    this.caraImg('cara_a', d.att, 'decidida', this.N(96 - dx + ap), 160, sc, 50);
    this.caraImg('cara_d', d.def, cb === 'd_entrada' ? 'esforc' : 'decidida', this.N(266 + dx - ap), 160, sc, 55);
    for (const [nx, jug, id] of [[96 - dx, d.att, 'nomA'], [264 + dx, d.def, 'nomD']] as [number, any, string][]) {   // nom a sota de cada cara, sobre una franja fosca
      gF.fillStyle(0x000000, 0.6); gF.fillRect(o + this.N(nx) - 88, 308, 176, 28);
      S.text(id, String(jug.name).toUpperCase(), this.N(nx), 322, 14, COL.blanc, { z: 4000, s: rebot(seg(p, 0.15, 0.4)) });
    }
    vora(S, xl, seg(p, 0.3, 0.5), seg(p, 0.45, 0.85));
    vinyetaR(S, 0.6);
    const out = seg(p, 0.86, 1); if (out > 0) { gF.fillStyle(0xffffff, 0.7 * out); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }   // tall en blanc cap a la jugada
  }
  /**
   * El moment de la veritat: l'atacant esquiva (o és aturat) en càmera lenta amb imatges residuals; el temps es dilata (ràpid, congelació en negatiu
   * blanc amb silueta negra i esclat, i després ralentí). Si el regat guanya, les imatges residuals són blaves i l'atacant passa de llarg amb un salt.
   */
  private regatJugada(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, dir = this.dir, win = !!d.win && !d.foul, q = dilata(p), frz = p > 0.3 && p < 0.4;
    const zf = 1 + 0.2 * seg(p, 0.4, 1), PX = 200, PY = 262, zx = (x: number): number => PX + (x - PX) * zf, zy = (y: number): number => PY + (y - PY) * zf;
    const pos = (qq: number): { x: number; y: number } => ({ x: lerp(105, 292, win ? qq : qq * 0.55), y: 326 - (win ? 30 * Math.sin(Math.PI * seg(qq, 0.3, 0.78)) : 0) });
    const sil = frz ? 0x000000 : undefined, kD = d.def?.keeper ? 0.6 : 1, kA = d.def?.keeper ? 1.1 : 1;   // porter: el seu PNG és molt més gran que el del jugador; es compensa perquè es vegin de la mateixa mida
    if (frz) { g.fillStyle(0xffffff, 1); g.fillRect(o - 300, -300, W + 2 * 300, TOP_H + 2 * 300); radials(g, o, this.N(210), 262, 44, 20, t, 0x000000, 0.9, 0, 520); }
    else { this.pista(frz ? 0 : p < 0.3 ? 70 : 22); if (p < 0.3) liniesDirR(gF, o, angDir(dir, 0.04), 20, t, 0xffffff, 0.5, 1600, 230, 4); else radials(gF, o, this.N(210), 262, 30, 110, t, 0xffffff, 0.22, 0, 480); }
    const A = pos(q), pose = q > 0.22 ? 'regat' : 'driblat', fant = win ? 0x7fd1ff : 0xff7a5a;
    if (!frz) for (let i = 4; i >= 1; i--) { const qi = dilata(Math.max(0, p - i * 0.05)), Gp = pos(qi), mov = Math.min(1, (q - qi) * 9); if (mov > 0.05) this.sprN('ag' + i, d.att, pose, zx(Gp.x), zy(Gp.y), 3.9 * zf, 1, { z: 40 - i, tint: fant, alpha: (0.55 - i * 0.1) * mov }); }
    const xd = win ? lerp(240, 150, ease(seg(q, 0.15, 1))) : lerp(240, 205, ease(seg(q, 0.15, 0.7)));
    this.ombraPeus(zx(xd), zy(322), 120 * zf * kD); this.ombraPeus(zx(A.x), zy(326), 90 * zf);
    this.sprN('def', d.def, this.anim('intercepta', seg(q, 0.05, 0.7), 'entrada'), zx(xd), zy(322), 3.9 * zf * kD, -1, { z: 50, tint: sil });
    this.sprN('att', d.att, pose, zx(A.x), zy(A.y), 3.9 * zf * kA, 1, { z: 55, tint: sil, angle: win ? -6 * Math.sin(Math.PI * seg(q, 0.3, 0.8)) : 0 });
    if (!frz) { const tp = this.punta(pose, A.x, A.y, 3.9), bs = 2.4 * (3.9 * zf / 3.6); this.bnEstic(zx(tp.x), zy(tp.y), bs); }
    if (p >= 0.3) this.impacte(c, 'jug', 210, 262, win ? 0.9 : 1.1, win ? [0xffffff, 0x7fd1ff, 0xffe14a] : [0xffffff, 0xff7a5a, 0xffe14a]);
    vinyetaR(S, frz ? 0 : 0.5);
  }
  /**
   * Resultat del regat (guanyat o perdut): una panoràmica ràpida (whip pan, línies i fons que passen a tota velocitat) que s'assenta sobre qui se n'ha endut la pilota,
   * amb l'altre a terra i la seva cara de sorpresa en un requadre en diagonal.
   */
  private regatResultat(c: any, p: number): void {
    const d = c.d, S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, dir = this.dir, win = !!d.win, e = ease(p), pan = 1 - seg(p, 0.05, 0.5);
    const sg = win ? 1 : -1;   // sentit de la fugida a coordenades normalitzades
    this.S.fons('pista', { scroll: dir * sg * t * (40 + 190 * pan) });
    S.ratlles(40 + 190 * pan, dir * sg, t);
    liniesDirR(gF, o, angDir(dir, sg > 0 ? 0.05 : Math.PI + 0.05), 28, t, 0xffffff, 0.55 * pan + 0.1, 1800, 300, 6);
    const who = win ? d.att : d.def, lost = win ? d.def : d.att, w = seg(p, 0, 0.55);
    const hx = win ? lerp(110, 238, ease(w)) : lerp(290, 150, ease(w)), pa = this.cadencia(4), kw = who?.keeper ? 0.6 : 1, kl = lost?.keeper ? 0.6 : 1, s = lerp(4.6, 3.7, e) * kw, yb = lerp(338, 324, e);
    if (pan > 0.2) for (let i = 1; i <= 3; i++) this.sprN('rg' + i, who, pa, hx - sg * i * 36 * pan, yb, s, sg, { z: 40 - i, alpha: 0.3 * pan, tint: win ? 0x7fd1ff : 0xff7a5a });
    this.ombraPeus(hx, yb, s * 24);
    this.sprN('att', who, pa, hx, yb, s, sg, { z: 55, angle: -4 * sg });
    const tp = this.punta(pa, hx, yb, s, sg); this.bnEstic(tp.x, tp.y, 2.4 * (s / 3.6));
    const lx = win ? lerp(235, 62, ease(seg(p, 0, 0.8))) : lerp(150, 262, ease(seg(p, 0, 0.8))), ls = lerp(4.2, 3.7, e) * kl;   // el que perd queda enrere, a terra, però de la mida de qui se l'endú (no minúscul)
    this.ombraPeus(lx, 326, ls * 24);
    this.sprN('def', lost, 'cau', lx, 326, ls, win ? -1 : 1, { z: 45 });
    const kk = ease(seg(p, 0.3, 0.55)), FXc = win ? 78 : 282;   // requadre en diagonal amb la cara de qui ho ha perdut
    if (kk > 0) {
      const fx = this.N(FXc), cc = this.colorEquip(lost, 0x555555), sk = 26 * dir, sl = (fx < W / 2 ? -1 : 1) * (1 - kk) * 220;   // entra des de la vora del seu costat
      paralelogram(g, o, fx - 62 + sl - (dir < 0 ? 26 : 0), 14, 124, 124, sk, cc, 1, 4);
      this.caraImg('cara_p', lost, win ? 'panic' : 'sorpresa', fx + sl, 76, 0.22, 60);
    }
    if (p < 0.18) { gF.fillStyle(0xffffff, 0.4 * (1 - p / 0.18)); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }
    if (win) { espurna(gF, o, this.N(hx + 40), yb - 178, 18 * seg(p, 0.45, 0.6) * (1 - seg(p, 0.8, 1)), 0xffffff, 1); }
    vinyetaR(S, 0.45);
  }

  /**
   * Regat especial (estrelles): càrrega fosca amb línies que s'estrenyen i una silueta amb aura; esclat blanc; i el cos gran sobre un fons de raigs giratoris
   * i estrelles, amb imatges residuals de colors, anells d'ones expansives i la cara d'esforç en una franja en diagonal.
   */
  private plaEstrelles(c: any, p: number): void {
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, att = c.d.att, e = ease(p), t = state.t, dir = this.dir, tintes = [0xff7a9a, 0x7fd1ff, 0xffe14a, 0xffffff], B = 0.22;
    const car = p < B, cA = this.colorEquip(att, 0x7a3a00);
    S.fons('color', { color: car ? 0x03020c : 0x08031c });
    if (car) { // càrrega: tot s'estreny cap a l'atacant, que és una silueta amb aura groga
      const a = p / B; radials(g, o, this.N(180), 196, 44, mescla(240, 60, a), t, 0xffffff, 0.3 + 0.55 * a, 1, 520);
      g.fillStyle(0xffe14a, 0.12 + 0.25 * a); g.fillCircle(o + this.N(180), 200, mescla(60, 140, a));
      this.sprN('rim', att, 'driblat', 180, 332, 4.6 + 0.4 * a, 1, { z: 30, tint: 0xffe14a, alpha: 0.9 });
      this.sprN('att', att, 'driblat', 180, 332, 4.4 + 0.3 * a, 1, { z: 50, tint: 0x000000 });
    } else {
      const k = seg(p, B, 1), ang = t * 0.5;
      raigs(g, o, this.N(180), 190, 16, ang, [mesclaColor(cA, 0x000000, 0.55), 0x2a0a52, 0x0a2a6a, 0x4a0a3a], 0.55);
      for (let i = 0; i < 52; i++) {   // estrelles de quatre puntes que creixen i s'apaguen a ritmes diferents
        const x = hashN(i * 3.1) * W, y = hashN(i * 7.3) * TOP_H, kk = Math.max(0, Math.sin(t * (3 + hashN(i * 1.9) * 5) + i)), r = (3 + hashN(i * 5.5) * 11) * kk;
        g.lineStyle(2, tintes[i % 4], 0.5 + 0.5 * kk); g.lineBetween(o + x - r, y, o + x + r, y); g.lineBetween(o + x, y - r, o + x, y + r);
      }
      for (let j = 0; j < 3; j++) { const r = (k * 360 + j * 110) % 330; g.lineStyle(3, 0xffffff, 0.45 * (1 - r / 330)); g.strokeCircle(o + this.N(180), 200, r); }   // ones expansives
      const s = lerp(4.8, 5.6, e);
      for (let i = 4; i >= 1; i--) this.sprN('ag' + i, att, 'regat', 180 - i * 34, 330 + i * 9, s, 1, { z: 40 - i, tint: tintes[i - 1], alpha: 0.5 - i * 0.08, angle: -6 });   // imatges residuals de colors al llarg de la diagonal
      this.ombraPeus(180, 332, s * 26);
      this.sprN('att', att, 'regat', 180, 330, s, 1, { z: 50, angle: -6 });
      const q = puntaEstic('regat', 1); this.bnEstic(180 + q.x * s, 330 + q.y * s, 3.2);
      const sl = ease(seg(p, 0.28, 0.46));   // franja diagonal de dalt amb la cara d'esforç, que entra des de l'esquerra
      if (sl > 0) { paralelogram(g, o, -30 - (1 - sl) * 400, 12, 250, 112, 34, mesclaColor(cA, 0x000000, 0.25), 1, 4); this.caraImg('cara_e', att, 'esforc', 98 - (1 - sl) * 400, 68, 0.26, 60); }
      for (let i = 0; i < 5; i++) espurna(gF, o, hashN(i * 4.1 + Math.floor(t * 8)) * W, hashN(i * 9.7 + Math.floor(t * 8)) * TOP_H, 10 + 10 * hashN(i), tintes[i % 4], 0.9);
      this.impacte(c, 'estr', 180, 200, 1.3, [0xffffff, 0xff7a9a, 0x7fd1ff, 0xffe14a]);
      const f = 1 - seg(p, B, B + 0.1); if (f > 0) { gF.fillStyle(0xffffff, 0.95 * f); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }   // l'esclat blanc
      const ra = seg(p, B, B + 0.25); if (ra > 0 && ra < 1) { gF.lineStyle(8 * (1 - ra) + 2, 0xffffff, 1 - ra); gF.strokeCircle(o + this.N(180), 200, ra * 420); }
    }
    vinyetaR(S, car ? 0.7 : 0.4, 0x05010f);
    this.entraTall(c, p);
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
    const poseK = this.posePorter(tipus, false), poseB = this.posePorter('base', false);
    // gol: la pilota entra per un racó que el porter no tapa. Si l'acció apunta al mig (o massa a prop del porter), es desplaça al costat: mai pot passar pel seu cos ni pel casc i acabar dins (llavors semblaria una parada)
    let golX = POR.cx + tgPla[0]; if (Math.abs(golX - kx) < 40) golX = kx - 48;
    const xk = salva ? kx - 6 : golX < kx ? kx + 14 : kx - 14, ct = this.contacte(poseK, ks, -1);   // el porter es llança cap a l'altre costat
    let tgx: number, tgy: number;
    if (fora) { tgx = alt ? POR.cx + 10 : POR.x1 + 30; tgy = alt ? POR.top - 28 : POR.top - 8; }       // per sobre del travesser o just per fora del racó llunyà
    else if (salva) { tgx = xk + ct.x; tgy = ky + ct.y; }                                                // just al guant o a la guarda
    else { tgx = golX; tgy = 292 + tgPla[1] * 1.6; if (!alt && tgy > ky - 30) tgy = ky - 30; }
    if (b <= 2) { // ---- escena del xutador: SENSE porteria
      const nx0 = 130, v = this.varXut(d), pCar = `xut_${v}_carrega`, pCop = `xut_${v}_copeja`, golpe = this.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : pCop;
      if (b === 1 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 0 ? 85 : b === 2 ? 220 : 0);
      if (b === 0) { // s'enfila: càmera baixa, ell creix cap a la lent
        const nx = lerp(95, 150, e), s = lerp(3.0, 3.5, e);
        this.camN(-3, 1.15, nx + 20, 205);
        { const pa = this.cadencia(4), t = this.punta(pa, nx, yb, s); this.spn('att', att, pa, nx, yb, s, 1); this.bnEstic(t.x, t.y, 2.7); }
      } else if (b === 1) { // arma el xut: primer pla tancat
        this.camN(-4, lerp(1.3, 1.8, e), nx0 + 40, lerp(240, 265, e));
        { const t = this.punta(golpe, nx0, yb, 4.0); this.spn('att', att, this.anim('xut_lat', p * 0.36, pCar), nx0, yb, 4.0, 1); this.bnEstic(t.x, t.y, 3.4); }   // l'armada és la primera part de l'animació del xut; la pilota espera on la colpejarà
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
      if (!def || d.portaBuida) return;
      const treu = !fora && u > 0.55, x = lerp(kx, xk, ease(seg(u, 0.05, 0.75)));
      const salt = !fora ? Math.sin(Math.PI * seg(u, 0.4, 0.75)) : 0;   // pas intermedi entre ajupit i parada: s'inclina i fa un petit salt
      this.spn('por', def, treu ? poseK : poseB, x, ky - salt * 5, ks, -1, { fixa: true, angle: salt * -8 * (treu ? 0.4 : 1) });
    };
    if (b === 3) { // la pilota hi entra volant per l'esquerra normalitzada i arriba al porter
      const pb = lerp(-40, tgx, p * p * 0.35 + p * 0.65), yBola = lerp(tgy - 70, tgy, p) - (base === 'x_cullera' ? 30 * Math.sin(p * Math.PI) : 0);
      this.camN(lerp(2, 3, e), lerp(1.0, 1.15, e), lerp(150, tgx - 20, e), lerp(190, tgy + 10, e));
      porter(p); this.bolaAnime(this.N(pb), yBola, lerp(6.4, 4.6, p), this.angVol(pb, yBola, tgx, tgy), lerp(1.2, 0.2, p));
      this.tallSurt(seg(p, 0, 0.16));
      return;
    }
    // b === 4: resultat — xarxa, parada, rebot, pal o fora
    this.camN(3, 1.15, lerp(tgx - 20, tgx - 5, e), tgy + 10);
    porter(1);
    let bx = tgx, by = tgy, bs = 4.4;
    if (fora) { // passa de llarg, xoca contra la tanca del fons (esclat i fusta) i torna rebotant cap a la pista
      const k = seg(p, 0, 0.3), r = seg(p, 0.3, 1), fx = POR.x1 + DEP[0] + 40, fy = TSUBASA ? 128 : 150;
      if (r <= 0) { bx = lerp(tgx, fx, k); by = lerp(tgy, fy, k); bs = lerp(4.4, 3.2, k); }
      else { bx = lerp(fx, POR.x1 - 40, r); by = lerp(fy, 330, ease(r)) - 50 * Math.sin(Math.PI * r); bs = lerp(3.2, 4.6, ease(r)); this.xocTanca(c, this.N(fx), fy - 3); }
      if (r > 0 && r < 0.2) { this.bolaAnime(this.N(fx), fy, 4.2, 0, 0, 1 - r / 0.2); return; }
    } else if (erra) { // a la xarxa: la pilota s'enfonsa cap al fons i la xarxa fa onades
      const k = ease(seg(p, 0, 0.6)); bx = lerp(tgx, tgx + DEP[0] * 0.55, k); by = lerp(tgy, tgy + DEP[1] * 0.55 + 38, k); bs = lerp(4.4, 3.6, k);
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
      if (k < 1) { this.bolaAnime(this.N(tgx), tgy, 4.6, 0, 0, 1 - k); return; }
    }
    if (erra) { const gg = S.gFront; gg.fillStyle(0xfff3b0, 0.28 * (1 - p * 0.6)); gg.fillCircle(S.ox + this.N(bx), by - 4.5 * bs * BOLA_K, 5.5 * bs * BOLA_K * 1.5); }   // halo: la pilota que supera el porter es veu clarament, DARRERE d'ell i dins la porteria
    this.bn(bx, by, bs, erra ? 200 : 900);
  }

  /**
   * Celebració del gol per plans (data/plans.json, `gol`): el golejador i dos companys salten (celebra) → cara del golejador sobre una franja groga →
   * la graderia en deliri amb confeti. Amb `plans_gol` a 0, la imatge única antiga.
   */
  private cineGol(c: any): void {
    const S = this.S, sc = c.scorer, pls = c.plans as Pla[] | null; this.dir = c.team === 0 ? 1 : -1;
    if (!pls) { const t = c.t; S.fons('pista', { scroll: 0 }); this.camN(-4, lerp(1.0, 1.25, ease(seg(t, 0, 0.5))), 180, 230); if (sc) this.sp('sc', sc, 'celebra', 180, 322, 3.6); this.golText(t); return; }
    let t = c.t, i = 0; while (i < pls.length - 1 && t >= pls[i].dur) { t -= pls[i].dur; i++; }
    const p = Math.min(1, t / pls[i].dur), q = pls[i].pla, f = c.fx || (c.fx = {});
    if (!f[q]) { f[q] = 1; if (q === 'grada') so('ovacio'); else if (q !== 'celebra') so('whoosh'); }
    if (q === 'cara_gol') { if (sc) this.plaPuny(c, sc, p); S.text('gola', T.res.goal, W / 2, 218, 18, COL.groc, { z: 4000, s: rebot(seg(p, 0, 0.3)) }); return; }
    if (q === 'grada') { this.plaGrada(c, p); return; }
    // el golejador (sol) salta de alegria sobre un fons abstracte amb el color de l'equip: raigs que giren, ratlles que pugen, entrada amb flaix de contrast i el temps dilatat a l'àpex del salt
    this.plaCelebra(c, sc, p, f);
    this.golText(t);
  }
  /** Pla de la celebració: salt amb ralentí a l'àpex, càmera que s'apropa amb un petit gir, raigs giratoris i ratlles que pugen, confeti a l'àpex. */
  private plaCelebra(c: any, sc: any, p: number, f: any): void {
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, e = ease(p), J = this.juice, col = sc ? this.colorEquip(sc, 0xc4141c) : 0xc4141c;
    S.fons('color', { color: tint(col, -0.75) }); g.fillStyle(tint(col, -0.5), 1); g.fillRect(o - 260, -260, W + 520, TOP_H + 520);
    for (let i = 0; i < 18; i++) { const a0 = (i / 18) * Math.PI * 2 + t * 0.35, a1 = a0 + 0.17; g.fillStyle(i % 2 ? tint(col, 0.25) : tint(col, -0.1), 0.42); g.fillTriangle(o + 180, 250, o + 180 + Math.cos(a0) * 620, 250 + Math.sin(a0) * 620, o + 180 + Math.cos(a1) * 620, 250 + Math.sin(a1) * 620); }
    liniesDir(g, o, -Math.PI / 2 + 0.12 * this.dir, t, { n: 40, cols: [tint(col, 0.5), 0xffffff], a: 0.5, vel: 700, llarg: 170, gruix: 3, cy: 200, seed: 13 });   // ratlles que pugen: l'alegria
    this.camCine(lerp(1.0, 1.14, e), lerp(4, -3, e), 180, 190);
    const u = lent(p, 0.38, 0.66, 0.28), lift = 74 * Math.sin(Math.PI * seg(u, 0.08, 0.95)), ajup = p < 0.1 ? 14 * (1 - p / 0.1) : 0;   // el salt: s'ajup, puja, es queda un moment a dalt i baixa
    if (sc) this.sp('sc', sc, 'celebra', 180, 350 - lift + ajup, lerp(4.8, 5.6, e), false, { fixa: true });
    if (p > 0.5 && !f.apex) { f.apex = 1; if (J) { J.esclat(W / 2, 90, 40, { forma: 'confeti', cols: [0xd7263d, 0xf2c200, 0x35c4ff, 0x7dff9a, 0xffffff, 0xff9ff3], vmin: 90, vmax: 330, g: 240, vida: 1.8, angle: Math.PI / 2, obertura: 2.2, mida: 3 }); J.anell(W / 2, 170, 0xffffff, 70, 4); } }
    flaixContrast(gF, o, 1 - p / 0.06, this.scene.time.now / 1000); vinyeta(gF, o, 0.4);
  }
  /**
   * Primer pla del golejador celebrant el gol amb el puny alçat (pose `celebra_puny`: el fotograma celebrar_B de l'art nou): raigs giratoris, halo que bategui,
   * el jugador que pulsa al ritme, esclat de confeti i estrelles, anells de xoc, sacsejada, flaix i vibració a l'entrada, i el nom a la franja de baix.
   * Si el jugador no té la pose, torna a la franja amb la cara.
   */
  private plaPuny(c: any, sc: any, p: number): void {
    const J = this.juice, f = c.fx || (c.fx = {}), pose = 'celebra_puny';
    if (sc.keeper || !String(spriteJugador(this.scene, sc, this.kit(sc), pose)).includes('_celebrar_B')) { this.bandaCara(sc, p, PAL.caraGol, this.tex('celebra') ? 'celebra' : 'idle', 1.7, -38.9); return; }
    const S = this.S, g = S.gBack, gF = S.gFront, o = S.ox, t = state.t, Y0 = 36, Y1 = 290, CX = W / 2, CY = (Y0 + Y1) / 2 + 6, e = ease(seg(p, 0, 0.45));
    const puls = 0, beat = 0;   // sense pulsació: tot és continu i suau
    S.fons('color', { color: 0x000000 });
    g.fillStyle(0xa85a00, 1); g.fillRect(o, Y0, W, Y1 - Y0);
    for (let i = 0; i < 20; i++) { const a0 = (i / 20) * Math.PI * 2 + t * 0.4, a1 = a0 + 0.16; g.fillStyle(i % 2 ? 0xffd23a : 0xff8a1a, 0.5 + 0.2 * puls); g.fillTriangle(o + CX, CY, o + CX + Math.cos(a0) * 560, CY + Math.sin(a0) * 560, o + CX + Math.cos(a1) * 560, CY + Math.sin(a1) * 560); }   // raigs giratoris
    g.fillStyle(0xfff2a8, 0.32 + 0.2 * puls); g.fillCircle(o + CX, CY, 118 + 26 * puls); g.fillStyle(0xffffff, 0.18); g.fillCircle(o + CX, CY, 70 + 16 * puls);   // halo que bategui
    const k = lerp(0.62, 0.74, ease(p)), tremol = 0, pujada = 1 - ease(seg(p, 0, 0.4));   // el jugador puja a quadre amb força i s'apropa a poc a poc
    this.sp('cara', sc, pose, CX + tremol, Y1 + 62 + 90 * pujada * pujada, k * PX, false, { fixa: true, z: 50, angle: 0 });
    this.liniesConc(CX, CY, 150 + 20 * puls, 0.28);
    liniesDir(g, o, -Math.PI / 2 - 0.15 * this.dir, t, { n: 24, cols: [0xffffff, 0xffe14a], a: 0.4, vel: 900, llarg: 190, gruix: 3, cy: CY, buit: 90, seed: 17 });   // ratlles que pugen
    this.camCine(1 + 0.07 * ease(p), 0, CX, CY);
    // joc: entrada (flaix + sacsejada + confeti + anells) i, a cada cop de ritme, estrelles i un anell al puny
    if (!f.puny) { f.puny = 1; if (J) { J.flaixa(0xffffff, 0.5); J.tremola(5); J.congela(0.07); J.vibra(40); J.esclat(CX, 70, 46, { forma: 'confeti', cols: [0xd7263d, 0xf2c200, 0x35c4ff, 0x7dff9a, 0xffffff, 0xff9ff3], vmin: 90, vmax: 340, g: 240, vida: 2.0, angle: Math.PI / 2, obertura: 2.4, mida: 3 }); J.anell(CX, CY, 0xffffff, 40, 4); J.anell(CX, CY, 0xffd23a, 80, 3); } so('estrelles'); }
    if (f.beat !== beat) { f.beat = beat; if (J && beat > 0) { J.esclat(78, 100, 7, { forma: 'estrella', cols: [0xffd23f, 0xffffff], vmin: 40, vmax: 150, g: 0, vida: 0.55, mida: 3 }); J.anell(78, 100, 0xffffff, 30, 3); J.tremola(2); J.vibra(15); } }
    for (let i = 0; i < 14; i++) { const h = hashN(i * 2.7), x = 20 + ((h * 340 + t * 20 * (i % 3)) % 320), y = Y0 + ((hashN(i * 5.1) * (Y1 - Y0) + t * (50 + 30 * h)) % (Y1 - Y0)); g.fillStyle(i % 2 ? 0xffffff : 0xffe14a, 0.85); g.fillRect(o + x, y, 3, 3 + (i % 3)); }   // pols d'estrelles que cau
    flaixContrast(gF, o, 1 - p / 0.05, this.scene.time.now / 1000);
    const incl = -0.05 * this.dir, f2 = (y: number, x: number): number => y - incl * (x - W / 2);   // barres i franja del nom inclinades
    barresInclinades(gF, o, Y0, Y1, incl);
    gF.fillStyle(0x000000, 0.7); gF.fillTriangle(o, f2(Y1 - 34, 0), o + W, f2(Y1 - 34, W), o + W, f2(Y1, W)); gF.fillTriangle(o, f2(Y1 - 34, 0), o + W, f2(Y1, W), o, f2(Y1, 0));
    S.text('nom', String(sc.name).toUpperCase(), W / 2, Y1 - 17, 16, COL.blanc, { z: 4000, s: rebot(seg(p, 0, 0.3)), angle: -Math.atan(incl) * 180 / Math.PI });
  }
  /** El cartell GOOOL! i el nom de l'equip que marca. */
  private golText(t: number): void {
    const c = state.cine; this.S.text('gol', T.res.goal, W / 2, 70, 16, COL.groc, { z: 4000, s: rebot(seg(t, 0, 0.35)) * 1.4 });
    this.S.text('eq', state.teams[c.team].name.toUpperCase().slice(0, 18), W / 2, 100, 8, COL.blanc, { z: 4000 });
  }
  /** Pla de la graderia: l'afició il·lustrada del fons del pavelló, la pista enfosquida i, davant, silueta de fans amb els braços i les bufandes enlaire, confeti i un GOOOL! gran. */
  private plaGrada(c: any, p: number): void {
    const S = this.S, gF = S.gFront, o = S.ox, t = state.t, cols = [0xff7a9a, 0x7fd1ff, 0xffe14a, 0xffffff, 0x7dffa8];
    S.fons('pista', { scroll: 0, public_ms: 140 });
    this.camCine(lerp(1.0, 1.16, ease(p)), 2.4 * Math.sin(t * 1.3), 180, 195);   // la càmera s'apropa a l'afició i es balanceja
    gF.fillStyle(0x0a0f2c, 0.82); gF.fillRect(o - 60, 150, W + 120, TOP_H - 150 + 60);   // la pista queda en penombra: tot l'interès és a l'afició
    for (let i = 0; i < 6; i++) { const x0 = 30 + i * 60, sw = Math.sin(t * 1.6 + i * 1.3) * 40; gF.fillStyle(cols[i % 5], 0.13); gF.fillTriangle(o + x0, -20, o + x0 - 30 + sw, 280, o + x0 + 40 + sw, 280); }   // focus de llum que escombren la graderia
    for (let r = 0; r < 2; r++) { // dues files de fans en silueta (la de davant, més gran), amb braços i bufandes
      const k = 1 + r * 0.7, yb = 262 + r * 70, pas = 40 * k;
      for (let x = -10 + r * 20, i = 0; x < W + 30; x += pas, i++) {
        const h = hashN(r * 53 + i * 2.3), y = yb - Math.abs(Math.sin(t * (5 + h * 4) + i + r)) * 10 * k, br = Math.sin(t * 8 + i * 1.7) * 6 * k;
        gF.fillStyle(r ? 0x03040c : 0x0a0d24, 1); gF.fillRect(o + x - 12 * k, y - 28 * k, 24 * k, 40 * k); gF.fillCircle(o + x, y - 38 * k, 11 * k);
        gF.lineStyle(5 * k, r ? 0x03040c : 0x0a0d24, 1); gF.lineBetween(o + x - 12 * k, y - 22 * k, o + x - 22 * k, y - 62 * k + br); gF.lineBetween(o + x + 12 * k, y - 22 * k, o + x + 22 * k, y - 62 * k - br);
        if (h > 0.55) { gF.fillStyle(cols[i % 5], 0.95); gF.fillRect(o + x + 18 * k, y - 78 * k - br, 16 * k, 9 * k); }   // bufanda o bandera
      }
    }
    for (let i = 0; i < 80; i++) {   // confeti
      const x = hashN(i * 3.7) * W, v = 40 + hashN(i * 5.3) * 100, y = (((hashN(i * 1.9) * (TOP_H + 60) + t * v) % (TOP_H + 60)) - 30);
      gF.fillStyle(cols[i % 5], 0.95); gF.fillRect(o + x + Math.sin(t * 3 + i) * 6, y, 4, 8);
    }
    if (p < 0.12) this.flaix(0.25 * (1 - p / 0.12));
    flaixContrast(gF, o, 1 - p / 0.05, this.scene.time.now / 1000);
    liniesDir(gF, o, -Math.PI / 2, t, { n: 18, cols: [0xffffff, 0xffe14a], a: 0.22, vel: 800, llarg: 220, gruix: 2.4, seed: 19 });   // ratlles que pugen
    vinyeta(gF, o, 0.35);
    S.text('gol2', T.res.goal, W / 2, 112, 34, COL.groc, { z: 4000, s: rebot(seg(p, 0, 0.25)) * (1 + 0.06 * Math.sin(t * 12)) });
    S.text('eq2', state.teams[c.team].name.toUpperCase().slice(0, 18), W / 2, 150, 10, COL.blanc, { z: 4000 });
  }

  /** Clau de la textura de la cara expressiva d'un jugador (o null si no n'hi ha), per als retrats de ui/EscenesGuio.ts. */
  claCara(jug: any, expr: string): string | null { return texturaExpressio(this.scene, this.nomExpressio(jug, expr), this.kit(jug)); }
  /** Tall d'un esdeveniment de guió: cansament (la cara normal, amb suor i respiració), xoc de rivals (dues cares) o tècnica desbloquejada (cara decidida i franja amb el nom). */
  private cineGuio(c: any): void {
    if (c.tipus === 'xoc') return this.cineXoc(c);
    if (c.tipus === 'consell' || c.tipus === 'llegit') return this.cineConsell(c);
    const p = Math.min(1, c.t / c.dur), jug = c.jug, cans = c.tipus === 'cansament' || c.tipus === 'lesio', lado = cans ? 1 : -1, e = ease(p);
    this.bandaCara(jug, p, this.colorEquip(jug, PAL.caraXutador), 'idle', 1.7, -38.9, c.tipus === 'lesio' ? 'esforc' : 'decidida', { lado, entrada: cans ? 'whip' : 'contrast' });   // la lesió, amb la cara d'esforç
    if (cans) decoraCansament(this.S, 180 - 26 * lado - 12 * lado * e, 177, p, c.t); else franjaTecnica(this.S, c, p);
  }
  /** Consell de l'Albert (tutorial) o avís del comentarista (jugades llegides): el retrat de qui parla en gran sobre un fons fosc. */
  private cineConsell(c: any): void {
    const S = this.S, t = c.t, e = ease(seg(t, 0, 0.3)), base = c.parlant ?? 'comentarista', parla = Math.floor(t * 8) % 2 === 0 && t < c.dur - 0.4;
    S.fons('color', { color: 0x0a0f2c });
    liniesRadials(S.gBack, S.ox, 180, 176, t, { n: 22, r0: 90, r1: 420, col: 0x1d2a66, a: 0.5, gruix: 0.05, seed: 3 });
    const k = `pers_${base}_${parla ? 'B' : 'A'}`;
    if (this.scene.textures.exists(k)) S.sprite('consell', k, undefined, 180 + (1 - e) * 60, 230, { ox: 0.5, oy: 0.5, s: 0.95 * lerp(0.9, 1, e), z: 55 });
    S.text('consEt', String(c.etiqueta), W / 2, 36, 12, COL.groc, { z: 4000, s: rebot(seg(t, 0, 0.3)) });
    vinyeta(S.gFront, S.ox, 0.4);
  }
  /** Xoc de rivals: pantalla partida en diagonal amb els colors dels dos equips i les dues cares enfrontades; la que parla és la més gran. */
  private cineXoc(c: any): void {
    const S = this.S, o = S.ox, g = S.gBack, gF = S.gFront, t = c.t, qui = [c.jug, c.rival], cols = [this.colorEquip(c.jug, 0x1a4fc4), this.colorEquip(c.rival, 0xc4141c)], e = ease(seg(t, 0, 0.3));
    S.fons('color', { color: 0x050818 });
    g.fillStyle(cols[0], 1); g.fillTriangle(o - 40, -40, o + 215, -40, o + 145, TOP_H + 40); g.fillTriangle(o - 40, -40, o + 145, TOP_H + 40, o - 40, TOP_H + 40);
    g.fillStyle(cols[1], 1); g.fillTriangle(o + 215, -40, o + W + 40, -40, o + W + 40, TOP_H + 40); g.fillTriangle(o + 215, -40, o + W + 40, TOP_H + 40, o + 145, TOP_H + 40);
    for (let i = 0; i < 2; i++) {
      liniesRadials(g, o, i ? 262 : 98, 176, t, { n: 22, r0: 80, r1: 420, col: tint(cols[i], 0.4), a: 0.45, gruix: 0.05, seed: i + 1 });
      const kx = this.claCara(qui[i], 'decidida'), parla = i === c.linia;
      if (kx) S.sprite('xocb' + i, kx, undefined, (i ? 262 : 98) + (i ? 1 : -1) * (1 - e) * 80, 176, { ox: 0.5, oy: 0.5, s: 0.41 * (parla ? 1.08 : 0.92) * lerp(0.9, 1, e), z: 49 }).setTint(tint(cols[i], -0.55));   // silueta fosca a sota: les zones semitransparents de la cara no deixen veure les línies del fons
      if (kx) S.sprite('xoc' + i, kx, undefined, (i ? 262 : 98) + (i ? 1 : -1) * (1 - e) * 80, 176, { ox: 0.5, oy: 0.5, s: 0.41 * (parla ? 1.08 : 0.92) * lerp(0.9, 1, e), z: parla ? 55 : 50, alpha: parla ? 1 : 0.62 });
    }
    gF.lineStyle(7, 0xffffff, 1); gF.lineBetween(o + 215, -40, o + 145, TOP_H + 40);
    vinyeta(gF, o, 0.4);
    if (t < 0.1) this.flaix(0.5 * (1 - t / 0.1));
  }

  private cineBanner(c: any): void {
    const S = this.S, t = c.t, Bn = T.banner[c.clau], yb = 300, s = 2.7, jugs = c.jugs as any[] | undefined;
    if (jugs) { // bully: la pista, els dos jugadors cara a cara i la bola entre els estics
      const [a, r] = jugs, guanya = c.guanya;
      S.fons('pista', { scroll: 0 });
      const joc = c.kind === 'bully', toc = joc ? c.toc : 0, ox = joc ? toc * 26 : 0;   // al minijoc els dos es belluguen amb la tira
      this.sp('att', a, 'idle', 150 + ox + (joc ? Math.sin(t * 40) * c.puls * 2 : 0), yb, s); this.sp('def', r, 'idle', 270 + ox, yb, s, true);   // 'idle' té el cap en PNG
      const bx = joc ? 210 + toc * 56 + Math.sin(t * 16) * 2 : guanya ? (guanya === a ? 150 + 56 : 270 - 56) : 210 + Math.sin(t * 16) * 3;
      this.bola(bx, yb + 2, 2.4);
    } else if (c.jug) { // moment clau: el jugador en gran, sota el títol
      S.fons('pista', { scroll: 0 });
      this.sp('jug', c.jug, c.jug.keeper ? this.posePorter('base', true) : 'idle', W / 2, 330 + Math.sin(t * 2) * 1.5, 0, false, { zoom: 1.6 });
    } else S.fons('color', { color: 0x0a0f2c });
    const y0 = jugs || c.jug ? 40 : 130;
    S.gFront.fillStyle(parseInt(c.color.replace('#', ''), 16) || 0xffffff, 0.9); S.gFront.fillRect(S.ox, y0, W, 70);
    S.text('tit', Bn.t, W / 2, y0 + 35, 16, COL.blanc, { z: 4000, s: Math.min(1, 15 / Math.max(15, Bn.t.length)) * rebot(seg(t, 0, 0.3)) });
    if (c.kind === 'bully') { // la tira de força: el teu color a l'esquerra, el del rival a la dreta; la marca blanca és qui va guanyant
      const g = S.gFront, x0 = S.ox + 40, w = W - 80, y = 124, p = (c.toc + 1) / 2;
      g.fillStyle(0x000000, 0.65); g.fillRoundedRect(x0 - 4, y - 4, w + 8, 26, 8);
      g.fillStyle(0x4aa8ff, 1); g.fillRect(x0, y, w, 18); g.fillStyle(0xff6a6a, 1); g.fillRect(x0, y, w * p, 18);
      g.fillStyle(0xffffff, 1); g.fillRect(x0 + w * p - 3, y - 6, 6, 30);
      const rest = Math.max(0, c.dur - c.t); S.text('btemps', rest.toFixed(1), W / 2, y + 40, 10, COL.blanc, { z: 4000 });
    }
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
      else if (d.pal) so('fusta'); else if (d.res === 'blocat') so(d.blocat === 'queda' ? 'ding' : 'parada'); else if (d.res === 'save' || d.res === 'rebound') so('parada');
      else if (d.res === 'fora') { /* el so de fusta el fa l'escena quan la pilota xoca contra la tanca (xocTanca) */ } else if (d.win) so('ding'); else so('baix');
    }
  }
}
