# OK Legends — Anàlisi de jugabilitat i aspecte

Data: 2026-12-09. Base: lectura del codi (`src/core`, `src/ui`, `data/*.json`) i les captures de `production/qa/evidence/`.
No és una sessió de joc amb jugadors reals: les conclusions sobre «diversió» són hipòtesis que cal validar jugant.

## 1. Diagnòstic en una frase

El joc té el **vocabulari** de Tsubasa (menú, duel, cinemàtica) però no la seva **gramàtica**: les decisions són poques i a cegues,
les cinemàtiques són llargues i totes pesen igual, i la imatge intenta simular un partit realista amb figures petites quan
els Tsubasa de 8/16 bits són una successió de vinyetes grans, estàtiques i molt compostes.

## 2. Què fa que Tsubasa (NES/SNES) funcioni

1. **Cada pocs segons hi ha una decisió**, i la decisió té informació: qui tinc davant, quanta energia em queda, què sap fer.
2. **Escalada dramàtica**: una passada normal dura un segon; un xut especial, deu. El temps de pantalla és proporcional a la importància.
3. **Cadenes**: un xut travessa dos defenses i després el porter. Cada baula és un mini-suspens, i cada jugador que hi surt té nom.
4. **Tècniques amb nom propi** que el jugador espera veure, i que costen un recurs escàs.
5. **Vinyetes, no simulació**: personatge gran, fons abstracte de línies, panoràmica sobre una imatge fixa, text que s'escriu, música que canvia.

## 3. Problemes de jugabilitat (amb dades del joc)

### 3.1 Ritme: les jugades rutinàries duren massa
Durades actuals a `data/plans.json`:

| Jugada | Plans | Durada |
|---|---|---|
| Passada | 6 | 6,3 s |
| Regat | 5 | 5,6 s |
| Xut normal | 8 | 11,1 s |
| Xut especial | 9 | 15,0 s |
| Celebració de gol | 3 | 5,2 s (+ espera un clic) |

Una part dura 120 s de joc (`durada_part_s`). Una passada, l'acció més freqüent, ocupa tant com mig atac.
El xut normal i l'especial s'assemblen massa (11 contra 15 s): no hi ha escalada.
**Proposta:** passada 1,5–2 s (2 plans), regat 2,5–3 s, xut normal 4–5 s, xut especial 10–12 s, i la versió llarga
només la primera vegada que es veu cada tècnica en un partit (després, versió curta).

### 3.2 Decisions: poques i a cegues
- Lliure: Passar · Xutar · Avançar. Marcat: Regat · Passar · Xutar (+ tècnica). (`MenuModels.menuAtac`)
- Hi ha una taula pedra-paper-tisora (`counter` a `data/accions.json`, ±10…30 %), però el jugador **no veu** què farà el rival
  ni cap pista. Amb una variància de ±12 % (`variance`) a cada banda, el resultat es percep com a sort.
- `ganxo`, `conduir`, `p_aixecada`, `p_tanca`, `p_pati`, `x_cullera`, `x_pati` existeixen a les dades però no surten al menú normal.

**Proposta:**
- **Lectura del rival («tell»):** abans de triar, el defensa mostra una postura (entrada / bloqueig / aguantar) que és certa
  amb una probabilitat que depèn de les estadístiques dels dos. Triar deixa de ser a cegues i passa a ser una aposta informada.
- **Pronòstic visible** per opció en tres nivells (favorable / igualat / difícil), no percentatges exactes.
- Recuperar les accions amagades com a opcions situacionals (tanca a prop → passada a la tanca; dos rivals → aixecada).

### 3.3 El patinatge és temps mort
Es patina sol (només es veu el portador), a `vel_global` 0,45, amb períodes de gràcia de 3–3,5 s en què no pot passar res.
No hi ha cap decisió fins que salta el duel automàtic.
**Proposta:** que el tram de camp sigui curt i tingui tensió:
- el rival que s'acosta **entra al pla** (silueta, avís, compte enrere) en lloc d'aparèixer de cop;
- esprint que gasta energia per escapar o arribar abans a zona de xut;
- objectiu de disseny: **una decisió cada 3–5 s**.

