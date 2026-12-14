// Obertura de la retransmissió: abans de la sacada inicial, una capa que tapa el visor i la franja de baix amb el cartell «EN DIRECTE»,
// la presentació dels dos equips (bust del capità amb cara serena i després tensa, colors, alineació) i la frase del comentarista.
// Només dibuixa: la cronologia i el salt són a core/Obertura.ts i no toca l'estat del joc. El text surt de T.obertura (i18n/ca.ts).
import * as Phaser from 'phaser';
import { W, COL, PAL, estilText, estilUI, franja, panellTallat, finestra, rebot, seg, surt, barreja } from './Estil';
import { texturaExpressio } from './Sprites';
import { so } from './Sfx';
import { T } from '../i18n/ca';
import { capitaIndicat } from '../core/ReglesHistoria';
import { OBERTURA, faseObertura, exprCapita, tensioCapitans, lletresVistes, capitans, alineacio, colorFonsEquip } from '../core/Obertura';

const D = 2000;                                     // profunditat: per sobre de tot el partit
const BUST = 160, BY = 46, BX = [8, 192];           // bust quadrat: mida i posició (un per equip)
const REDUIT = (): boolean => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Vista de l'obertura. `dibuixa(t, actiu)` es crida cada fotograma; amb `actiu` fals tot queda amagat. */
export class Obertura {
  private g: Phaser.GameObjects.Graphics;
  private cares: Phaser.GameObjects.Image[] = [];
  private tx: Record<string, Phaser.GameObjects.Text> = {};
  private com: Phaser.GameObjects.Sprite;
  private visible = false; private ultimLletres = 0; private reduit = REDUIT();

  constructor(private scene: Phaser.Scene, private top: { nomExpressio(j: any, e: string): string }, private state: any, private cams: Phaser.Cameras.Scene2D.Camera[]) {
    this.g = scene.add.graphics().setDepth(D);
    const t = (k: string, st: any, ox = 0.5, oy = 0.5) => { this.tx[k] = scene.add.text(0, 0, '', st).setOrigin(ox, oy).setDepth(D + 2).setVisible(false); };
    t('directe', estilText(30, COL.blanc, { strokeThickness: 7 })); t('canal', estilUI(12, COL.blanc)); t('tag', estilText(8, COL.blanc, { strokeThickness: 2 }), 0, 0.5);
    t('nom0', estilText(18, COL.blanc, { strokeThickness: 6 })); t('nom1', estilText(18, COL.blanc, { strokeThickness: 6 })); t('vs', estilText(26, COL.groc, { strokeThickness: 7 }));
    t('cap0', estilUI(12, COL.groc)); t('cap1', estilUI(12, COL.groc)); t('alin', estilUI(12, COL.gris)); t('salta', estilUI(11, COL.gris), 1, 1);
    for (const e of [0, 1]) { t('dor' + e, estilUI(15, COL.groc, { align: 'right', lineSpacing: 6 }), 1, 0); t('jug' + e, estilUI(15, COL.blanc, { lineSpacing: 6 }), 0, 0); }
    t('frase', estilText(11, COL.blanc, { wordWrap: { width: 238 }, lineSpacing: 6 }), 0, 0);
    for (let i = 0; i < 2; i++) this.cares.push(scene.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(D + 1).setVisible(false));
    this.com = scene.add.sprite(41, 629, 'parla_comentarista', 0).setOrigin(0.5, 1).setDepth(D + 2).setVisible(false);
  }

  private amaga(): void { if (!this.visible) return; this.visible = false; this.g.clear(); this.g.setVisible(false); for (const k in this.tx) this.tx[k].setVisible(false); for (const c of this.cares) c.setVisible(false); this.com.setVisible(false); }

