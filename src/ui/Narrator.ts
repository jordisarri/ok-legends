// Narrador estil Captain Tsubasa: un locutor animat en una finestra a la part de baix, amb el text
// que apareix lletra a lletra. NO hi ha bombolles de text sobre l'afició. A sobre, la targeta
// d'atac contra defensa amb les xifres del duel.
import * as Phaser from 'phaser';
import { COL, estilText, finestra, barra, rebot, seg } from './Estil';
import { state } from '../core/rt';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { spriteNarrador } from './VectorArt';
import { TEX } from './VectorArt';
import { so } from './Sfx';

export class Narrator {
  private g: Phaser.GameObjects.Graphics;
  private tx: Phaser.GameObjects.Text;
  private ressum: Phaser.GameObjects.Text[] = [];
  private spr: Phaser.GameObjects.Sprite;
  private nom: Phaser.GameObjects.Text;
  private visible = false;
  private ultimLletres = 0;

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.tx = scene.add.text(150, 474, '', estilText(8, COL.blanc, { wordWrap: { width: 196 }, lineSpacing: 4 })).setDepth(90);
    this.spr = scene.add.sprite(70, 600, spriteNarrador(scene, false), 0).setOrigin(0.5, 1).setScale(3.2 / TEX).setDepth(90);
    this.nom = scene.add.text(10, 618, T.narrador, estilText(8, COL.groc)).setDepth(95);
    this.ressum = [0, 1, 2, 3, 4, 5, 6].map(() => scene.add.text(0, 0, '', estilText(8, COL.blanc)).setDepth(90));
    this.mostra(false);
  }
  mostra(v: boolean): void { this.visible = v; this.g.setVisible(v); this.tx.setVisible(v); this.spr.setVisible(v); this.nom.setVisible(v); this.ressum.forEach(t => t.setVisible(v)); }

  /** Frases del narrador segons la jugada i el moment de la cinemàtica. */
  private frases(c: any): { t0: number; s: string }[] {
    if (c.kind === 'goal') return [{ t0: 0.05, s: T.narra.gol(c.scorer ? c.scorer.name : '', state.teams[c.team].name) }];
    if (c.kind === 'banner') return [{ t0: 0.05, s: typeof T.banner[c.clau].s === 'function' ? T.banner[c.clau].s(state.score[0], state.score[1], state.teams[0].name, state.teams[1].name) : T.banner[c.clau].s }];
    const d = c.d, A = ACT[d.atkAct], D = d.defAct ? ACT[d.defAct] : null;
    const f = [{ t0: 0.05, s: T.atkLine(d.att.name, A.name) }];
    if (D && d.def) f.push({ t0: 0.7, s: T.defLine(d.def.name, D.name) });
    f.push({ t0: 1.9, s: T.narra.resultat[d.clauRes] ? T.narra.resultat[d.clauRes](d.att.name, d.def ? d.def.name : '') : (T.res[d.clauRes] || '') });
    return f;
  }

  dibuixa(c: any): void {
    if (!c) { if (this.visible) this.mostra(false); return; }
    if (!this.visible) this.mostra(true);
    const g = this.g; g.clear(); const t = c.t, d = c.d;
    // targeta d'atac contra defensa (només a duels)
    if (d) {
      finestra(g, 4, 356, 352, 92, 0xff5470);
      const A = ACT[d.atkAct], D = d.defAct ? ACT[d.defAct] : null;
      this.ressum[0].setText(`${T.atac}: ${d.att.name}`.toUpperCase().slice(0, 22)).setPosition(12, 366).setColor(COL.roig);
      this.ressum[1].setText(A.name.slice(0, 26)).setPosition(12, 380).setColor(COL.blanc);
      this.ressum[2].setText(D && d.def ? `${d.def.keeper ? T.porter : T.defensa}: ${d.def.name}`.toUpperCase().slice(0, 22) : '').setPosition(190, 366).setColor(COL.blau);
      this.ressum[3].setText(D ? D.name.slice(0, 22) : '').setPosition(190, 380).setColor(COL.blanc);
      if (t > 1.25) {
        const k = seg(t, 1.25, 1.6), va = Math.round(d.vatk * k), vd = Math.round(d.vdef * k);
        barra(g, 12, 404, 150, 10, Math.min(1, d.vatk / 140) * k); if (D) barra(g, 190, 404, 150, 10, Math.min(1, d.vdef / 140) * k);
        this.ressum[4].setText(String(va)).setPosition(12, 424).setColor(COL.groc).setScale(1 + 0.2 * (1 - k)); this.ressum[5].setText(D ? String(vd) : '').setPosition(190, 424).setColor(COL.groc);
        this.ressum[6].setText(T.contra).setPosition(116, 424).setColor(COL.gris);
      } else { this.ressum[4].setText(''); this.ressum[5].setText(''); this.ressum[6].setText(''); }
    } else this.ressum.forEach(r => r.setText(''));
    // finestra del narrador
    finestra(g, 4, d ? 456 : 356, 132, d ? 180 : 280, 0xffe14a); finestra(g, 140, d ? 456 : 356, 216, d ? 180 : 280, 0xffffff);
    const y0 = d ? 456 : 356, alt = d ? 180 : 280;
    this.spr.setPosition(70, y0 + alt - 24); this.nom.setPosition(12, y0 + alt - 18);
    const fr = this.frases(c); let cur = fr[0]; for (const x of fr) if (t >= x.t0) cur = x;
    const n = Math.max(0, Math.floor((t - cur.t0) * 36)), txt = cur.s.slice(0, n);
    this.tx.setText(txt).setPosition(150, y0 + 12).setWordWrapWidth(196);
    const parlant = n < cur.s.length;
    this.spr.setTexture(spriteNarrador(this.scene, parlant && Math.floor(state.t * 8) % 2 === 0));
    const lletres = txt.length; if (lletres > this.ultimLletres && lletres % 2 === 0) so('text'); this.ultimLletres = c.t < 0.2 ? 0 : lletres;
  }
}
