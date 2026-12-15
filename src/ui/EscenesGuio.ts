// Presentació dels esdeveniments de guió (la lògica és a core/EsdevenimentsGuio.ts; aquí només es llegeix `state.cine` i es dibuixa).
//   · Part de baix (EscenesGuio): el diàleg de dues línies del xoc de rivals (retrats amb cara expressiva), la frase del comentarista
//     del cansament crític i de la tècnica desbloquejada. Tapa la franja inferior i no demana res a l'usuari: un clic ho salta (core).
//   · Part de dalt: decoració dels primers plans (suor, respiració, franja amb el nom de la tècnica), que dibuixa TopCinematicView.
// Cap onomatopeia: només imatge i text de T.esdGuio.
import * as Phaser from 'phaser';
import { COL, BAIX_Y, estilText, INTERLINIA, finestra, panellTallat, barra, seg, rebot, W, H, BARRA_Y } from './Estil';
import { TSUBASA } from '../look';
import { panellFusta } from './Fusta';
import { state } from '../core/rt';
import { spriteNarrador, TEX } from './VectorArt';
import type { PanelSlot } from './PanelSlot';
import type { TopCinematicView } from './TopCinematicView';

/** Cert si la cinemàtica actual és un tall de guió. */
export const esGuio = (c: any): boolean => !!c && c.kind === 'guio';

const DEPTH = 94;

export class EscenesGuio {
  private g: Phaser.GameObjects.Graphics;
  private tx: Phaser.GameObjects.Text; private nom: Phaser.GameObjects.Text; private et: Phaser.GameObjects.Text;
  private noms: Phaser.GameObjects.Text[] = [];
  private spr: Phaser.GameObjects.Sprite; private ports: Phaser.GameObjects.Image[] = [];
  private visible = false;

  constructor(private scene: Phaser.Scene, private top: TopCinematicView) {
    this.g = scene.add.graphics().setDepth(DEPTH);
    this.tx = scene.add.text(0, 0, '', estilText(13, COL.blanc, { wordWrap: { width: 300 }, lineSpacing: INTERLINIA })).setDepth(DEPTH + 2);
    this.nom = scene.add.text(0, 0, '', estilText(9, COL.groc)).setDepth(DEPTH + 2);
    this.et = scene.add.text(W / 2, 0, '', estilText(16, COL.groc)).setOrigin(0.5).setDepth(DEPTH + 2);
    for (let i = 0; i < 2; i++) { this.noms.push(scene.add.text(0, 0, '', estilText(8, COL.blanc)).setOrigin(0.5).setDepth(DEPTH + 2)); this.ports.push(scene.add.image(0, 0, '__DEFAULT').setDepth(DEPTH + 1).setVisible(false)); }
    this.spr = scene.add.sprite(41, 629, spriteNarrador(scene, false), 0).setOrigin(0.5, 1).setScale(2.0 / TEX).setDepth(DEPTH + 2);
    this.visible = true; this.mostra(false);   // comença amagat (mostra no fa res si l'estat no canvia)
  }
  private mostra(v: boolean): void {
    if (v === this.visible) return; this.visible = v;
    this.g.setVisible(v); this.tx.setVisible(v); this.nom.setVisible(v); this.et.setVisible(v); this.spr.setVisible(v);
    for (const n of this.noms) n.setVisible(v); if (!v) { this.g.clear(); for (const p of this.ports) p.setVisible(false); }
  }

  /** Dibuixa el tall de guió actual (o s'amaga si no n'hi ha). Només llegeix l'estat. */
  dibuixa(c: any): void {
    if (!esGuio(c)) { this.mostra(false); return; }
    this.mostra(true);
    const g = this.g; g.clear();
    panellFusta(g, 0, BARRA_Y, W, H - BARRA_Y);                                             // tapa el radar i el menú: aquesta franja és només del tall (taulons, ui/Fusta.ts)
    g.fillStyle(0xffd23f, 1); g.fillRect(0, BARRA_Y, W, 3);
    const lin = c.linia, tl = c.t - lin * c.durLinia, frase: string = c.linies[lin], n = Math.ceil(frase.length * seg(tl, 0, c.durLinia * (c.nLinies > 1 ? 0.55 : 0.7)));
    if (c.tipus === 'xoc') this.xoc(c, lin, frase.slice(0, n)); else this.comentarista(c, frase.slice(0, n));
  }