### 3.4 No hi ha joc d'equip
Els companys van a la posició de la formació (`posicioBase`) i prou. No hi ha paret, ni rematada de primera, ni desmarcatge demanat.
**Proposta (el canvi amb més impacte en diversió):**
- **Paret** (passo i me la torna en carrera): supera un defensa sense duel directe.
- **Rematada de primera**: qui rep una passada pot xutar sense controlar, amb bonus de potència i risc de fallar.
- **Combinacions amb nom** entre dos jugadors concrets (l'equivalent als xuts bessons).

### 3.5 Un sol defensa per jugada
Ara un xut es resol contra el porter i prou (el pla `no_arriba` és només visual). Falta la cadena.
**Proposta:** els defenses que són al carril del xut o la passada intervenen en ordre (bloqueig → bloqueig → porter).
Cada bloqueig resta potència encara que no l'aturi. Això dona valor a triar **des d'on** es xuta i a la formació.

### 3.6 Recursos i tècniques
- Energia: 500 per jugador, costos de 0 a 200, però no hi ha cap arc de partit (res s'acumula).
- Només 6 dels 10 jugadors tenen tècnica pròpia, i en tenen una.

**Proposta:**
- **Esperit d'equip**: una barra que puja amb duels guanyats, parades i gols, i que es gasta en tècniques grans o en una
  «remuntada» (bonus temporal). Dona història a cada partit.
- 2–3 tècniques per jugador de camp i 2 per porter, cadascuna amb el seu pla propi.

### 3.7 IA sense caràcter
La IA tria entre `regat`/`ganxo` a l'atzar, zigzagueja amb un sinus i està ajustada a «suau».
**Proposta:** arquetips de rival (el que sempre entra fort, el que passa, l'estrella que busca el xut) i equips amb estil.
És també la base del mode història.

## 4. Problemes d'aspecte: per què es veu «artificial»

1. **Figures petites que llisquen sobre un terra realista.** Dues o tres poses que es canvien de cop es llegeixen com a
   retallables. Tsubasa no anima cossos sencers creuant la pista: mostra **un personatge gran i quiet** i mou el fons.
2. **Sempre el mateix decorat** (pavelló lateral, mateixa llum). Falten fons abstractes per als moments forts.
3. **Barreja d'estils**: sprites manga, vectors de reserva, un efecte d'AutoSprite amb un altre traç, una portada d'un altre estil.
4. **Sense música.** `Sfx.ts` són efectes sintetitzats. A Tsubasa la música fa la meitat de l'emoció.
5. **Poca cara.** Els primers plans de cara (decisió, crit de la tècnica, porter que es prepara) haurien de ser el recurs més usat.

**Proposta: un sistema de vinyetes.**
- Cada pla és una **vinyeta composta**: personatge a 60–80 % de l'alçada, fons de línies o degradat amb el color de l'equip,
  panoràmica/zoom lent sobre la imatge fixa, flaix i tremolor al contacte. Les poses de 1024 px que ja tenim serveixen.
- **Vinyetes partides** (atacant a dalt, defensa a baix, VS) per al moment de la decisió.
- Reservar la vista de pista per al patinatge i el minimapa.
- Una **guia d'art** curta (gruix de línia, paleta, ombrejat, mida de la bola) i refer el que no hi encaixi.
- Música: tema de partit, tema de perill, tema de tècnica especial, fanfàrria de gol.

## 5. Preparar el futur

### Mode història
- Equips i jugadors a dades (`src/data/equips.ts` és codi): JSON amb estadístiques, tècniques i arquetip de IA.
- Progressió: experiència per jugador, tècniques que s'aprenen, equipament. Ja hi ha estics i patins amb modificadors.
- Rivals amb estil propi i partits amb condicions (pista petita, àrbitre sever, estrella lesionada).

### Jugador contra jugador
El que ja ajuda: `src/core` no depèn de Phaser i l'atzar va amb llavor (`rng`).
El que cal canviar abans de créixer més:
- **Ordres serialitzables.** Ara els menús criden funcions del motor directament (`on: () => ...`). Han de produir ordres
  `{ tipus, jugador, acció, objectiu }` que el motor aplica; així es poden enviar per xarxa, desar i repetir.
- **Estat no global.** `state` i `tune` són singletons (`rt.ts`); una partida ha de ser una instància.
- **Tria simultània i oculta** al duel (atacant i defensa trien alhora, després es revela): ja és el model natural i
  funciona tant en directe com per torns asíncrons.
- El patinatge en temps real és la part cara de sincronitzar. Com més discret sigui el tram de camp (apartat 3.3), més fàcil.

## 6. Ordre proposat

| Fase | Què | Per què primer |
|---|---|---|
| 1 | Ritme (3.1), lectura del rival i pronòstic (3.2), rival que entra al pla (3.3) | Canvia la sensació amb poc art nou |
| 2 | Paret, rematada de primera, cadena de defenses (3.4, 3.5) | És on neix la diversió tàctica |
| 3 | Esperit d'equip i més tècniques (3.6), arquetips de IA (3.7) | Dona arc al partit i personalitat |
| 4 | Sistema de vinyetes, guia d'art, música (4) | El canvi d'aspecte gran; millor quan el ritme ja és bo |
| 5 | Ordres serialitzables i estat per instància (5) | Abans d'afegir història o PvP |

Cada fase s'ha de provar jugant abans de passar a la següent.

---

## Estat d'implementació

| Fase | Estat | On és |
|---|---|---|
| Patinatge sol (inèrcia, lliscada, embranzida, sense menús sense rival) | Fet | `MatchEngine.actualitzaRitme`, `config.json` (`ritme_*`, `patina_*`) |
| Xut tallat per un jugador de camp | Fet | `DuelResolver.resolBloqueigXut`, `MenuModels.menuBloqueigXut`, pla `bloca` |
| 1. Ritme, lectura del rival, pronòstic, accions situacionals | Fet | `data/plans.json`, `llegeixRival`, `probExit`, `jugadesDe` |
| 2. Paret, passa i remata, combinacions amb nom | Fet | `data/accions.json` (`paret`, `p_remat`, `combo_*`), `rematadaDePrimera` |
| 3. Esperit d'equip, 2 tècniques per jugador, arquetips i estils | Fet | `sumaEsperit`, `data/equips.json` |
| 4. Vinyetes amb colors d'equip, guia d'art, música | Fet (primera passada) | `design/guia-art-vinyetes.md`, `Sfx.musicaEscena` |
| 5. Comandes serialitzables i equips com a dades | Fet | `src/core/Commands.ts`, `data/equips.json` |
| 5. Estat per instància (sense `state`/`tune`/`rng` globals) | **Pendent** | cal per a PvP amb dos partits simultanis; la repetició per llavor + comandes ja és determinista |
| 4. Més vinyetes (panells VS, pan/zoom en imatges fixes) i música pròpia | Pendent | |
