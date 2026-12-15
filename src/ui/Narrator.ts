// Narrador estil Captain Tsubasa: un locutor animat en una finestra a la part de baix, amb la frase en
// lletra gran que s'escriu lletra a lletra. L'acció NO avança sola: cada frase espera un clic del
// jugador (el primer clic completa el text, el segon passa a la frase següent). Sense bombolles sobre
// l'afició i sense xifres: només el que cal per entendre què passa.
import * as Phaser from 'phaser';
import { COL, MARGE, BAIX_Y, estilText, INTERLINIA, finestra, seg } from './Estil';
import { state, tune } from '../core/rt';
import { T } from '../i18n/ca';
import { spriteNarrador, spriteArbitre, TEX, type Emocio } from './VectorArt';
import { ACT } from '../data/accions';
import { so } from './Sfx';
import { guio, guioEmocions } from './Guio';
import { frase as fraseCom, contextJugada } from './Frases';
import { beatPla, finalAuto } from '../core/Beats';
import { TSUBASA } from '../look';

export class Narrator {
  private g: Phaser.GameObjects.Graphics;
  private tx: Phaser.GameObjects.Text;
  private marca: Phaser.GameObjects.Text;
  private spr: Phaser.GameObjects.Sprite;
  private visible = false;
  private entra = 1;   // 0..1: entrada suau (fosa) dels quadres del narrador
  private ultimLletres = 0;
  private med: Phaser.GameObjects.Text;                                     // mesura l'alçada de la frase sencera perquè el text s'ancori a baix

  constructor(private scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(80);
    this.tx = scene.add.text(138, 376, '', estilText(13, COL.blanc, { wordWrap: { width: 200 }, lineSpacing: INTERLINIA })).setDepth(90);
    this.med = scene.add.text(138, 0, '', estilText(13, COL.blanc, { wordWrap: { width: 200 }, lineSpacing: INTERLINIA })).setVisible(false);
    this.marca = scene.add.text(0, 0, '', estilText(7, COL.groc)).setVisible(false);   // sense missatges «toca per continuar»: el joc avança sol
    this.spr = scene.add.sprite(62, 624, spriteNarrador(scene, false), 0).setOrigin(0.5, 1).setScale(3.4 / TEX).setDepth(90);
    this.mostra(false);
  }
  mostra(v: boolean): void { if (v && !this.visible) this.entra = 0; this.visible = v; this.g.setVisible(v); this.tx.setVisible(v); this.spr.setVisible(v); this.marca.setVisible(v); }

  /** Frase del beat actual de la jugada (o del gol / bàner). */
  private frase(c: any): string {
    if (c.d) { const g = guio(c.d); return g[Math.min(g.length - 1, c.beat)]; }
    if (c.kind === 'goal') return c.frase ??= fraseCom('golMarcador', { ...contextJugada({ att: c.scorer }, c.team), a: c.scorer ? c.scorer.name : '' });   // una sola vegada per gol: el marcador ja és el nou
    if (c.clau === 'descans' || c.clau === 'final') return c.frase ??= fraseCom(c.clau, contextJugada({ att: state.teams[0].players[0] }, 0));
    const x = T.banner[c.clau].s; return typeof x === 'function' ? (x as any)(state.score[0], state.score[1], state.teams[0].name, state.teams[1].name, c.jug?.name) : x;
  }

  /** L'àrbitre només surt en un quadre (com el comentarista) quan xiula: l'inici de la sacada o una falta. Mai a la pista. */
  private arbitreParla(c: any): boolean { return !!c.d && ((c.kind === 'sacada' && c.beat === 0) || (!!c.d.foul && c.beat === c.nBeats - 1)); }

  /** Expressió del locutor segons el moment: eufòric en gol o aturada, tens en lliure directe/penal/últims segons, sorprès en xuts especials, rebots o a la 9a falta. */
  private emocio(c: any): Emocio {
    const d = c.d, ultim = !!d && c.beat >= c.nBeats - 1;
    if (c.kind === 'goal') return 'euforic';
    if (c.clau === 'penal' || c.clau === 'lliure' || state.golden || (state.mode !== 'PATINATGE' && state.clock <= 10)) return 'tens';
    if (!d) return 'neutre';
    const eb = guioEmocions(d)[Math.min(c.beat, c.nBeats - 1)];   // l'expressió que porta la frase del guió (sorpresa, tensió, eufòria)
    if (eb) return eb;
    if (ultim && (d.res === 'goal' || d.res === 'save')) return 'euforic';
    if (d.penal || d.free || d.especialTipus) return 'tens';
    const A = ACT[d.atkAct];
    if ((A && A.sig && c.beat >= 1) || (ultim && (d.res === 'rebound' || d.pal)) || (d.foul && state.teams[d.def.team].fouls === 9)) return 'sorpres';
    return 'neutre';
  }

