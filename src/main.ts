// Entrada del joc: configura Phaser (360 x 640 vertical, pixel art, es reescala sencera) i instal·la
// el ganxo window.game que fan servir les comprovacions. La lògica és a src/core, el dibuix a src/ui
// i les escenes a src/scenes. Phaser porta el seu propi bucle; amb ?manual=1 dorm i només
// window.game.step() el mou, un fotograma exacte cada vegada.
// tipografia «tanca del pavelló»: Dela Gothic One (títols i rètols) i Zen Kurenaido (text). Només el fitxer «latin», que ja porta tot el
// català (à, ç, ï, l·l): els CSS de fontsource no marquen unicode-range i, amb el «latin-ext» també carregat, alguns navegadors de mòbil
// pintaven el llenç amb aquest fitxer (sense a-z) i queien a la lletra del sistema.
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/zen-kurenaido/latin-400.css';
import * as Phaser from 'phaser';
import { clock, install, manual, params } from './hook';
import { state } from './core/rt';
import { down, hit, enganxaTeclat } from './input';
import { escena } from './escena';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { EquipsScene } from './scenes/EquipsScene';
import { JugadorsScene } from './scenes/JugadorsScene';
import { FiguresScene } from './scenes/FiguresScene';
import { MatchScene, STEP } from './scenes/MatchScene';
import { HistoriaScene } from './scenes/HistoriaScene';
import { EscenaScene } from './scenes/EscenaScene';
import { CreditsScene } from './scenes/CreditsScene';
import { W, H, Z } from './ui/Estil';

enganxaTeclat();

function hasWebGL(): boolean {
  const c = document.createElement('canvas');
  return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
}

const game = new Phaser.Game({
  type: hasWebGL() ? Phaser.WEBGL : Phaser.CANVAS,
  canvas: document.querySelector<HTMLCanvasElement>('#game')!,
  width: W * Z, height: H * Z, backgroundColor: '#000000',
  // maxTextures 1: amb diverses textures per lot, Phaser 4 (WebGL) talla els sprites en triangles quan la càmera d'una cinemàtica gira
  // (cada jugador/pose i cada text és una textura pròpia). Una textura per lot ho evita; amb tan pocs sprites el cost és negligible.
  render: { maxTextures: 1 }, antialias: true, roundPixels: false, // gràfics vectorials suaus, renderitzats al doble de la mida lògica
  scale: { parent: 'joc', mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, // centrat dins la part visible (100svh): mateix negre a dalt i a baix
  input: { keyboard: false },
  audio: { noAudio: true }, // el so és Web Audio sintetitzat (ui/Sfx.ts)
  banner: false,
  scene: [BootScene, TitleScene, EquipsScene, JugadorsScene, MatchScene, FiguresScene, HistoriaScene, EscenaScene, CreditsScene],
});

// window.game.step(): un fotograma de Phaser amb el temps avançat exactament un pas.
let phaserTime = 0, ultimFotograma = clock.now();
// El ganxo només existeix en desenvolupament o amb ?manual=1 (comprovacions); el jugador final no el té.
if (import.meta.env.DEV || manual) install({
  get scene() { return escena.nom; },
  get state() { return state; },
  press(code: string) { hit.add(code); },
  hold(code: string, on: boolean) { if (on) down.add(code); else down.delete(code); },
  step(n = 1) { for (let i = 0; i < n; i++) { phaserTime += STEP * 1000; game.step(phaserTime, STEP * 1000); } },
});
game.events.on('step', () => { ultimFotograma = clock.now(); });
// Si una tipografia arriba després de crear els textos (xarxa lenta al mòbil), es tornen a pintar amb la lletra bona en lloc de quedar-se amb la de reserva.
(document as any).fonts?.addEventListener?.('loadingdone', () => {
  for (const sc of game.scene.getScenes(false)) for (const o of sc.children?.list ?? []) if (o instanceof Phaser.GameObjects.Text) o.updateText();
});
// Un navegador sense capçalera amb poc temps executa temporitzadors però gairebé cap fotograma:
// un temporitzador mou un fotograma de Phaser si fa 100 ms que no n'ha vingut cap en una pàgina visible.
if (!manual) setInterval(() => {
  const ara = clock.now();
  if (game.isBooted && document.visibilityState === 'visible' && ara - ultimFotograma > 0.1) game.step(ara * 1000, (ara - ultimFotograma) * 1000);
}, 50);
void params;