  dibuixa(t: number, actiu: boolean): void {
    for (const c of this.cams) c.setVisible(!actiu);   // el visor superior i el marcador tenen càmera pròpia (es dibuixen per sobre de l'escena): s'amaguen mentre dura l'obertura
    if (!actiu) { this.amaga(); return; }
    this.visible = true; const g = this.g; g.setVisible(true); g.clear();
    const eq = this.state.teams, fase = faseObertura(t), nom = (i: number) => String(eq[i].name), R = this.reduit;
    const put = (k: string, s: string, x: number, y: number, o: { a?: number; sc?: number; ang?: number; col?: string } = {}) => {
      const e = this.tx[k].setVisible(true).setText(s).setPosition(x, y).setAlpha(o.a ?? 1).setScale(o.sc ?? 1).setAngle(o.ang ?? 0); if (o.col) e.setColor(o.col); return e;
    };
    const apaga = (...ks: string[]) => { for (const k of ks) this.tx[k].setVisible(false); };
    const col = [colorFonsEquip(eq[0].kit.shirt, PAL.blau), colorFonsEquip(eq[1].kit.shirt)];
    // fons de tota la pantalla: negre de nit amb ratlles diagonals que es mouen (quiets amb moviment reduït)
    g.fillStyle(0x04060f, 1); g.fillRect(0, 0, W, 640);
    const lliscament = R ? 0 : (t * 60) % 60;
    for (let i = -2; i < 9; i++) { const x = i * 60 + lliscament; g.fillStyle(0x101a42, 0.55); g.fillPoints([{ x: x + 20, y: 0 }, { x: x + 40, y: 0 }, { x: x + 40 - 120, y: 352 }, { x: x + 20 - 120, y: 352 }] as any, true); }
    if (fase === 'directe') {
      const p = seg(t, 0, 0.35), e = R ? 1 : rebot(p), sortida = seg(t, OBERTURA.directeFi - 0.25, OBERTURA.directeFi), a = 1 - sortida;
      const cx = W / 2, cy = 168;
      g.fillStyle(0x000000, 0.5 * a); g.fillPoints([{ x: 24 + 10, y: cy - 46 + 5 }, { x: W - 24 + 10, y: cy - 46 + 5 }, { x: W - 24 - 10, y: cy + 46 + 5 }, { x: 24 - 10, y: cy + 46 + 5 }] as any, true);
      g.fillStyle(0xe02a3a, a); g.fillPoints([{ x: 24 + 14 * e, y: cy - 46 * e }, { x: W - 24 + 14 * e, y: cy - 46 * e }, { x: W - 24 - 14 * e, y: cy + 46 * e }, { x: 24 - 14 * e, y: cy + 46 * e }] as any, true);
      g.lineStyle(3, 0xffffff, a); g.lineBetween(24 + 14 * e + 6, cy - 46 * e + 6, W - 24 + 14 * e - 6, cy - 46 * e + 6); g.lineBetween(24 - 14 * e + 6, cy + 46 * e - 6, W - 24 - 14 * e - 6, cy + 46 * e - 6);
      const pul = 0.6 + 0.4 * Math.sin(t * 9);
      g.fillStyle(0xffffff, a * (R ? 1 : pul)); g.fillCircle(66, cy, 11 * e); g.fillStyle(0xe02a3a, a); g.fillCircle(66, cy, 6 * e);
      put('directe', T.obertura.directe, cx + 22, cy, { sc: Math.max(0.01, e), a, ang: -3 });
      franja(g, 40, cy + 62, W - 80, 24, 0x000000, 0.7 * a, 8);
      put('canal', T.obertura.canal, cx, cy + 74, { a: a * seg(t, 0.35, 0.7) });
      apaga('nom0', 'nom1', 'vs', 'cap0', 'cap1', 'alin', 'frase', 'tag', 'dor0', 'jug0', 'dor1', 'jug1'); for (const c of this.cares) c.setVisible(false); this.com.setVisible(false);
    } else {
      const u = t - OBERTURA.directeFi, ent = (d: number) => surt(seg(u, d, d + 0.45)), tensa = tensioCapitans(t), xoc = seg(t, OBERTURA.tensaIni, OBERTURA.tensaIni + 0.35);
      // fons partit en diagonal amb el color de la samarreta de cada equip
      const e0 = ent(0), mig = 188;
      g.fillStyle(barreja(col[0], 0x000000, 0.4), 1); g.fillPoints([{ x: 0, y: 0 }, { x: mig + 14, y: 0 }, { x: mig - 14, y: 352 }, { x: 0, y: 352 }] as any, true);
      g.fillStyle(barreja(col[1], 0x000000, 0.4), 1); g.fillPoints([{ x: mig + 14, y: 0 }, { x: W, y: 0 }, { x: W, y: 352 }, { x: mig - 14, y: 352 }] as any, true);
      g.lineStyle(4, 0xffffff, 1); g.lineBetween(mig + 14, 0, mig - 14, 352);
      // línies de tensió que apareixen quan la cara es torna desafiadora
      if (tensa && !R) { g.lineStyle(3, 0xffffff, 0.16 * (1 - xoc * 0.3)); for (let i = 0; i < 9; i++) { const y = 20 + i * 38 + ((t * 40) % 38); g.lineBetween(0, y, W, y - 30); } }
      const caps = capitans(eq[0], eq[1], (j: any) => this.top.nomExpressio(j, 'decidida'));
      caps[0] = capitaIndicat(eq[0], caps[0]);   // mode història: el capítol pot indicar un altre capità (el braçalet del Pol)
      // bust dels dos capitans: entren pels costats; cara serena i després tensa
      for (const i of [0, 1]) {
        const cp = caps[i], e = ent(i * 0.15), dx = (1 - e) * (i === 0 ? -200 : 200), sac = !R && xoc > 0 && xoc < 1 ? Math.sin(xoc * 40) * 3 * (1 - xoc) : 0;
        const x = BX[i] + dx + sac;
        panellTallat(g, x - 4, BY - 4, BUST + 8, BUST + 8, { accent: i === 0 ? PAL.blau : PAL.roig, cut: 12, alfa: 1, ombra: true, filet: false, dalt: barreja(col[i], 0x000000, 0.2), baix: barreja(col[i], 0x000000, 0.65) });
        const kit = (cp as any).kit || eq[i].kit, k = texturaExpressio(this.scene, this.top.nomExpressio(cp, exprCapita(t)), kit), im = this.cares[i];
        if (k) im.setTexture(k).setPosition(x, BY).setDisplaySize(BUST, BUST).setVisible(true); else im.setVisible(false);
        const cx = BX[i] + BUST / 2 + dx;
        put('nom' + i, nom(i).toUpperCase().slice(0, 14), cx, BY + BUST + 26, { a: e, sc: Math.min(1, 150 / Math.max(150, this.tx['nom' + i].width)) });
        put('cap' + i, T.obertura.capita(String(cp.name)), cx, BY + BUST + 54, { a: e });
      }
      if (xoc > 0 && xoc < 1 && !R) { g.fillStyle(0xffffff, 0.6 * (1 - xoc)); g.fillRect(0, 0, W, 352); }
      // «VS» al centre i etiqueta «EN DIRECTE» fixa a dalt a l'esquerra
      const vs = seg(u, 0.5, 0.85), ev = R ? 1 : rebot(vs);
      put('vs', 'VS', mig, 128, { sc: Math.max(0.01, ev) * 1.2, a: vs > 0 ? 1 : 0 });
      franja(g, 8, 8, 76, 20, 0xe02a3a, 1, 6); g.fillStyle(0xffffff, R ? 1 : 0.6 + 0.4 * Math.sin(t * 9)); g.fillCircle(21, 18, 4);
      put('tag', T.obertura.directe, 30, 18); apaga('directe', 'canal');
      put('salta', T.obertura.salta, W - 8, 346, { a: 0.85 });
      // franja de baix: alineacions curtes
      const aY = 372, a = ent(0.2);
      franja(g, 22, aY, W - 44, 24, 0x000000, 0.65 * a, 8); put('alin', T.obertura.alineacio, W / 2, aY + 12, { a });
      for (const i of [0, 1]) {
        const lin = alineacio(eq[i]), x0 = i === 0 ? 22 : 196;
        g.fillStyle(col[i], a); g.fillRect(x0, aY + 36, 6, lin.length * 24 + 4);
        put('dor' + i, lin.map(l => l.dorsal).join('\n'), x0 + 40, aY + 38, { a }); put('jug' + i, lin.map(l => l.nom).join('\n'), x0 + 50, aY + 38, { a });

      }
      // comentarista: la frase s'escriu lletra a lletra amb el retrat que parla (com a Narrator)
      const fr = this.state.historia ? T.historia.obertura[`cap${this.state.historia.capitol}`] : T.obertura.frase(nom(0), nom(1)), n = lletresVistes(fr, t), cf = Math.min(1, Math.max(0, (t - OBERTURA.fraseIni + 0.3) / 0.3));
      finestra(g, 6, 550, 70, 84); finestra(g, 82, 550, 272, 84);
      const med = this.tx.frase.setText(fr).height, parla = n < fr.length && Math.floor(t * 8) % 2 === 0;
      put('frase', fr.slice(0, n), 96, Math.max(556, 616 - med), { a: cf });
      if (this.scene.textures.exists('pers_comentarista_A')) this.com.setVisible(true).setTexture(`pers_comentarista_${parla && Math.floor(t * 8) % 2 === 0 ? 'B' : 'A'}`).setScale(70 / 640).setPosition(41, 629);   // el comentarista de l'art nou
      else if (this.scene.textures.exists('parla_comentarista')) this.com.setVisible(true).setTexture('parla_comentarista', parla ? 1 + Math.floor(t * 8) % 7 : 0).setScale(70 / 128).setPosition(41, 629);
      if (n > this.ultimLletres && n % 3 === 0) so('text');
      this.ultimLletres = n;
    }
  }
}
