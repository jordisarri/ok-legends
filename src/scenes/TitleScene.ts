// Títol: dos jugadors cara a cara, nom de l'equip editable (per defecte HC Alpicat), equipació
// titular o suplent i botó per començar. Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, finestra, rebot, seg, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { PALETA_EQUIP } from '../data/equipament';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { PanelSlot } from '../ui/PanelSlot';
import { so } from '../ui/Sfx';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';

const BTN_INI = { x: 50, y: 580, w: 260, h: 36 };
/** Tres files de mostres de color (samarreta, pantalons, mitgetes): 8 mostres de 30 x 26 px, dins la zona segura. */
const PARTS = ['shirt', 'shorts', 'sock', 'keeper'] as const;
const MOSTRA = { w: 30, h: 24, gap: 8 }, FILA_Y = [410, 456, 502, 548], X0 = (W - (PALETA_EQUIP.length * 30 + (PALETA_EQUIP.length - 1) * 8)) / 2;
const mostraRect = (fila: number, i: number) => ({ x: X0 + i * (MOSTRA.w + MOSTRA.gap), y: FILA_Y[fila], w: MOSTRA.w, h: MOSTRA.h });
/** Desa/recupera el nom i els colors (si el navegador ho permet). */
const CLAU = 'okl_equip';
function recupera(): void { try { const d = JSON.parse(localStorage.getItem(CLAU) || 'null'); if (d) { if (typeof d.name === 'string') OPCIONS.name = d.name; for (const k of PARTS) if (PALETA_EQUIP.includes(d.colors?.[k])) OPCIONS.colors[k] = d.colors[k]; } } catch { /* sense memòria: valors per defecte */ } }
function desa(): void { try { localStorage.setItem(CLAU, JSON.stringify({ name: OPCIONS.name, colors: OPCIONS.colors })); } catch { /* sense memòria */ } }
const dins = (b: any, p: { x: number; y: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

export class TitleScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private t = 0;
  private tit?: Phaser.GameObjects.Text;
  private logo?: Phaser.GameObjects.Image;
  private fons!: Phaser.GameObjects.TileSprite;
  private jug: Phaser.GameObjects.Sprite[] = [];
  private input_!: HTMLInputElement;
  private premut: Record<string, number> = {};
  constructor() { super('title'); }

  create(): void {
    escena.nom = 'title'; this.t = 0; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    recupera(); nouPartit(); // l'estat existeix des del títol (les comprovacions el llegeixen)
    this.cameras.main.setBackgroundColor(0x05060f);
    this.fons = this.add.tileSprite(0, 0, W, 130, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.add.tileSprite(0, 130, W, 56, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 186, W, 144, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    const a = state.teams[0].players[2], b = state.teams[1].players[1];
    this.jug = [
      this.add.sprite(110, 322, spriteJugador(this, a, state.teams[0].kit, 'idle')),
      this.add.sprite(255, 322, spriteJugador(this, b, state.teams[1].kit, 'defensa')).setFlipX(true),
    ];
    this.ajustaJugadors(a, b);
    this.add.rectangle(0, 330, W, H - 330, 0x070a24).setOrigin(0).setDepth(-1).setVisible(false);
    this.g = this.add.graphics();
    // logo del joc (substitueix el títol i el subtítol en text)
    if (this.textures.exists('png_fons_logo')) { const l = this.add.image(W / 2, 96, 'png_fons_logo'); l.setScale(250 / l.width); this.logo = l; }
    else this.tit = this.add.text(W / 2, 64, T.title, estilText(16, COL.groc, { strokeThickness: 7 })).setOrigin(0.5).setScale(1.5);
    this.add.text(W / 2, 344, T.teamName.toUpperCase(), estilText(8, COL.blau)).setOrigin(0.5);
    PARTS.forEach((k, f) => this.add.text(W / 2, FILA_Y[f] - 9, T.kitPart[k], estilText(8, COL.blau)).setOrigin(0.5));
    this.add.text(W / 2, BTN_INI.y + BTN_INI.h / 2, T.start, estilText(8, COL.blanc)).setOrigin(0.5);
    this.input_ = document.getElementById('nomEquip') as HTMLInputElement; this.input_.style.display = 'block'; this.input_.value = OPCIONS.name === T.nomPerDefecte ? '' : OPCIONS.name;
    enganxaPunter(this);
  }
  /** Origen i escala dels dos jugadors de la portada segons la textura (PNG o vector). */
  private ajustaJugadors(a: any, b: any): void {
    ajustaSprite(this, this.jug[0], spriteJugador(this, a, state.teams[0].kit, 'idle'), 3.4, TEX); ajustaSprite(this, this.jug[1], spriteJugador(this, b, state.teams[1].kit, 'defensa'), 3.4, TEX);
  }
  /** Torna a muntar l'equip amb els colors triats i actualitza els dos jugadors de la portada. */
  private refrescaEquip(): void {
    desa(); nouPartit();
    const a = state.teams[0].players[2], b = state.teams[1].players[1];
    this.jug[0].setTexture(spriteJugador(this, a, state.teams[0].kit, 'idle')); this.jug[1].setTexture(spriteJugador(this, b, state.teams[1].kit, 'defensa')); this.ajustaJugadors(a, b);
  }
  private comenca(): void {
    OPCIONS.name = this.input_.value.trim() || T.nomPerDefecte; desa(); this.input_.style.display = 'none'; this.input_.blur();
    nouPartit(); so('xiulet'); hit.clear(); taps.length = 0; this.scene.start('match');
  }
  update(_t: number, dtMs: number): void {
    const dt = dtMs / 1000; this.t += dt; 
    for (const k in this.premut) this.premut[k] = Math.max(0, this.premut[k] - dt * 6);
    while (taps.length) {
      const p = taps.shift()!;
      const tria = PARTS.findIndex((_, f) => PALETA_EQUIP.some((_c, i) => dins(mostraRect(f, i), p)));
      if (tria >= 0) { const i = PALETA_EQUIP.findIndex((_c, j) => dins(mostraRect(tria, j), p)); OPCIONS.colors[PARTS[tria]] = PALETA_EQUIP[i]; this.refrescaEquip(); so('clic'); }
      else if (dins(BTN_INI, p)) { this.premut.ini = 1; this.comenca(); return; }
    }
    if (pressed('Enter')) { this.comenca(); return; }
    
     hit.clear();
    const g = this.g; g.clear();
    { const dy = (this.premut.ini || 0) > 0.4 ? 1 : 0; finestra(g, BTN_INI.x, BTN_INI.y + dy, BTN_INI.w, BTN_INI.h, Math.floor(this.t * 5) % 2 ? 0xffe14a : 0xff5470); }
    // mostres de color: la triada té un contorn blanc gruixut
    PARTS.forEach((part, f) => PALETA_EQUIP.forEach((col, i) => {
      const r = mostraRect(f, i), triat = OPCIONS.colors[part] === col;
      g.fillStyle(0x000000, 0.5); g.fillRoundedRect(r.x, r.y + 2, r.w, r.h, 6);
      g.fillStyle(parseInt(col.slice(1), 16), 1); g.fillRoundedRect(r.x, r.y, r.w, r.h, 6);
      g.lineStyle(triat ? 4 : 1.5, triat ? 0xffffff : 0x000000, triat ? 1 : 0.55); g.strokeRoundedRect(r.x, r.y, r.w, r.h, 6);
    }));
    // el camp del nom és un <input> HTML damunt del llenç
    const r = this.game.canvas.getBoundingClientRect(), k = r.width / W;
    Object.assign(this.input_.style, { display: 'block', left: `${r.left + 70 * k}px`, top: `${r.top + 354 * k}px`, width: `${220 * k}px`, height: `${30 * k}px`, fontSize: `${14 * k}px`, fontFamily: 'Rajdhani', fontWeight: '700' });
  }
}
