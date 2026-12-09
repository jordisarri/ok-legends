// Sons sintetitzats amb Web Audio (sense fitxers d'àudio): ara només els xiulets de l'àrbitre. L'àudio s'inicia amb el primer gest del
// jugador. Els efectes tenen noms semàntics perquè la lògica no sàpiga de sons.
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
// ---------------------------------------------------------------- efectes d'impacte (sintetitzats, en capes: cos greu + clic + cop de fusta)
/** To amb caiguda de freqüència (bombo / cop sord): `f0` → `f1` en `dur` s. */
function ton(f0: number, f1: number, dur: number, vol: number, tipus: OscillatorType = 'sine', retard = 0): void {
  if (!ac || !out || mut) return; const t = ac.currentTime + retard, o = ac.createOscillator(), g = ac.createGain();
  o.type = tipus; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/** Soroll filtrat (clic de contacte, fregament, vent): `fil` = tipus de filtre, `f` = freqüència (o de `f` a `f2` si n'hi ha), `dur` en s. */
function soroll(dur: number, fil: BiquadFilterType, f: number, vol: number, retard = 0, f2?: number, q = 1): void {
  if (!ac || !out || mut) return; const t = ac.currentTime + retard, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), dat = buf.getChannelData(0);
  for (let i = 0; i < n; i++) dat[i] = r() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = buf; const fl = ac.createBiquadFilter(); fl.type = fil; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(fl).connect(g).connect(out); src.start(t);
}
/** Cop d'estic a la pilota: clic agut + crec de fusta + cos sord; `pes` 0..1.5 en fa més greu i llarg. */
function copEstic(pes: number): void {
  soroll(0.035, 'highpass', 2600, 0.5 + 0.2 * pes); soroll(0.09, 'bandpass', 1500, 0.55, 0, 700, 3);
  ton(180 - 40 * pes, 52, 0.16 + 0.12 * pes, 0.7 + 0.2 * pes); ton(900, 260, 0.07, 0.18, 'triangle');
  if (pes > 0.8) { ton(70, 32, 0.45, 0.8, 'sine', 0.01); soroll(0.35, 'lowpass', 900, 0.3, 0.02, 120); }
}

/**
 * Sons del joc: els xiulets de l'àrbitre i els efectes d'impacte (cops d'estic, entrades, paradetes, sorpresa). Les crides `so('nom')` sense efecte definit aquí no sonen.
 */
const SONS: Record<string, () => void> = {
  xiulet: () => xiuletReal(0.95),                                                            // sacada: un xiulet llarg i ple
  xiulet_falta: () => xiuletReal(0.6, 0, 1.03),                                             // falta: més sec i una mica més agut
  cop: () => copEstic(0.6),                                                                  // xut: clic + crec de fusta + cos sord
  copFort: () => { copEstic(1.3); soroll(0.5, 'bandpass', 3200, 0.22, 0.05, 600, 1.5); },     // xut potent: més greu, amb una ona d'aire que s'allunya
  copSuau: () => copEstic(0.1),                                                              // passada: un toc sec i curt
  xoc: () => { soroll(0.05, 'highpass', 1800, 0.4); ton(130, 45, 0.22, 0.8); },               // disputa / contacte entre jugadors
  tacle: () => { soroll(0.25, 'bandpass', 900, 0.5, 0, 220, 1.2); ton(110, 40, 0.28, 0.8); }, // entrada: fregament i cop
  whoosh: () => soroll(0.28, 'bandpass', 500, 0.3, 0, 3200, 1.4),                            // pilota o jugador que passa a tota velocitat
  sorpresa: () => { ton(520, 1040, 0.09, 0.3, 'square'); ton(780, 1560, 0.12, 0.26, 'square', 0.08); soroll(0.12, 'highpass', 4000, 0.15, 0.02); },   // «!!»: ping ascendent
  parada: () => { ton(170, 60, 0.18, 0.8); soroll(0.08, 'lowpass', 1400, 0.5); },             // el porter o el defensor atrapa la pilota
  ding: () => { ton(880, 880, 0.35, 0.25); ton(1320, 1320, 0.3, 0.18, 'sine', 0.07); },
  baix: () => { ton(220, 110, 0.3, 0.3, 'triangle'); },
  xiulet_final: () => { xiuletReal(0.28, 0, 1); xiuletReal(0.28, 0.42, 1); xiuletReal(0.9, 0.84, 1); },   // part / final: pip, pip, piiiip
};
/** Reprodueix un efecte pel seu nom. */
export function so(nom: string): void { if (ac && !mut) SONS[nom]?.(); }

// ---------------------------------------------------------------- música (sintetitzada, en bucle)
/**
 * Música de fons sintetitzada: baix i arpegi en bucle que canvien segons el moment (`partit` tranquil, `perill` ràpid i tens als últims segons
 * o amb un xut a punt, `gol` fanfàrria curta). El volum és `musica_volum` (0 la desactiva) i la tecla M la silencia amb la resta de sons.
 */
type Escena = 'partit' | 'perill' | 'gol';
let musica: { escena: Escena; pas: number; prox: number } | null = null;
const NOTES: Record<Escena, { bpm: number; arp: number[]; baix: number[] }> = {
  partit: { bpm: 104, arp: [0, 7, 12, 7, 3, 10, 15, 10], baix: [0, 0, 5, 3] },
  perill: { bpm: 142, arp: [0, 3, 7, 3, 0, 3, 8, 3], baix: [0, 0, -2, -2] },
  gol:    { bpm: 132, arp: [0, 4, 7, 12, 7, 12, 16, 19], baix: [0, 5, 7, 12] },
};
const freq = (semis: number, base = 196): number => base * Math.pow(2, semis / 12);
function nota(f: number, t: number, dur: number, tipus: OscillatorType, vol: number): void {
  if (!ac || !out) return;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tipus; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/** Canvia l'escena musical (`null` l'atura). Cal cridar-ho cada fotograma amb l'escena actual: només reinicia el bucle si canvia. */
export function musicaEscena(escena: Escena | null): void {
  if (!escena || tune.musica_volum <= 0) { musica = null; return; }
  if (!musica || musica.escena !== escena) musica = { escena, pas: 0, prox: ac ? ac.currentTime + 0.05 : 0 };
}
/** Programa les notes que toquen (cridar a cada fotograma): fa sonar un pas de 8è cada cop que passa el seu moment, amb un petit marge d'antelació. */
export function musicaPas(): void {
  if (!ac || !out || mut || !musica) return;
  const m = musica, P = NOTES[m.escena], dur = 60 / P.bpm / 2, v = tune.musica_volum * 0.05;
  while (m.prox < ac.currentTime + 0.25) {
    const i = m.pas % P.arp.length, b = P.baix[Math.floor(m.pas / 4) % P.baix.length];
    nota(freq(P.arp[i] + b, 392), m.prox, dur * 0.9, 'triangle', v);
    if (i % 4 === 0) nota(freq(b, 98), m.prox, dur * 3.6, 'sine', v * 2.2);
    m.prox += dur; m.pas++;
  }
}
