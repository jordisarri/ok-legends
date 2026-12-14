# Pla d'implementació: mode història «El Torneig de l'Estic de Foc»

Pla escrit amb Opus per implementar-lo amb Sonnet. Font del guió: `design/guio-mode-historia.md` (v3).
Font dels diàlegs: `data/historia/dialegs.ca.md` (escrit sencer: pròleg, 8 capítols × 4 moments, 40 converses
opcionals, epíleg i derrota; 76 escenes). El joc el llegeix directament; es pot editar a mà.

Estat de partida (2026-12-14): el motor de partit és complet i hi ha els 8 rivals a `data/equips.json`
(`fulgor`, `dragons`, `aurora`, `legio`, `onix`, `olimpic` = Llista Grisa, `tempesta`, `tempesta_final`).
Al menú, CONTINUAR i NOVA PARTIDA del mode història surten apagats («AVIAT»). No hi ha cap lògica de capítols.

---

## 0. Decisions preses (no les tornis a discutir)

1. **Escenes entre partits: novel·la visual.** Fons il·lustrat a pantalla completa, un o dos retrats, caixa de diàleg a baix,
   text lletra a lletra, un toc avança. Dues excepcions amb «cinemàtica» (seqüència d'il·lustracions amb zoom, flaix i
   tremolor): treure's els cascs al cap. 7 i encendre l'Estic de Foc al cap. 8.
2. **Els diàlegs viuen en un fitxer Markdown** (`data/historia/dialegs.ca.md`) que el joc importa amb `?raw` i analitza
   en temps d'execució (`src/core/GuioParser.ts`). Una sola font de veritat, editable per l'usuari. És el fitxer de
   localització del mode història (un fitxer per idioma: `dialegs.<lang>.md`).
3. **L'estructura** (capítols, rivals, dificultat, regles especials, quines escenes té cada moment) és a
   `data/historia.json`. Cap valor de joc al codi.
