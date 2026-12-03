// Sons sintetitzats amb Web Audio (sense fitxers d'àudio). L'àudio s'inicia amb el primer gest del
// jugador. Els efectes tenen noms semàntics (clic, xoc, gol...) perquè la lògica no sàpiga de sons.
import { audioContext } from '../hook';
import { tune } from '../core/rt';

let ac: AudioContext | null = null, out: GainNode | null = null, mut = false;
let llavor = 2024;
const r = () => { llavor = (llavor * 1664525 + 1013904223) >>> 0; return llavor / 4294967296; }; // atzar cosmètic

/** Inicia (o reprèn) l'àudio; cal cridar-ho des d'un gest del jugador. */
export function iniciaAudio(): void {
  if (!ac) { ac = audioContext(); out = ac.createGain(); out.gain.value = mut ? 0 : tune.volume; out.connect(ac.destination); }
  if (ac.state === 'suspended') void ac.resume();
}
export function silenci(m?: boolean): boolean { mut = m ?? !mut; if (out) out.gain.value = mut ? 0 : tune.volume; return mut; }

function nota(f: number, d: number, tipus: OscillatorType = 'square', vol = 0.2, retard = 0, fins?: number): void {
  if (!ac || !out || mut) return; const t = ac.currentTime + retard, o = ac.createOscillator(), g = ac.createGain();
  o.type = tipus; o.frequency.setValueAtTime(f, t); if (fins) o.frequency.exponentialRampToValueAtTime(fins, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
}
function soroll(d: number, f0: number, f1: number, vol: number, retard = 0): void {
  if (!ac || !out || mut) return; const t = ac.currentTime + retard, n = Math.floor(ac.sampleRate * d);
  const buf = ac.createBuffer(1, n, ac.sampleRate), dat = buf.getChannelData(0); for (let i = 0; i < n; i++) dat[i] = r() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = buf; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 0.9;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(fl).connect(g).connect(out); s.start(t);
}
/**
 * Xiulet d'àrbitre amb pèsol: un to agut (~3 kHz) amb un segon to desafinat que bateja, el trinat del pèsol (modulació d'amplitud ~36 Hz),
 * un fil d'aire (soroll de banda estreta) i un atac i un final naturals. `durada` en segons, `to` multiplica la freqüència (1 = normal).
 */
function xiuletReal(durada: number, retard = 0, to = 1, vol = 0.42): void {
  if (!ac || !out || mut) return; const t = ac.currentTime + retard, fin = t + durada;
  const mestre = ac.createGain(); mestre.connect(out);
  mestre.gain.setValueAtTime(0.0001, t); mestre.gain.exponentialRampToValueAtTime(vol, t + 0.025);                  // atac ràpid
  mestre.gain.setValueAtTime(vol, t + 0.025); mestre.gain.linearRampToValueAtTime(vol * 0.82, fin - 0.12);        // la pressió d'aire baixa una mica
  mestre.gain.exponentialRampToValueAtTime(0.0001, fin);                                                           // final suau
  const am = ac.createGain(); am.gain.value = 0.7; am.connect(mestre);                                               // els tons passen per aquí: s'hi suma el trinat
  const lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 34 + r() * 5; lfoG.gain.value = 0.28; lfo.connect(lfoG).connect(am.gain); lfo.start(t); lfo.stop(fin + 0.05);
  const vib = ac.createOscillator(), vibG = ac.createGain(); vib.frequency.value = 5.5; vibG.gain.value = 22 * to; vib.connect(vibG); vib.start(t); vib.stop(fin + 0.05);   // lleuger vibrat
  for (const [f, tipus, g, mes] of [[2920, 'sine', 0.55, 0], [3120, 'sine', 0.42, 0], [5840, 'sine', 0.07, 0], [6250, 'triangle', 0.05, 0]] as [number, OscillatorType, number, number][]) {
    const o = ac.createOscillator(), og = ac.createGain(); o.type = tipus;
    o.frequency.setValueAtTime(f * to * 0.93 + mes, t); o.frequency.exponentialRampToValueAtTime(f * to, t + 0.07);   // el to puja en començar a bufar
    vibG.connect(o.frequency); og.gain.value = g; o.connect(og).connect(am); o.start(t); o.stop(fin + 0.05);
  }
  const n = Math.floor(ac.sampleRate * (durada + 0.1)), buf = ac.createBuffer(1, n, ac.sampleRate), dat = buf.getChannelData(0); for (let i = 0; i < n; i++) dat[i] = r() * 2 - 1;
  const aire = ac.createBufferSource(); aire.buffer = buf; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 3300 * to; fl.Q.value = 2.2;
  const ag = ac.createGain(); ag.gain.value = 0.16; aire.connect(fl).connect(ag).connect(mestre); aire.start(t);
}
const SONS: Record<string, () => void> = {
  clic: () => nota(660, 0.06, 'square', 0.14), enrere: () => nota(300, 0.08, 'square', 0.14), no: () => nota(110, 0.16, 'sawtooth', 0.16),
  alerta: () => { nota(440, 0.12, 'square', 0.2); nota(880, 0.2, 'square', 0.2, 0.1); soroll(0.3, 300, 3000, 0.25); },
  whoosh: () => soroll(0.26, 300, 3200, 0.22), xoc: () => { soroll(0.2, 1800, 200, 0.5); nota(120, 0.2, 'sine', 0.5, 0, 40); },
  cop: () => { soroll(0.045, 5200, 1800, 0.6); nota(1450, 0.03, 'square', 0.22, 0, 700); nota(210, 0.09, 'triangle', 0.4, 0, 90); soroll(0.22, 2600, 600, 0.18, 0.03); },   // cop sec de la fusta contra la pilota + aire
  /** Cop fort (xut potent o especial): crac sec + cos greu que retruny. */
  copFort: () => { soroll(0.05, 6200, 1500, 0.7); nota(1600, 0.035, 'square', 0.26, 0, 600); nota(140, 0.18, 'triangle', 0.55, 0, 45); nota(70, 0.3, 'sine', 0.5, 0.01, 40); soroll(0.3, 3000, 400, 0.25, 0.03); },
  /** Toc suau (passada): una frecada seca de l'estic sense el cos del xut. */
  copSuau: () => { soroll(0.03, 4200, 2200, 0.32); nota(900, 0.025, 'square', 0.1, 0, 500); nota(260, 0.06, 'triangle', 0.22, 0, 120); },
  /** Entrada: patí i cos que llisquen i xoquen. */
  tacle: () => { soroll(0.28, 2400, 300, 0.4); nota(110, 0.2, 'sine', 0.5, 0.05, 40); soroll(0.08, 1500, 200, 0.5, 0.12); },
  /** Ovació de la graderia: soroll de fons que puja i baixa. */
  ovacio: () => { soroll(1.6, 500, 1900, 0.3); soroll(1.2, 900, 3000, 0.18, 0.2); [0, 0.15, 0.3].forEach(d => nota(1320, 0.12, 'triangle', 0.12, d)); },
  fusta: () => { nota(190, 0.1, 'square', 0.22, 0, 100); soroll(0.08, 900, 300, 0.3); },
  xiulet: () => xiuletReal(0.95),                                                            // sacada: un xiulet llarg i ple
  xiulet_falta: () => xiuletReal(0.6, 0, 1.03),                                             // falta: més sec i una mica més agut
  xiulet_final: () => { xiuletReal(0.28, 0, 1); xiuletReal(0.28, 0.42, 1); xiuletReal(0.9, 0.84, 1); },   // part / final: pip, pip, piiiip
  ding: () => { nota(880, 0.12, 'triangle', 0.25); nota(1320, 0.25, 'triangle', 0.25, 0.08); }, baix: () => nota(220, 0.3, 'sawtooth', 0.2, 0, 90),
  buzzer: () => nota(110, 0.5, 'sawtooth', 0.28), pop: () => nota(700, 0.07, 'sine', 0.2, 0, 1200),
  gol: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.34, 'square', 0.2, i * 0.09)); soroll(1.4, 700, 1500, 0.3); nota(98, 0.8, 'sine', 0.35, 0, 50); },
  parada: () => { soroll(0.12, 600, 150, 0.5); nota(160, 0.12, 'sine', 0.4, 0, 60); },
  estrelles: () => [1200, 1600, 2000].forEach((f, i) => nota(f, 0.14, 'sine', 0.14, i * 0.05)),
  text: () => nota(520 + r() * 60, 0.025, 'square', 0.05), // lletra del narrador
};
/** Reprodueix un efecte pel seu nom. */
export function so(nom: string): void { if (ac && !mut) SONS[nom]?.(); }
