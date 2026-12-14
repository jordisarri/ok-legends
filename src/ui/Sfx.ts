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
/**
 * Els únics sons del joc són els xiulets de l'àrbitre (la resta d'efectes sintetitzats —clics, cops, ovació, gol, narrador…— es van treure: no agradaven).
 * Les crides `so('cop')`, etc. de la resta del codi es mantenen i no sonen; per tornar a posar un so n'hi ha prou amb afegir-lo aquí.
 */
const SONS: Record<string, () => void> = {
  xiulet: () => xiuletReal(0.95),                                                            // sacada: un xiulet llarg i ple
  xiulet_falta: () => xiuletReal(0.6, 0, 1.03),                                             // falta: més sec i una mica més agut
  xiulet_final: () => { xiuletReal(0.28, 0, 1); xiuletReal(0.28, 0.42, 1); xiuletReal(0.9, 0.84, 1); },   // part / final: pip, pip, piiiip
};
/** Reprodueix un efecte pel seu nom. */
export function so(nom: string): void { if (ac && !mut) SONS[nom]?.(); }

// ---------------------------------------------------------------- música (sintetitzada, en bucle)
/**
 * Música de fons sintetitzada: baix i arpegi en bucle que canvien segons el moment (`partit` tranquil, `perill` ràpid i tens als últims segons
 * o amb un xut a punt, `gol` fanfàrria curta). El volum és `musica_volum` (0 la desactiva) i la tecla M la silencia amb la resta de sons.
 */
type Escena = 'partit' | 'perill' | 'gol' | 'calma' | 'misteri' | 'tensio' | 'emocio';   // les quatre últimes: escenes del mode història
let musica: { escena: Escena; pas: number; prox: number } | null = null;
const NOTES: Record<Escena, { bpm: number; arp: number[]; baix: number[] }> = {
  partit: { bpm: 104, arp: [0, 7, 12, 7, 3, 10, 15, 10], baix: [0, 0, 5, 3] },
  perill: { bpm: 142, arp: [0, 3, 7, 3, 0, 3, 8, 3], baix: [0, 0, -2, -2] },
  gol:    { bpm: 132, arp: [0, 4, 7, 12, 7, 12, 16, 19], baix: [0, 5, 7, 12] },
  calma:   { bpm: 84, arp: [0, 4, 7, 4, 2, 7, 11, 7], baix: [0, 0, 7, 5] },
  misteri: { bpm: 72, arp: [0, 3, 6, 3, 0, 3, 7, 10], baix: [0, 0, -4, -2] },
  tensio:  { bpm: 120, arp: [0, 1, 7, 1, 0, 3, 8, 3], baix: [0, 0, -1, -1] },
  emocio:  { bpm: 76, arp: [0, 7, 12, 16, 12, 7, 9, 14], baix: [0, 9, 5, 7] },
};
const freq = (semis: number, base = 196): number => base * Math.pow(2, semis / 12);
function nota(f: number, t: number, dur: number, tipus: OscillatorType, vol: number): void {
  if (!ac || !out) return;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tipus; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/** Canvia l'escena musical (`null` l'atura). Cal cridar-ho cada fotograma amb l'escena actual: només reinicia el bucle si canvia. */
export type EscenaMusical = Escena;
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
