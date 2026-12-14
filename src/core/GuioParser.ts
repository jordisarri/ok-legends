// Parser del fitxer de diàlegs del mode història (data/historia/dialegs.ca.md): Markdown → escenes. Pur (sense Phaser), amb tests.
// El format és descrit a la capçalera del propi fitxer. Els errors no llancen: es recullen amb el número de línia a `errors`.

/** Expressions d'un retrat i la variant d'art que tria cadascuna (A repòs, B parlant, C crit, D esforç). */
export const EXPRESSIONS: Record<string, 'A' | 'B' | 'C' | 'D'> = { neutral: 'A', parla: 'B', crida: 'C', sorpresa: 'C', esforc: 'D', trist: 'D' };
export const EFECTES = ['flaix', 'tremolor', 'fosa'] as const;
/** Màxim de caràcters d'una línia de text (la caixa de diàleg no en cap més). */
export const MAX_LINIA = 110;

export interface Parla { nom: string; expr: string; text: string }
export type Ordre =
  | ({ t: 'dialeg'; linia: number } & Parla)
  | { t: 'narra'; text: string; linia: number }
  | { t: 'imatge'; clau: string | null; linia: number }
  | { t: 'fons' | 'musica' | 'cine' | 'efecte'; clau: string; linia: number }
  | { t: 'opcions'; pregunta: string; linia: number; opcions: { text: string; resposta: Parla; linia: number }[] };
export interface Escena { id: string; titol: string; fons: string | null; musica: string | null; ordres: Ordre[]; linia: number }
export interface Personatge { mostra: string; retrat: string | null }
export interface Guio { repartiment: Record<string, Personatge>; escenes: Record<string, Escena>; errors: string[] }

const RE_PARLA = /^([A-Z][A-Z0-9_]*)(?: \((\w+)\))?: (.+)$/;
const RE_OPCIO = /^- «(.+?)» → ([A-Z][A-Z0-9_]*)(?: \((\w+)\))?: (.+)$/;
const RE_ORDRE = /^\[(imatge|fons|musica|cine|efecte): *([^\]]+?) *\]$/;

/** Analitza el Markdown dels diàlegs. */
export function parseGuio(md: string): Guio {
  const g: Guio = { repartiment: {}, escenes: {}, errors: [] };
  const err = (n: number, m: string): void => { g.errors.push(`línia ${n}: ${m}`); };
  let seccio = '', esc: Escena | null = null, perg: Extract<Ordre, { t: 'opcions' }> | null = null;
  const comprovaText = (n: number, t: string): void => { if (t.length > MAX_LINIA) err(n, `text massa llarg (${t.length} > ${MAX_LINIA})`); };
  const parla = (n: number, nom: string, expr: string | undefined, text: string): Parla => {
    if (!g.repartiment[nom]) err(n, `personatge «${nom}» no és al repartiment`);
    if (expr && !EXPRESSIONS[expr]) err(n, `expressió desconeguda «${expr}»`);
    comprovaText(n, text); return { nom, expr: expr ?? 'parla', text };
  };
  md.split(/\r?\n/).forEach((brut, i) => {
    const n = i + 1, l = brut.trimEnd();
    if (l.startsWith('## ') && l.includes(' · ')) {
      const [cap, ...attrs] = l.slice(3).split('|').map(s => s.trim()), [id, titol] = cap.split(' · ').map(s => s.trim());
      if (g.escenes[id]) err(n, `escena «${id}» duplicada`);
      esc = { id, titol: titol ?? '', fons: null, musica: null, ordres: [], linia: n }; g.escenes[id] = esc; perg = null; seccio = 'escena';
      for (const a of attrs) { const m = /^(fons|musica): *(\S+)$/.exec(a); if (m) esc[m[1] as 'fons' | 'musica'] = m[2]; else err(n, `atribut desconegut «${a}»`); }
      return;
    }
    if (l.startsWith('# ')) { esc = null; perg = null; seccio = ''; return; }
    if (l.startsWith('## ')) { seccio = l.slice(3).trim().toLowerCase(); esc = null; perg = null; return; }
    if (seccio === 'repartiment' && l.startsWith('|')) {
      const c = l.split('|').slice(1, -1).map(s => s.trim());
      if (c.length >= 3 && /^[A-Z][A-Z0-9_]*$/.test(c[0])) { const r = c[2].replace(/`/g, ''); g.repartiment[c[0]] = { mostra: c[1], retrat: /^sense retrat$/i.test(r) ? null : r }; }
      return;
    }
    if (!esc || !l.trim() || l.startsWith('//') || /^-{3,}$/.test(l)) return;
    if (perg && l.startsWith('- ')) {
      const m = RE_OPCIO.exec(l); if (!m) { err(n, 'opció mal formada (- «text» → NOM (expr): resposta)'); return; }
      comprovaText(n, m[1]); perg.opcions.push({ text: m[1], resposta: parla(n, m[2], m[3], m[4]), linia: n }); return;
    }
    perg = null;
    if (l.startsWith('? ')) { perg = { t: 'opcions', pregunta: l.slice(2), linia: n, opcions: [] }; comprovaText(n, perg.pregunta); esc.ordres.push(perg); return; }
    if (l.startsWith('> ')) { comprovaText(n, l.slice(2)); esc.ordres.push({ t: 'narra', text: l.slice(2), linia: n }); return; }
    if (l.startsWith('[')) {
      const m = RE_ORDRE.exec(l); if (!m) { err(n, `ordre mal formada «${l}»`); return; }
      const [, tipus, clau] = m;
      if (tipus === 'efecte' && !(EFECTES as readonly string[]).includes(clau)) { err(n, `efecte desconegut «${clau}»`); return; }
      if (tipus === 'imatge') esc.ordres.push({ t: 'imatge', clau: clau === '-' ? null : clau, linia: n });
      else esc.ordres.push({ t: tipus as 'fons' | 'musica' | 'cine' | 'efecte', clau, linia: n });
      return;
    }
    const m = RE_PARLA.exec(l);
    if (m) esc.ordres.push({ t: 'dialeg', linia: n, ...parla(n, m[1], m[2], m[3]) }); else err(n, `línia no reconeguda «${l.slice(0, 40)}»`);
  });
  for (const e of Object.values(g.escenes)) {
    if (!e.ordres.length) g.errors.push(`escena «${e.id}» (línia ${e.linia}): buida`);
    for (const o of e.ordres) if (o.t === 'opcions' && o.opcions.length < 2) g.errors.push(`escena «${e.id}» (línia ${o.linia}): una pregunta necessita almenys 2 opcions`);
  }
  return g;
}