  /** Diàleg exclusiu de dues línies: l'estrella a l'esquerra, el rival a la dreta; parla qui toca (retrat clar, l'altre apagat). */
  private xoc(c: any, lin: number, text: string): void {
    const g = this.g, qui = [c.jug, c.rival], X = [12, W - 12 - 112], Y = BAIX_Y + 6;
    this.et.setText('');
    this.spr.setVisible(false);
    for (let i = 0; i < 2; i++) {
      const parla = i === lin, clau = this.top.claCara(qui[i], 'decidida'), p = this.ports[i];
      finestra(g, X[i], Y, 112, 112, parla ? 0xffe14a : 0x5a6390);
      if (clau) { p.setTexture(clau).setVisible(true).setPosition(X[i] + 56, Y + 56).setDisplaySize(104, 104).setAlpha(parla ? 1 : 0.5); } else p.setVisible(false);
      this.noms[i].setText(String(qui[i].name).toUpperCase()).setPosition(X[i] + 56, Y + 124).setColor(parla ? COL.groc : COL.gris);
    }
    const by = Y + 138, h = H - by - 8;
    finestra(g, 6, by, W - 12, h, 0xffffff);
    this.nom.setText(String(qui[lin].name).toUpperCase()).setPosition(24, by + 8).setColor(lin === 0 ? COL.groc : COL.blau);
    this.tx.setText(text).setPosition(24, by + 26).setWordWrapWidth(W - 48);
    // marca de línia (1 / 2) a la cantonada
    g.fillStyle(lin === 0 ? 0xffe14a : 0x555d88, 1); g.fillCircle(W - 34, by + h - 14, 4); g.fillStyle(lin === 1 ? 0xffe14a : 0x555d88, 1); g.fillCircle(W - 22, by + h - 14, 4);
  }

  /** Frase del comentarista a la caixa de baix; al cansament, la barra d'energia del jugador a sobre. */
  private comentarista(c: any, text: string): void {
    const g = this.g, jug = c.jug, t = c.t;
    for (const p of this.ports) p.setVisible(false); for (const n of this.noms) n.setText('');
    const tec = c.tipus === 'tecnica';   // a la tècnica, el nom gran a baix; al cansament, l'etiqueta que batega
    this.et.setText(tec ? String(c.titol).toUpperCase() : c.etiqueta).setPosition(W / 2, BAIX_Y + (tec ? 70 : 22)).setScale((tec ? 1.25 : 1) * rebot(seg(t, 0, 0.3)) * (1 + (c.tipus === 'cansament' ? 0.04 * Math.sin(t * 9) : 0)));
    if (c.tipus === 'cansament') { // barra d'energia que es buida fins al valor real: es veu per què
      const e = Math.max(0, c.energia), f = Math.max(e, 1 - rebot(seg(t, 0, 0.5)) * (1 - e));
      this.nom.setText(String(jug.name).toUpperCase()).setPosition(40, BAIX_Y + 56).setColor(COL.blanc);
      barra(g, 40, BAIX_Y + 80, W - 80, 18, f);
    } else this.nom.setText('');
    finestra(g, 6, 534, 70, 100); finestra(g, 82, 534, 272, 100);
    this.spr.setVisible(true).setPosition(41, 629);
    const clau = 'parla_comentarista', parla = text.length < c.linies[0].length, base = c.parlant ?? 'comentarista';   // qui parla: el comentarista o l'Albert (consells i lesió)
    if (this.scene.textures.exists(`pers_${base}_A`)) this.spr.setTexture(`pers_${base}_${parla && Math.floor(state.t * 8) % 2 === 0 ? 'B' : 'A'}`).setScale(70 / 640);   // el comentarista de l'art nou
    else if (this.scene.textures.exists(clau)) this.spr.setTexture(clau, parla ? 1 + Math.floor(state.t * 8) % 7 : 0).setScale(70 / 128);
    this.tx.setText(text).setPosition(96, 542).setWordWrapWidth(246);
  }
}

