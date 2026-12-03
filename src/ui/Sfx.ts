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