4. **Perdre mai canvia la trama**: el partit es repeteix. Després d'una derrota només surt l'escena `derrota` (l'Albert:
   «Un altre cop.»; al cap. 8, `derrota_cap8` amb l'Arnau, perquè no hi ha entrenador) i el botó de tornar-hi.
5. **Art del Dante: el de la portada** (`assets/art/personatges/illus/portada3.png`, el jugador de gris de la dreta).
   Personatge de nivell A (animacions completes i retrats A-D), com els de l'Alpicat.
6. **Zeno** (porter de la Llista Grisa): fa servir el cos del porter emmascarat (`comodi11`) amb l'equipació grisa
   (casc negre, ulls brillants darrere la reixa, tal com diu l'art bible). Sense art nou.
7. **La dona misteriosa del cap. 4 és la Boira (Laia)** i **l'home gran de la grada del cap. 5 és el Gebre (Xavier)**,
   tots dos de paisà. El jugador els veu la cara abans de saber qui són; al cap. 7 es reconeixen.
8. **Partit amistós no canvia**: tot el que s'afegeix al partit és opcional i, sense configuració d'història, el
   comportament i els tests actuals han de ser idèntics.

---

## 1. Arquitectura

```
data/historia.json                 estructura: capítols, dificultat, regles, escenes de cada moment
data/historia/dialegs.ca.md        diàlegs (repartiment + escenes), font editable
src/core/Historia.ts               progrés, desat, configuració del partit de cada capítol (pur, sense Phaser)
src/core/GuioParser.ts             Markdown → escenes (pur, amb tests)
src/core/MatchEngine.ts            nouPartit(cfg?) accepta la configuració d'un capítol
src/scenes/HistoriaScene.ts        mapa del torneig: capítols, estrelles, continuar, converses opcionals
src/scenes/EscenaScene.ts          reproductor de novel·la visual (fons, retrats, diàleg, opcions, imatges, cinemàtiques)
src/ui/Retrats.ts (o ArtRetrats)   textura del retrat d'un personatge + expressió
```

Flux d'un capítol:

```
HistoriaScene ──► Escena «cami» ──► Escena «vestidor_abans» ──► MatchScene (capítol N)
      ▲                                                            │ derrota: Albert «Un altre cop» → torna a MatchScene
      │                                                            ▼ victòria
      └── Escena «nit» ◄── (converses opcionals al mapa) ◄── Escena «vestidor_despres»
```

El capítol queda **guanyat** en acabar la victòria; les escenes de després i la nit es poden tornar a veure des del mapa.
El progrés es desa després de cada moment (es pot sortir i CONTINUAR on eres).

### 1.1 `data/historia.json` (esquema)

```jsonc
{
  "versio": 1,
  "dificultat": {                       // per estrelles (guió §6)
    "1": { "ofset_stats": -6, "ia_inici": 0.0 },
    "2": { "ofset_stats":  0, "ia_inici": 0.2 },
    "3": { "ofset_stats":  3, "ia_inici": 0.4 },
    "4": { "ofset_stats":  6, "ia_inici": 0.6 },
    "5": { "ofset_stats": 10, "ia_inici": 0.8 }
  },
  "alpicat": { "ofset_inicial": -12, "guany_per_capitol": 2, "ofset_maxim": 0 },
  "capitols": [
    {
      "id": "cap1", "num": 1, "fase": "qualificacio", "rival": "fulgor", "estrelles": 1,
      "protagonista": "Arnau",                 // nomBase del jugador del capítol
      "tecnica_nova": "sig_arnau",             // es revela durant el partit (tall de tècnica) i queda per sempre en guanyar
      "regles": { "tutorial": true },          // vegeu §3
      "obertura": "obertura_cap1",             // clau de la frase del comentarista (ca.ts → T.historia.obertura)
      "descans": "descans_cap1",               // consell de l'Albert al descans (ca.ts)
      "escenes": { "cami": "cap1.cami", "abans": "cap1.abans", "despres": "cap1.despres", "nit": "cap1.nit" },
      "converses": ["cap1.arnau", "cap1.teo", "cap1.pol", "cap1.kenneth", "cap1.adam"]
    }
    // ... cap2..cap8 (taula del §2)
  ],
  "proleg": "proleg",                         // escena abans del cap. 1 (la invitació)
  "epileg": "epileg"
}
```

### 1.2 `src/core/Historia.ts` (pur, injectable, amb tests)

- `interface Progres { versio: 1; capitol: number; moment: 'cami'|'abans'|'partit'|'despres'|'nit'; guanyats: number[]; converses: string[]; decisions: Record<string,string>; acabada: boolean }`
- `nouProgres()`, `carrega(store)`, `desa(store, p)` (clau `okl_historia`, mateix patró que `ConfigEquip.carrega/desa`).
- `seguent(p, h)`: el moment següent (i el capítol següent després de la nit; després del cap. 8, l'epíleg).
- `configPartit(p, h): ConfigPartit` → el que necessita `nouPartit`:
  `{ rival, ofsetRival, iaInici, ofsetPropi, tecniquesPropi: string[], tecnicaNova, esperit: boolean, regles }`.
- `ofsetPropi(guanyats)` = `min(ofset_maxim, ofset_inicial + guany_per_capitol · guanyats.length)`.
- `tecniquesPropi(capitol)`: totes les `sig_*` dels capítols < actual + la del capítol actual (bloquejada fins al tall).
  Taula (guió §6): cap1 `sig_arnau` · cap2 `sig_teo` · cap3 `sig_pol` · cap4 `sig_kenneth` · cap5 `sig_adam` ·
  cap6 `sig_teo2 sig_pol2 sig_kenneth2 sig_adam2` (+ esperit i combos) · cap7 res nou · cap8 `sig_arnau2`.

### 1.3 `nouPartit(cfg?: ConfigPartit)`

- Sense `cfg`: exactament com ara (RIVAL de l'adreça, OPCIONS de l'usuari). **Cap test actual ha de canviar.**
- Amb `cfg`: rival `TEAMS[cfg.rival]` (no `RIVAL`), estadístiques del rival `+ ofsetRival`, les de l'Alpicat `+ ofsetPropi`
  (totes les stats, retallades a 1..99), `sig` de cada jugador de l'Alpicat filtrades per `tecniquesPropi`,
  `state.historia = { capitol, regles, tecnicaNova, esperit }`, `state.iaInici = cfg.iaInici`.
- `nivellIA()` (`TacticsAI.ts`): `half >= 2 ? 1 : lerp(state.iaInici ?? 0, 1, rampa)`. Amb `iaInici` 0, idèntic a ara.
- `RIVAL` deixa de ser l'única font: `triaEquipacions(rival)` ja accepta paràmetre; `ConfigEquip` continua llegint `RIVAL`
  per al partit amistós.

**Normalització de les estadístiques dels rivals** (tasca de dades, una vegada): avui cada equip té les seves stats
fetes a mà (`tempesta` = Llista Grisa + 6, `tempesta_final` = + 10). Perquè la taula d'estrelles mani:
`perfil_base[rol] = stats actuals de la Llista Grisa (olimpic) − 6` (la Llista Grisa és ★★★★). Per a cada jugador
de cada rival: `stat = perfil_base[rol][stat] + clamp(antiga − olimpic[rol][stat], −4, +4)` (conserva el caràcter de
cada jugador, ±4). Després `ofsetRival` de l'estrella s'aplica en temps d'execució. Escriu-ho com a script
`tools/normalitza-rivals.ts` (una sola execució) i un test que comprovi que cap rival s'allunya més de 4 del perfil base.

---

## 2. Capítols (dades per a `historia.json`)

| Cap | id | Rival (`equips.json`) | ★ | Protagonista | Tècnica nova | Regles |
|---|---|---|---|---|---|---|
| 1 | cap1 | `fulgor` | 1 | Arnau | `sig_arnau` | `tutorial` |
| 2 | cap2 | `dragons` | 2 | Teo | `sig_teo` | — |
| 3 | cap3 | `aurora` | 3 | Pol | `sig_pol` | `capita: "Pol"` (braçalet) |
| 4 | cap4 | `legio` | 3 | Kenneth | `sig_kenneth` | `lesio: { jugador: "Kenneth", part: 2, minut: 8 }` |
| 5 | cap5 | `onix` | 4 | Adam | `sig_adam` | — |
| 6 | cap6 | `olimpic` | 4 | tots | 2a tècnica de Teo, Pol, Kenneth, Adam | `esperit: true`, `llegeix_jugades: true` |
| 7 | cap7 | `tempesta` | 5 | Arnau | — | `esperit: true` |
| 8 | cap8 | `tempesta_final` | 5 | Arnau | `sig_arnau2` | `esperit: true`, `sense_entrenador: true` |

Esperit d'equip: **apagat** per a l'Alpicat als capítols 1-5 (la barra no surt i no s'acumula); encès des del 6.
El rival sempre en té (com ara).

---

## 3. Regles especials de capítol (al partit)

Totes es llegeixen de `state.historia.regles`; sense història no fan res. Cada una amb el seu test.

1. **`tutorial` (cap. 1).** Consells de l'Albert la primera vegada que passa cada cosa: primer duel d'atac, primera
   passada possible, primer xut a porteria, primer duel de defensa, primera tècnica disponible. Reutilitza el tall de guió
   (`obreTall` a `EsdevenimentsGuio.ts`) amb un tipus nou `consell` i el retrat de l'Albert. Textos a `T.historia.consells`.
2. **`capita` (cap. 3).** La presentació (Obertura) mostra el capità indicat en lloc del pivot.
3. **`lesio` (cap. 4).** Al minut indicat de la 2a part, el jugador cau (`cau`), surt amb un tall de guió «lesió»
   (retrat de Kenneth amb cara d'esforç, línia de l'Albert) i queda `out` sense suplent fins al final: l'Alpicat juga amb
   un de menys (el motor ja ho suporta, com amb una vermella però sense `subTimer`).
4. **`esperit` (cap. 6-8).** Vegeu §2. A la HUD, la barra d'esperit de l'equip 0 només surt si està encès.
5. **`llegeix_jugades` (cap. 6).** La Llista Grisa «ha llegit els informes»: cada acció d'atac que l'usuari ja ha fet
   `llegeix_n` vegades en el partit dona al defensor rival `+llegeix_bonus` (config). Les jugades amb esperit encès i
   els combos no es llegeixen mai. La primera vegada que passa, el comentarista ho diu (`T.historia.llegit`).
6. **`sense_entrenador` (cap. 8).** Al descans no surt l'Albert: surt Arnau davant la pissarra en blanc i l'usuari tria
   la formació (menú de tàctica existent) amb el títol «Junts». Cap consell.
7. **Tècnica nova del capítol.** El tall de «tècnica desbloquejada» que ja existeix s'activa per al protagonista del
   capítol al minut `tecnica_clock_min` (en història, sense la condició d'anar perdent). En guanyar el capítol queda per
   sempre. Generalitza `estrella()` → `protagonista()` (cap. 6: la tècnica de cada un es desbloqueja el primer cop que
   aquell jugador entra en un duel).
8. **Frase d'obertura i consell del descans** de cada capítol (claus a §1.1).

---

## 4. Novel·la visual: `EscenaScene`

**Pantalla (360 × 640):** fons a pantalla completa (il·lustració 9:16, o un degradat amb el nom del lloc mentre no hi
hagi art); un retrat gran (bust, ~200 px) a l'esquerra o a la dreta de qui parla, l'altre enfosquit; caixa de diàleg
a baix (estil `finestra`/`panellTallat` d'`Estil.ts`) amb el nom en groc i el text lletra a lletra (velocitat de
`config.json`). Narració (`>`) sense retrat, en cursiva, centrada.

**Controls:** toc / Enter / Espai: acaba la línia o passa a la següent. Botó «SALTA» (o Esc) a dalt a la dreta: salta
l'escena sencera (demana confirmació si és la primera vegada). Opcions: 2-3 botons amb `Focus` (fletxes + Enter).
Cap animació que no es pugui saltar.

**Ordres del format** (vegeu la capçalera de `dialegs.ca.md`):
`## id · Títol | fons: clau | musica: clau` · `NOM (expressió): text` · `> narració` · `[imatge: clau]` (il·lustració a
pantalla completa fins al toc següent) · `[cine: clau]` (seqüència especial) · `[efecte: flaix|tremolor|fosa]` ·
`? pregunta` + `- «opció» → NOM (expr): resposta` (només canvia la resposta; es desa a `decisions`).

**Retrats:** `ArtRetrats` ja té `pers_<id>_<A|B|C>` (personatges) i els dels jugadors (`alp_<id>_*`, Tempesta).
Mapa d'expressions: `neutral`→A, `parla`→B, `crida`/`sorpresa`→C, `esforc`/`trist`→D (si el personatge no té D, A).
El repartiment del Markdown diu quin retrat fa servir cada nom.

**Música:** `musicaEscena(clau)` de `Sfx.ts` amb claus noves `calma`, `misteri`, `tensio`, `emocio` (sintetitzades, com la resta).

---

## 5. Mapa del torneig: `HistoriaScene`

- Títol de fase + llista dels 8 capítols (número, títol, rival, estrelles). Bloquejats en gris, guanyats amb una marca.
- Botó gran **CONTINUAR** (el moment següent del progrés).
- Capítols guanyats: tornar a veure les escenes; tornar a jugar el partit (no canvia el progrés).
- **Converses opcionals**: al capítol actual, un botó per jugador de l'Alpicat (retrat petit); cada conversa una vegada
  (es marca com a vista). Disponibles entre «vestidor_despres» i «nit».
- Pantalla de capítol abans de «cami»: «CAPÍTOL 3 · LA NIT BLANCA», fase, rival, estrelles (1,5 s, saltable).
- Menú del títol: CONTINUAR (actiu si hi ha desat) i NOVA PARTIDA (si n'hi ha, demana confirmació: «S'esborrarà la
  partida desada»). NOVA PARTIDA → escena `proleg` → cap. 1.

`MatchScene` rep `{ historia: true }` a `init`; a la capa `results`: si és història, victòria → `registraVictoria` i
torna a `HistoriaScene` (que obre `despres`); derrota/empat → línia de l'Albert i botó «TORNA-HI» (nou partit amb la
mateixa configuració). Pausa: opció «Abandona» → torna al mapa sense perdre res.

---

## 6. Art

L'art es genera amb l'estudi (`spritesheet-studio`, `tools/batch.ts`), com fins ara: `NODE_USE_ENV_PROXY=1
STUDIO_TOKEN_FILE=… npx vite-node tools/batch.ts …`. Després de cada lot: `python3 spritesheet-studio/tools/treu_forats.py`
sobre les poses (no als retrats ni a `celebrar`), `export --scale 0.7`, revisar un full de contactes i jugar-ho.
Si surt un 402 (crèdit esgotat): aturar, avisar l'usuari i treure les entrades fallides de `usage.json`.

### 6.1 Dante (prioritat 1)
- Referència: retalla el Dante de `assets/art/personatges/illus/portada3.png` (x 380-756, y 370-1080 aprox.) a
  `assets/art/referencia/dante/portada.png`.
- Pla nou `spritesheet-studio/plans/llista.json` (estil adolescent de `alpicat.json`, `teamName` «Llista Grisa», kit
  gris #7a8290 sense escut ni números, detalls verds #24b070 als patins, `outDir ../assets/art/llista`).
  Personatge `dante`: `refs` = el retall; `refNote`: copiar cara, cabell platí llarg pentinat enrere, ulls vermells,
  cicatriu fina a la galta, mig somriure fred. Accions: les de camp de `alpicat.json` (inclou patinar D-E) + `retrat`
  A-D.
- Ordres: `sheet dante` → revisar → `pose dante all` → `frames dante all` → neteja de forats → `export`.
- Joc: a `equips.json`, `olimpic` → Dante `"art": "dante"`; `ArtAlpicat.ts` i `ArtRetrats.ts` han de mirar també
  `assets/art/llista/export` i els retrats de `assets/art/llista/*`. Comprova-ho amb `?rival=olimpic`.
- Xàfec (cap. 7) continua emmascarat (`comodi10`). Al vestidor del cap. 7 i després, Dante surt amb els seus retrats.

### 6.2 Zeno
- `olimpic` → Zeno `"comodi": "comodi11"` (porter emmascarat) amb l'equipació grisa. Comprova que el recolorat del casc
  i la reixa queda bé en gris.

### 6.3 Retrats de la novel·la visual (pla `personatges.json`, acció `retrat` A-C)
| id | qui | notes |
|---|---|---|
| `laia` | la Boira de paisà (cap. 4) | refs `tempesta/boira/model_sheet.png`; abric fosc amb caputxa abaixada, bufanda; la mateixa cara |
| `xavier` | el Gebre de paisà (cap. 5) | refs `tempesta/gebre/model_sheet.png`; sense casc: cal inventar-li la cara (48 anys, cabell curt castany amb canes, ulls blaus com al retrat amb casc), jaqueta d'hivern |
| `vetera` | el veterà dels Dragons (cap. 2) | home de 70 anys, xandall verd jade, cabell blanc recollit |
| `dona_megafonia` | no cal: la megafonia és text sense retrat | — |

Opcional (si hi ha crèdit): regenerar `tempesta/ciclo` retrats amb `refs` = `personatges/albert/albert_retrat_A.png`
perquè el Cicló i l'Albert siguin clarament la mateixa cara (ara s'assemblen però el Cicló té més barba).

### 6.4 Fons (il·lustracions 9:16, ordre `illus <nom> --prompt … --aspect 9:16`, sortida 720×1280 → `assets/art/historia/fons/`)
`club` (pròleg: pavelló de poble de nit, petit i vell) · `autocar` (interior, finestres, paisatge) · `tren` · `avio` (opcional) · `vestidor` · `hotel` (habitació de nit) ·
`pavello_buit` (pista de nit, llums de guàrdia) · `infermeria` · `llotja` (llotja VIP fosca, vidre) · `grada` ·
`pista_final` (pavelló ple, l'Estic de Foc en un pedestal al centre) · `pavello_nou` (epíleg: façana amb «LA TEMPESTA»).
Prompts: estil de `plans/portada.txt` (anime esportiu 80-90), **sense personatges**, il·luminació segons l'escena,
la franja de baix (35 %) més fosca i sense detalls (hi va la caixa de diàleg). Un fitxer de prompt per fons a
`spritesheet-studio/plans/historia/<nom>.txt`.

### 6.5 Il·lustracions d'objectes i moments (`assets/art/historia/imatges/`)
`invitacio` (sobre negre, segell de cera amb un estic en flames) · `pagina_llista` (paper vell, noms a mà, un subratllat)
· `llista_primera_pagina` (un nom ratllat: «Marcel Voss») · `foto_tempesta` (els cinc de La Tempesta joves, ~20 anys,
samarretes negres amb el llamp; refs: els cinc retrats adults) · `foto_tempesta_tallada` (**no es genera**: es retalla
de `foto_tempesta` traient el Llamp amb una vora d'esquinçada) · `estic_llamp` (estic vell amb un llamp gravat al
mànec) · `ma_titellaire` (mà amb guant blanc escrivint en un llibre negre) · `estic_apagat` / `estic_encès` ·
`foto_epileg` (l'Alpicat amb l'Estic encès al mig; refs: model sheets de l'Alpicat).

### 6.6 Cinemàtiques especials
- `cine.cascs` (cap. 7): 4 il·lustracions 9:16 — (1) els cinc emmascarats en fila, (2) primer pla d'unes mans traient-se
  un casc, (3) el Llamp amb el casc a la mà i el passamuntanyes a mig treure, (4) Arnau i el Llamp cara a cara.
  Refs: `comodins/comodi10/model_sheet.png`, `tempesta/llamp/model_sheet.png`, `alpicat/arnau/model_sheet.png`.
- `cine.estic` (cap. 8): 3 il·lustracions — (1) Arnau agafa l'Estic apagat, (2) la flama s'encén de la punta,
  (3) Arnau aixeca l'Estic encès davant el pavelló ple. Refs: Arnau.
- `EscenaScene` les reprodueix amb zoom lent (Ken Burns), flaix entre plans i tremolor al moment clau.

Pressupost aproximat de crides: Dante ~40, retrats 9-12, fons 11, objectes 10, cinemàtiques 7 → **~80 crides**
(més les repeticions). Comprova el crèdit abans de començar.

---

## 7. Fases de feina (per a Sonnet)

Cada fase acaba amb: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, captura a `production/qa/evidence/historia/`,
comprovació del token, commit (Conventional Commits en català, `Story: production/pla-mode-historia.md §N`) i push a
la branca i a master.

**F1. Nucli (lògica, sense pantalles).**
`data/historia.json` (§1.1, §2), `src/core/Historia.ts` (§1.2), `nouPartit(cfg)` + `nivellIA` (§1.3), script de
normalització dels rivals. Tests: progrés i desat (també un desat corrupte → partida nova), `seguent` recorre tot el
torneig fins a l'epíleg, ofsets de l'Alpicat (−12, −10 … 0), tècniques per capítol, ofset i IA del rival per estrella,
**un partit amistós sense `cfg` dona el mateix estat que abans** (test de no-regressió amb la mateixa llavor).

**F2. El torneig jugable de principi a final (encara sense escenes).**
Menú del títol (CONTINUAR / NOVA PARTIDA), `HistoriaScene` (§5), integració amb `MatchScene` (resultats, torna-hi,
abandona). Les escenes encara són una pantalla «[escena cap1.cami]» que es salta amb un toc.
Ganxos de prova: `?historia=cap3` (salta al capítol 3) i, només en desenvolupament, `window.game` amb una ordre per
guanyar el partit actual. Test Playwright: partida nova → cap. 1 → guanya → cap. 2 (captures).
**Fita: es pot jugar el torneig sencer.**

**F3. Novel·la visual.**
`GuioParser.ts` (+ tests: format, errors amb número de línia, opcions, ordres, repartiment), `EscenaScene` (§4) amb fons
provisionals (degradat + nom del lloc) i els retrats que ja existeixen. Test de dades: totes les escenes que cita
`historia.json` existeixen al Markdown; tots els noms del repartiment tenen retrat o són «sense retrat»; totes les claus
`[imatge:]`/`fons:` tenen fitxer (o el provisional, avisant a la consola en desenvolupament).
**Fita: tota la història es pot llegir i jugar.**

**F4. Regles de capítol** (§3), una per commit, cadascuna amb el seu test, i les frases de `T.historia`
(obertura, descans, consells, lesió, llegit).

**F5. Art** (§6), en aquest ordre: Dante → Zeno → retrats VN → fons → objectes. Connectar-ho a les escenes a mesura que
arriba. Captura de cada personatge al partit i de cada fons amb una escena.

**F6. Cinemàtiques especials i final**: `cine.cascs`, `cine.estic`, epíleg, crèdits (llista curta: equip, eines).

**F7. Repàs.** Partida sencera amb Playwright (saltant diàlegs i forçant victòries) sense errors de consola; una partida
real de cada capítol per ajustar la dificultat (anota els resultats a `production/qa/historia-playtest.md`);
revisar que tots els textos d'interfície són a `src/i18n/ca.ts`.

---

## 8. Riscos i com evitar-los

- **Regressions al partit amistós.** Tot passa per `cfg` opcional; el test de no-regressió de F1 ho vigila.
- **El Markdown es trenca en editar-lo.** El parser dona errors clars amb línia i el test de dades falla al CI.
- **Massa text per pantalla.** Màxim ~110 caràcters per línia de diàleg (el parser avisa si en passa; el test ho comprova).
- **Crèdit de Gemini.** L'art no bloqueja F1-F4: tot funciona amb provisionals.
- **Consistència de cares** (Albert/Cicló, Boira/Laia, Gebre/Xavier, Dante/Xàfec): sempre `refs` del personatge
  existent; revisar-ho en un full de contactes abans d'exportar.
