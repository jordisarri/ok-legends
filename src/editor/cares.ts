// Editor de cares (eina de desenvolupament): s'obre a http://localhost:5173/cares.html amb `npm run dev`.
// Permet modelar els 10 tipus de cabells i els 4 de barba (sliders), triar-ne el color, assignar-los als jugadors de l'Alpicat
// i veure el resultat sobre els cossos del joc. «Desa» escriu data/cares.json (el joc el llegeix); si no es pot desar, «Descarrega».
import dades from '../../data/cares.json';
import { TEAMS } from '../data/equips';
import { dibuixaCap, posaCap, type Aspecte, type Cabell, type Barba, type Vista } from '../ui/CapsVector';

type Dades = { cabells: Cabell[]; barbes: Barba[]; colors: string[]; jugadors: Record<string, { cabell: number; barba: number; color: number }> };
const D: Dades = JSON.parse(JSON.stringify(dades));
const jugadors = TEAMS.alpicat.players.filter((p: any) => p.role !== 'PORTER').map((p: any) => p.name as string);
let sel = jugadors[0], tipusCab = 0, tipusBar = 0;
const rnd = (n: number): number => Math.floor(Math.random() * n);
const aleatori = (): { cabell: number; barba: number; color: number } => ({ cabell: rnd(D.cabells.length), barba: rnd(D.barbes.length), color: rnd(D.colors.length) });
for (const n of jugadors) if (!D.jugadors[n]) D.jugadors[n] = aleatori();
const aspecte = (n: string): Aspecte => { const j = D.jugadors[n]; return { cabell: D.cabells[j.cabell], barba: D.barbes[j.barba], color: D.colors[j.color] }; };

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const POSES = ['idle', 'patinac_03', 'patina_cam_00', 'esquena', 'xut_pala_carrega', 'anim_xut_front_04', 'defensa', 'celebra'];
const imatges: Record<string, HTMLImageElement> = {};
const URLS = import.meta.glob('../../assets/art/manga/cos/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
for (const [c, u] of Object.entries(URLS)) { const i = new Image(); i.onload = () => dibuixa(); i.src = u; imatges[(c.split('/').pop() as string).replace('.png', '').replace('sc_', '')] = i; }

function dibuixa(): void {
  const a = aspecte(sel);
  (['tq', 'front', 'esq'] as Vista[]).forEach(v => {
    const cv = el<HTMLCanvasElement>('v_' + v), c = cv.getContext('2d') as CanvasRenderingContext2D; c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.translate(150, 130); c.scale(2.2, 2.2); dibuixaCap(c, v, a); c.restore();
    c.fillStyle = '#fff'; c.font = '12px sans-serif'; c.fillText(v, 6, 14);
  });
  const cv = el<HTMLCanvasElement>('cossos'), c = cv.getContext('2d') as CanvasRenderingContext2D; c.clearRect(0, 0, cv.width, cv.height);
  const w = cv.width / POSES.length;
  POSES.forEach((p, i) => {
    const im = imatges[p]; if (!im || !im.complete) return;
    c.save(); c.translate(i * w, 0); c.scale(w / 512, w / 512 * 1.0); c.drawImage(im, 0, 0); posaCap(c, p, a); c.restore();
  });
}

function slider(pare: HTMLElement, o: any, k: string, min: number, max: number, step: number): void {
  const l = document.createElement('label'), r = document.createElement('input'), n = document.createElement('span');
  l.append(k, r, n); r.type = 'range'; r.min = String(min); r.max = String(max); r.step = String(step); r.value = String(o[k]); n.textContent = String(o[k]); n.style.width = '34px';
  r.oninput = () => { o[k] = Number(r.value); n.textContent = r.value; dibuixa(); }; pare.append(l);
}
function check(pare: HTMLElement, o: any, k: string): void {
  const l = document.createElement('label'), r = document.createElement('input'); r.type = 'checkbox'; r.checked = !!o[k]; l.append(k, r); r.onchange = () => { o[k] = r.checked; dibuixa(); }; pare.append(l);
}
function panell(): void {
  const e = el('esq'); e.innerHTML = '';
  const fc = document.createElement('fieldset'); fc.innerHTML = '<legend>Tipus de cabells</legend>';
  const sc = document.createElement('select'); D.cabells.forEach((h, i) => sc.add(new Option(`${i} · ${h.nom}`, String(i)))); sc.value = String(tipusCab); sc.onchange = () => { tipusCab = Number(sc.value); panell(); };
  fc.append(sc); const h = D.cabells[tipusCab] as any;
  for (const [k, a, b, s] of [['vol', 0.9, 1.6, 0.01], ['fil', -46, -8, 1], ['serrell', 0, 1, 0.05], ['puntes', 0, 14, 1], ['llargPuntes', 0, 1, 0.05], ['costat', 0, 1, 0.05], ['darrere', 0, 1, 0.05]] as [string, number, number, number][]) slider(fc, h, k, a, b, s);
  for (const k of ['calb', 'cresta', 'rull', 'cua']) check(fc, h, k);
  e.append(fc);
  const fb = document.createElement('fieldset'); fb.innerHTML = '<legend>Tipus de barba</legend>';
  const sb = document.createElement('select'); D.barbes.forEach((b, i) => sb.add(new Option(`${i} · ${b.nom}`, String(i)))); sb.value = String(tipusBar); sb.onchange = () => { tipusBar = Number(sb.value); panell(); };
  fb.append(sb); const b = D.barbes[tipusBar] as any;
  for (const [k, a, z, s] of [['gruix', 0, 1, 0.05], ['llarg', 0, 1, 0.05], ['galtes', 0, 1, 0.05]] as [string, number, number, number][]) slider(fb, b, k, a, z, s);
  for (const k of ['res', 'bigoti', 'perilla']) check(fb, b, k);
  e.append(fb);
  const fk = document.createElement('fieldset'); fk.innerHTML = '<legend>Colors de cabell (clic per canviar el del jugador)</legend>';
  D.colors.forEach((c, i) => { const inp = document.createElement('input'); inp.type = 'color'; inp.value = c; inp.oninput = () => { D.colors[i] = inp.value; dibuixa(); }; fk.append(inp); });
  e.append(fk);
}
function jugadorsPanell(): void {
  const e = el('dre'); e.innerHTML = '<h2>Jugadors de l\'Alpicat</h2>';
  const t = document.createElement('table');
  jugadors.forEach(n => {
    const j = D.jugadors[n], tr = document.createElement('tr'); if (n === sel) tr.className = 'sel';
    const nom = document.createElement('td'); nom.textContent = n; nom.style.cursor = 'pointer'; nom.onclick = () => { sel = n; jugadorsPanell(); dibuixa(); };
    const mk = (llista: string[], k: 'cabell' | 'barba' | 'color'): HTMLTableCellElement => { const td = document.createElement('td'), s = document.createElement('select'); llista.forEach((x, i) => s.add(new Option(`${i} ${x}`, String(i)))); s.value = String(j[k]); s.onchange = () => { j[k] = Number(s.value); sel = n; jugadorsPanell(); dibuixa(); }; td.append(s); return td; };
    const rb = document.createElement('td'), bt = document.createElement('button'); bt.textContent = '🎲'; bt.onclick = () => { D.jugadors[n] = aleatori(); sel = n; jugadorsPanell(); dibuixa(); }; rb.append(bt);
    tr.append(nom, mk(D.cabells.map(h => h.nom), 'cabell'), mk(D.barbes.map(b => b.nom), 'barba'), mk(D.colors.map((c, i) => String(i)), 'color'), rb); t.append(tr);
  });
  e.append(t);
  const tots = document.createElement('button'); tots.textContent = '🎲 Tots aleatoris'; tots.onclick = () => { for (const n of jugadors) D.jugadors[n] = aleatori(); jugadorsPanell(); dibuixa(); };
  const desa = document.createElement('button'); desa.textContent = 'Desa a data/cares.json'; desa.onclick = async () => {
    try { const r = await fetch('/__desa-cares', { method: 'POST', body: JSON.stringify(D, null, 1) }); el('estat').textContent = r.ok ? 'Desat a data/cares.json' : 'No s\'ha pogut desar (' + r.status + ')'; } catch { el('estat').textContent = 'No s\'ha pogut desar: usa Descarrega'; }
  };
  const baixa = document.createElement('button'); baixa.textContent = 'Descarrega'; baixa.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })); a.download = 'cares.json'; a.click(); };
  const est = document.createElement('div'); est.id = 'estat';
  e.append(document.createElement('br'), tots, ' ', desa, ' ', baixa, est);
}
panell(); jugadorsPanell(); dibuixa();
