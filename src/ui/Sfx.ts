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
const SONS: Record<string, () => void> = {
  clic: () => nota(660, 0.06, 'square', 0.14), enrere: () => nota(300, 0.08, 'square', 0.14), no: () => nota(110, 0.16, 'sawtooth', 0.16),
  alerta: () => { nota(440, 0.12, 'square', 0.2); nota(880, 0.2, 'square', 0.2, 0.1); soroll(0.3, 300, 3000, 0.25); },
  whoosh: () => soroll(0.26, 300, 3200, 0.22), xoc: () => { soroll(0.2, 1800, 200, 0.5); nota(120, 0.2, 'sine', 0.5, 0, 40); },
  fusta: () => { nota(190, 0.1, 'square', 0.22, 0, 100); soroll(0.08, 900, 300, 0.3); },
  xiulet: () => { nota(2300, 0.28, 'sine', 0.22, 0, 2500); nota(2600, 0.22, 'sine', 0.2, 0.12, 2300); },
  ding: () => { nota(880, 0.12, 'triangle', 0.25); nota(1320, 0.25, 'triangle', 0.25, 0.08); }, baix: () => nota(220, 0.3, 'sawtooth', 0.2, 0, 90),
  buzzer: () => nota(110, 0.5, 'sawtooth', 0.28), pop: () => nota(700, 0.07, 'sine', 0.2, 0, 1200),
  gol: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.34, 'square', 0.2, i * 0.09)); soroll(1.4, 700, 1500, 0.3); nota(98, 0.8, 'sine', 0.35, 0, 50); },
  parada: () => { soroll(0.12, 600, 150, 0.5); nota(160, 0.12, 'sine', 0.4, 0, 60); },
  estrelles: () => [1200, 1600, 2000].forEach((f, i) => nota(f, 0.14, 'sine', 0.14, i * 0.05)),
  text: () => nota(520 + r() * 60, 0.025, 'square', 0.05), // lletra del narrador
};
/** Reprodueix un efecte pel seu nom. */
export function so(nom: string): void { if (ac && !mut) SONS[nom]?.(); }