  dibuixa(c: any): void {
    if (!c || c.kind === 'bully') { if (this.visible) this.mostra(false); return; }   // al minijoc del bully el narrador calla: el botó ocupa el seu lloc
    if (!this.visible) this.mostra(true);
    const g = this.g; g.clear();
    const arb = this.arbitreParla(c);                                              // quan xiula, el retrat és el de l'àrbitre
    if (TSUBASA) { finestra(g, 6, 534, 70, 100); finestra(g, 82, 534, 272, 100); this.spr.setPosition(41, 629).setScale(2.0 / TEX); this.tx.setX(96); this.tx.setWordWrapWidth(238); this.med.setWordWrapWidth(238);  }
    else { finestra(g, 6, BAIX_Y, 112, 246, arb ? 0xffffff : 0xffe14a); finestra(g, 122, BAIX_Y, 232, 246, 0xffffff); }   // quadres a 6 px de les vores; el text, a MARGE
    const s = this.frase(c), temps = c.d ? c.bt : c.t;
    const pl = c.d ? beatPla(c.kind, c.beat, finalAuto(c), c.d) : null, auto = !!pl && pl.auto;
    // pilota en vol: el beat avança sol, així que la frase s'escriu sencera dins del 70% de la seva durada
    const n = Math.min(s.length, auto ? Math.ceil(s.length * seg(temps, 0, pl!.dur * 0.7)) : (c.d && c.forcaText ? s.length : Math.floor(temps * tune.cps))), complet = n >= s.length;
    if (c.d) c.complet = complet; // el nucli sap si el clic ha de completar el text o passar de frase
    this.med.setText(s); this.tx.setText(s.slice(0, n)).setY(TSUBASA ? Math.max(540, 624 - this.med.height) : Math.max(BAIX_Y + 14, 596 - this.med.height));   // la frase queda a la part de baix del quadre
    const parla = !complet && Math.floor(state.t * 8) % 2 === 0;
    const clauPng = arb ? 'parla_arbitre' : 'parla_comentarista';
    if (arb && this.scene.textures.exists('arbitre_xiula_a')) { this.spr.setTexture('arbitre_xiula_a'); this.spr.setScale((TSUBASA ? 70 : 108) / 640); if (!TSUBASA) this.spr.setPosition(62, 624); }   // l'àrbitre xiula amb la mà alçada
    else if (!arb && this.scene.textures.exists('pers_comentarista_A')) {   // el comentarista de l'art nou: boca tancada, parlant (alterna) o cridant si està eufòric
      const lletra = parla ? (this.emocio(c) === 'euforic' ? 'C' : 'B') : 'A';
      this.spr.setTexture(`pers_comentarista_${lletra}`); this.spr.setScale((TSUBASA ? 70 : 108) / 640); if (!TSUBASA) this.spr.setPosition(62, 624);
    }
    else if (this.scene.textures.exists(clauPng)) { this.spr.setTexture(clauPng, parla || (arb && complet) ? 1 + Math.floor(state.t * 8) % 7 : 0); this.spr.setScale((TSUBASA ? 70 : 108) / 128); if (!TSUBASA) this.spr.setPosition(62, 624); }   // retrat manga amb animació de parlar
    else this.spr.setTexture(arb ? spriteArbitre(this.scene, parla || complet) : spriteNarrador(this.scene, parla, this.emocio(c)));
    this.marca.setVisible(false);
    this.entra = Math.min(1, this.entra + 0.1); this.g.setAlpha(this.entra); this.tx.setAlpha(this.entra); this.spr.setAlpha(this.entra);
    if (n > this.ultimLletres && n % 3 === 0) so('text');
    this.ultimLletres = temps < 0.1 ? 0 : n;
  }
}