/** Gota de suor: cercle amb la punta amunt (silueta blavosa amb una brillantor). */
function gota(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, a: number): void {
  g.fillStyle(0xbfe8ff, a); g.fillTriangle(x, y - r * 2.2, x - r * 0.9, y - r * 0.3, x + r * 0.9, y - r * 0.3); g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, a * 0.9); g.fillCircle(x - r * 0.3, y - r * 0.2, r * 0.3);
}

/**
 * Suor i respiració d'un primer pla de cara centrat a (`fx`,`cy`) (coordenades del visor): gotes que cauen per les temples, alens
 * que surten de la boca al ritme del pols i una vinyeta vermella que batega. `p` és el progrés 0..1 del tall. Només dibuixa.
 */
export function decoraCansament(S: PanelSlot, fx: number, cy: number, p: number, t: number): void {
  const g = S.gFront, o = S.ox, pols = 0.5 + 0.5 * Math.sin(t * 9);
  for (let k = 0; k < 7; k++) { // gotes: cada una neix a la templa, cau i s'esvaeix
    const fase = ((t * 1.1 + k * 0.37) % 1), costat = k % 2 ? 1 : -1, x = fx + costat * (62 + (k * 23) % 38), y = cy - 78 + (k * 17) % 30 + fase * 120;
    gota(g, o + x, y, 4 + (k % 3), (1 - fase) * Math.min(1, p * 6));
  }
  for (let k = 0; k < 3; k++) { // alens: núvols pàl·lids que pugen i s'obren des de la boca
    const f = ((t * 1.6 + k / 3) % 1), x = fx + 34 + f * 46 + k * 4, y = cy + 66 - f * 26;
    g.fillStyle(0xe8f4ff, 0.34 * (1 - f) * (0.5 + pols)); g.fillCircle(o + x, y, 9 + f * 20);
  }
  const a = 0.3 + 0.2 * pols * seg(p, 0.35, 0.7);                                      // degradat cap a dins, sense talls
  g.fillGradientStyle(0xff2a3a, 0xff2a3a, 0xff2a3a, 0xff2a3a, a, 0, a, 0); g.fillRect(o, -10, 90, 400);
  g.fillGradientStyle(0xff2a3a, 0xff2a3a, 0xff2a3a, 0xff2a3a, 0, a, 0, a); g.fillRect(o + W - 90, -10, 90, 400);
}

/** Franja groga inclinada amb el nom de la tècnica (sense onomatopeies): entra de dreta a esquerra amb un petit sobrepàs. */
export function franjaTecnica(S: PanelSlot, c: any, p: number): void {
  const g = S.gFront, o = S.ox, e = rebot(seg(p, 0.1, 0.4)), dx = (1 - e) * 420, y = 30, inc = 24;
  g.fillStyle(0x000000, 0.6); g.fillTriangle(o + dx - 10, y + 4, o + W + 60 + dx, y - 6, o + W + 60 + dx, y + 70); g.fillTriangle(o + dx - 10, y + 4, o + dx - 10, y + 76, o + W + 60 + dx, y + 70);
  g.fillStyle(0xffe14a, 1); g.fillTriangle(o + dx - 20, y - 4, o + W + 60 + dx, y - 14, o + W + 60 + dx, y + 56); g.fillTriangle(o + dx - 20, y - 4, o + dx - 20, y + 62, o + W + 60 + dx, y + 56);
  S.text('guioEt', String(c.etiqueta), W / 2 + dx, y + 8 - inc * 0.12, 8, '#14121f', { z: 4000, angle: -3, estil: { strokeThickness: 0 } });
  S.text('guioNom', String(c.titol).toUpperCase(), W / 2 + dx, y + 30, 18, '#14121f', { z: 4000, angle: -3, estil: { strokeThickness: 0 } });
}
