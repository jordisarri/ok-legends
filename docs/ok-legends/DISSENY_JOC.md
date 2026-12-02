# OK Legends — Disseny del joc (regles i mecàniques, tal com són al codi)

> Document generat llegint el codi real: `src/core/*.ts`, `src/data/*.ts`, `data/config.json` i `tests/unit/core.test.ts`.
> Només descriu el que hi ha implementat. Allò dubtós es marca amb **(per confirmar)**.
> Convencions: els noms entre parèntesis són fitxer/funció. Les distàncies són en metres de pista; els temps, en segons.
> Es descriuen sempre els valors actuals de `data/config.json` (columna "Valor").

---

## 1. Visió general i pilars

**Què és.** Joc d'hoquei patins (HC Alpicat contra Rival Olímpic) amb Phaser 4 + TypeScript + Vite. Inspirat declaradament en *Captain Tsubasa III* (comentaris a `accions.ts` i `MatchEngine.ts`): el partit alterna **patinatge en temps real** al radar inferior amb **duels per menús estil JRPG** en temps congelat, i la jugada es resol amb una **cinemàtica narrada** al visor superior.

**Pilars que es dedueixen del codi** (no hi ha cap document de pilars llegit; **(per confirmar)** amb el creative director):

1. **Ritme pausat i llegible** — rellotge que baixa a salts de 10 s (`tick_s`), `vel_global` 0,45, "calma" després de la sacada, pausa automàtica en tenir la bola (`pausa_possessio`), cinemàtiques que només esperen clic al resultat (`Beats.ts`).
2. **Decisió tàctica pedra-paper-tisora** — cada jugada d'atac té un contrari ideal (taula `COUNTER` a `data/accions.ts`).
3. **Gestió d'energia (FRZ)** — cada acció costa energia, que a més rebaixa el rendiment (`factorEnergia`).
4. **Reglament d'hoquei patins fidel** — pista 20x40, regla del patí (gol anul·lat), bully/faceoff (art. 13), targetes blaves/vermelles, lliure directe a partir de la 10a falta, penal, gol d'or.
5. **Dificultat suau i creixent** — la IA rival és més lenta/dèbil al principi i "aprieta" a la 2a part (`TacticsAI.ts`).
6. **Determinisme** — tot l'atzar passa per `rng()` (mulberry32) amb llavor (`rt.ts`); el nucli no toca DOM/canvas/àudio i només emet esdeveniments (`emet()` a `util.ts`). Els tests ho garanteixen (mateixa llavor = mateix partit).

**Arquitectura del nucli** (`MatchEngine.ts`): `state` (objecte pla serialitzable, `rt.ts`), `tune` (proxy de lectura de `data/config.json`), `rng`. Les escenes Phaser (`MatchScene.ts`) criden `pasPartit(dt)` i consumeixen la cua `state.fxq`.

---

## 2. Estructura del partit

### 2.1 Pista i porteries (`types.ts`, `PISTA`)
- Pista 20 x 40 m. Equip 0 (usuari, HC Alpicat) **ataca cap a y = 0** (porteria de dalt, línia y = 3); equip 1 (rival) ataca cap a y = 40 (línia y = 37).
- Mitja porteria = 0,85 m (porteria de 1,70 m). Funcions: `atacPorteriaY(t)`, `defensaPorteriaY(t)`, `avant(t)` (−1 per a l'equip 0, +1 per a l'1).
- Límits de moviment dels jugadors (`mouA`): x ∈ [1, 19], y ∈ [1,2; 38,8].
- Àrea (per a penals): |x − 10| ≤ 4,5 i |y − yPorteria| ≤ 5,4 (`decideixFalta`).

### 2.2 Temps (`MatchEngine.ts`, `pasPartit`, `acabaPart`, `acabaPartit`)
- 2 parts. Cada part: `minuts_part` (20) x 60 = **1200 s de rellotge de joc**, que passen en `durada_part_s` (120) segons reals de patinatge (el rellotge baixa 10 s per cada segon real; s'atura en duels, cinemàtiques i menús).
- **Rellotge pausat**: només corre en mode PATINATGE. Cada `tick_s` (0,6 s reals) el rellotge baixa **10 s** de joc (test: "el rellotge baixa de 10 en 10 segons"). Per tant una part dura 60 tics = **36 s reals de patinatge** (més duels/cinemàtiques, que no compten).
- En DUEL i CINEMATICA el rellotge està congelat.
- Final de la 1a part (`acabaPart`): banner `descans` (2,0 s) i després: `half = 2`, rellotge a 600, **FRZ de tothom a màxim**, **faltes d'equip a 0** (les suspensions i targetes NO es reinicien), formació del rival → `PRESSIO_ALTA`, sacada oficial del **rival** (equip 1, motiu `segona`), i `sceneReq = 'halftime'` (pantalla DESCANS a `MatchScene`).
- Final de la 2a part: si hi ha empat → **gol d'or** (`golden = true`); si no, `acabaPartit()`.
- **Gol d'or**: banner `golDor`, sacada oficial de l'equip 1 (motiu `daurat`). El temps d'or avança 10 s per tic (`goldenT`); el primer gol acaba el partit; si `goldenT >= golden_cap` (120 s de joc = 12 tics = 7,2 s reals) s'acaba el partit **sense guanyador → empat** (`winner = -1`).
- `acabaPartit()`: `winner` = 0/1/−1; `gained` = `victoria`/`derrota`/`empat`; banner `final` (2,2 s); `sceneReq = 'results'`. Des de la pantalla de resultats, clic/Enter reinicia (`nouPartit(); sacadaOficial(0,'inici')`).

### 2.3 Marcador
- `state.score = [equip0, equip1]` (enters). `golMarcat(equip, perPati)` suma 1 i obre cinemàtica `goal` (2,6 s).
- Qualsevol bola solta que creui la línia de gol per davant (|x − 10| ≤ 0,85) compta (`PhysicsRadar.ts`, `pasBola`): per dalt → gol de l'equip 0; per baix → gol de l'equip 1, **sigui qui sigui qui l'ha tocada per última** (no hi ha lògica d'autogol; **(per confirmar)** si és intencionat).
- Estadístiques acumulades (`state.stats`): `xuts[2]`, `duelsGuanyats[2]`, `robades[2]`, `bullies`.

### 2.4 Sacada inicial i després de gol (`sacada`, `sacadaOficial`)
- `nouPartit()` fa `sacada(0)` interna; però `MatchScene` (en iniciar i en reiniciar) crida **`sacadaOficial(0, 'inici')`**: comença l'equip de l'usuari.
- `sacada(equip)`: bola al centre (10,20); `colocaEquip` de tots dos equips en posició de sacada (cadascú a la seva meitat, fondària ≤ 0,42); el sacador és l'**ALA_ESQUERRE** de l'equip (o el primer de pista) col·locat a (10, 20 ± 0,5); li dona la bola (`donaBola`); **tots els jugadors recuperen +100 FRZ** (màx. `maxStamina`); `duelCool = 1,2`; control a l'usuari.
- `sacadaOficial`: cinemàtica `sacada` de **3 beats amb un sol jugador a la pantalla cada vegada**: (0) el sacador sol, l'àrbitre xiula i **espera un clic**; (1) el sacador toca la pilota enrere i ella surt volant cap a la càmera; (2) la vista canvia al **company de pista més endarrerit**, que la rep i la controla. Ja no hi ha variant «entre dos». En acabar, el company queda a (8,5, y del sacador ± 6 m), a més de 4,5 m del sacador (així no surt a la vista), **encarat cap a la porteria rival**, i és el jugador que controla l'usuari.
- En acabar: mode PATINATGE, `duelCool = max(…, pickup_cool)`, i **`calma = calma_sacada_s` (3,5 s)** durant els quals ningú (ni companys, ni rivals, ni porters) es mou sol (`movimentIA` retorna); l'usuari sí.
- Després de gol: treu l'equip que l'ha **encaixat** (`sacadaOficial(1 − equip, 'gol')`). Excepció: si és gol d'or, el partit s'acaba.
- Si no hi ha company per fer la passada (menys de 2 jugadors de pista), es va directe a PATINATGE.

### 2.5 Faltes, targetes, lliures i penals (`DuelResolver.ts`, `MatchEngine.ts`)
- **Origen de la falta**: només en duels **no-xut** (regat/passada) amb defensor i `defAct`, no especials, no passada interceptada i no "embolicada": `rng() < D.foul × (atacant guanya ? 1,4 : 0,6)`. Només hi ha risc amb `d_entrada` (foul 0,30 → 42 % si l'atacant guanya, 18 % si perd) i `d_bloqueig` (0,08 → 11,2 % / 4,8 %). Els xuts mai generen falta.
- `decideixFalta`: `fouls` de l'equip del defensor +1. Si l'acció té `blue` (només `d_entrada`) i `rng() < blue_chance` (0,14): `blue++` del jugador; carta `blue`, o `red` si arriba a **3 blaves**.
- **Què passa després** (`d.after`): 1) si el defensor és **dins la seva àrea** → `penal` (encara que no hi hagi targeta); 2) si no, si `fouls >= free_hit_from` (10) i `(fouls − 10) % free_hit_every (5) == 0` → `free` (lliure directe: 10a, 15a, 20a…); 3) si no → `stop` (el joc continua, l'atacant conserva la bola).
- **Efecte comú** (`aplicaResultat`): l'atacant `stun = 0`; el defensor `stun = 1,4` (si no ha estat expulsat). No s'executa el regat/passada. `clauResultat = 'falta'`.
- **Targetes** (`expulsa`): el jugador surt (`out = true`, posició (−5,−5)). Blava: `susp = blue_seconds` (60 s de PATINATGE) i torna a (1,5; 20). Vermella: `red = true`, i passats `red_seconds` (90) entra un suplent de la banqueta. Un **gol de l'equip en superioritat** allibera un jugador suspès (blava, no vermella) de l'altre equip (`golMarcat`). Els temporitzadors (`temporitzadorsTargetes`) només avancen en PATINATGE.
  - **Avís (per confirmar):** amb les plantilles actuals (5 jugadors per equip i `jugadors_pista = 4`) **no hi ha cap jugador a la banqueta** (`bench = i === 5 || i > jugadors_pista` és fals per a tots), de manera que després d'una vermella **no entra cap suplent** i l'equip juga amb un menys fins al final.
- **Lliure directe / penal** (`iniciaEspecial(tipus, equip)`): llança el millor `XUT` efectiu de l'equip que ataca. Punt de llançament: penal a **5,4 m** de la porteria; lliure a **7,4 m**. Els altres jugadors s'ubiquen a la línia y = 20 (atacants) / y = 21 (defensors); el porter a 0,8 m de la línia. Banner (1,8 s) i duel especial (`special = 'penal' | 'free'`).
  - **Penal**: menú de xut directe (`menuXuts`): x_ras, x_slap i tècniques de xut.
  - **Lliure directe**: dues opcions (`menuEspecial`): **Driblar el porter** (regat o tècnica de regat; el porter respon sempre `k_bloca`; vdef x0,85; si guanya l'atacant → avança 3,2 m i passa a la fase 2: xut amb `bonus_segon_torn` x1,25; si perd → el porter queda amb la bola i l'atacant `stun = 1`) o **Xutar** directament.
  - En duels especials: no hi ha falta, no hi ha penalització de distància (`fDist = 1`), no s'aplica `penal_xut_marcat`, i la probabilitat de xut fora baixa 0,04.
  - La IA en lliure/penal sempre xuta: `x_ras` si dg < 6,5 (el penal sempre), si no `x_cullera` o `x_slap` a l'atzar; amb `ai_prob_signatura` pot triar la tècnica.
- **Regla del patí** (`avalua`, `golMarcat`): una acció amb `skate: true` (`x_pati`, `p_pati`) que acaba en gol → `res = 'anul'` → banner `anul` (2,6 s), emet `GOL_ANULAT`, **no suma** i reinicia amb el **porter de l'equip defensor** amb la bola (`reiniciaAmbPorter`, "lliure indirecte"). El mateix passa si una bola solta marcada `skate` creua la línia.
  - **(per confirmar)** `x_pati` i `p_pati` no apareixen a cap menú d'usuari (`MenuModels.ts`) ni a la IA (`TacticsAI.ts`): semblen actualment **inaccessibles**.
- **Bully** (`iniciaBully(x,y)`, art. 13): es crida (a) en un regat "embolicat" (al lloc de l'atacant), (b) en una aturada del porter amb `bully` (a la cantonada de l'àrea: x = 5,5 o 14,5 segons de quin costat és la bola, a 1,5 m de la línia de porteria). El jugador més proper de cada equip es disputa la bola: guanya qui té més `REG` efectiu x (1 ± `variance`) (empat → l'equip 0). Banner 1,6 s + banner de resultat 1,4 s; després `duelCool = duel_cooldown`.
- **Superioritat** (`equipPowerPlay`): equip amb més jugadors de pista que el rival (només es fa servir en gols per alliberar suspensions).

---

### 2.9 Duel per la pilota solta i passades rivals en vol (`comprovaPilotaSolta`, `iniciaDuelPilota`, `resolPilota`)
- Quan una pilota queda **solta** (rebot, xut fora, pilota rebutjada) l'usuari l'ha d'**anar a buscar movent el seu jugador**: els seus companys no la persegueixen sols, només el rival més proper.
- Si el jugador de l'usuari (`ctrl`) i un rival són els dos a menys de `pilota_solta_radi` (3 m) de la pilota (i ningú no la porta, `duelCool <= 0`, cap dels dos aturat), el joc s'atura (mode DUEL) i **surten tots dos a la part de dalt** amb el menú d'opcions (`menuPilota`, textos a `T.pilota`):
  - **Lluita la pilota** — control d'estic: REG efectiva contra REG del rival.
  - **Arriba primer** — velocitat: PAT contra PAT.
  - **Intercepta la passada** — només si la pilota és una passada rival en vol (`b.recv` del rival): (ENT + BLQ)/2 contra la PAT del receptor.
  - **Deixa-ho** — no fa res; el joc continua i no es torna a obrir el duel fins que passi `duel_cooldown`.
- Resolució (`resolPilota`): cada valor es multiplica per `factorEnergia` i per `1 ± variance`; guanya qui té més (empat per a l'usuari). Qui guanya arriba a la pilota i se la queda (`donaBola`, encarat cap a l'atac); qui perd queda aturat 0,8 s (`stun`, `noPick`). Una intercepció guanyada suma a `stats.robades`. Emet `RECOLLIDA` (guanya l'usuari) o `ROBADA` (guanya el rival).
- Si no hi ha cap rival a prop de la pilota, no s'obre cap menú: només s'ha de patinar fins a ella i es recull sola (radi 1 m).

## 3. Modes de joc i màquina d'estats

`state.mode` pren **tres valors** (`types.ts`): `PATINATGE`, `DUEL`, `CINEMATICA`. (El comentari esmenta GOL i LLIURE_DIRECTE com a estats del GDD, però al codi són cinemàtiques/banners i duels especials, no modes.)

| Mode | Què passa | Rellotge | Entrada | Sortida |
|---|---|---|---|---|
| **PATINATGE** | Temps real al radar. L'usuari mou el jugador `ctrl` tocant un destí (`state.target`); IA mou la resta; física de bola; FRZ; temporitzadors de targetes. | Corre | Inici, fi de jugada, fi de bàner | Duel automàtic (`comprovaDuel`), menú d'acció (`obreMenuAccio` o pausa de possessió) |
| **DUEL** | Temps congelat (només baixa `introT`). Menú JRPG apilat (`state.menu.stack`). Pot ser un duel real (`state.duel`) o el menú tàctic (`duel.kind = 'tactics'`). | Aturat | `iniciaDuel`, `iniciaEspecial` (després del banner), fase 2 de lliure | `atacantDecideix`/`defensorDecideix` → `llancaJugada` → CINEMATICA; `tancaMenu()` → PATINATGE (`duelCool = 0,5`) |
| **CINEMATICA** | El visor superior mostra la jugada en beats (`state.cine`). Tipus (`cine.kind`): `dribble`, `pass`, `shot`, `sacada`, `goal`, `banner`. | Aturat | `llancaJugada`, `golMarcat`, `iniciaBanner`, `sacadaOficial` | Al final de la cinemàtica es crida `cine.despres` (`aplicaResultat`, sacada, etc.) |

**Fluxos principals**
- Duel automàtic: PATINATGE → (rival dins `duel_radius` del portador) → DUEL → CINEMATICA → `aplicaResultat` → PATINATGE (`duelCool = duel_cooldown`).
- Duel per la pilota solta: PATINATGE → (pilota sense portador, el jugador de l'usuari i un rival dins `pilota_solta_radi` de la pilota) → DUEL (`comprovaPilotaSolta`) → resolució immediata `resolPilota` → PATINATGE (`duelCool = duel_cooldown`). Vegeu §2.9.
- Gol: CINEMATICA(`goal`) → CINEMATICA(`sacada`) → PATINATGE.
- Bully: CINEMATICA(banner) → CINEMATICA(banner resultat) → PATINATGE.
- Lliure/penal: CINEMATICA(banner) → DUEL → CINEMATICA → (DUEL fase 2) → CINEMATICA → PATINATGE.

**Beats de les cinemàtiques** (`Beats.ts`, `nombreBeats`): tots els beats avancen sols excepte l'últim (resultat), que espera clic (el primer clic completa el text, el segon tanca). Una pilota en vol no s'accelera ni s'atura amb clics.

| Tipus | Beats | Durades automàtiques (valor actual) |
|---|---|---|
| `shot` | 5 | `beat_auto_s`=1,5 · 0,7x=1,05 · `vol_xut_s`=0,9 · `vol_porteria_s`=1,2 · resultat (clic) |
| `pass` | 4 | 0,9x=1,35 · 0,7x=1,05 · `vol_passada_s`=1,3 · resultat (clic) |
| `dribble` | 4 | 1,5 · 1,5 · 1,5 · resultat (clic) |
| `sacada` | 3 | clic (0) · 1,3 (`vol_passada_s`) · 1,2 (`beat_auto_s·0,8`) |
| `goal` / `banner` | sense beats | durada fixa (`dur`: gol 2,6; descans 2,0; gol d'or 2,6; anul 2,6; final 2,2; bully 1,6/1,4; penal/lliure 1,8) |

**Menú d'acció**
- Amb la bola de l'usuari: la **pausa de possessió** (`pausa_possessio = 1`) obre una vegada el menú d'atac en cada possessió nova quan `duelCool <= 0` (`menuOferit`). També el botó ACCIÓ/PAUSA (`obreMenuAccio`): amb bola → menú d'atac (el duel pren un defensor només si és a < 1,5 x `duel_radius` = 3,3 m); sense bola → menú de **tàctica** (canvi de formació).
- Menú d'atac (`menuAtac`): **amb defensor a prop** (`marcat`: si el duel no és manual o el rival és a < 3,3 m): Regat · Passada forçada · Xut forçat · tècniques signatura. **Lliure**: Passar (`p_rasa`) · Xutar (només si és a la meitat d'atac; submenú `x_ras`/`x_slap`) · tècniques · Avançar (només manual, tanca el menú). Les passades queden desactivades amb menys de 2 jugadors de pista. Les tècniques s'habiliten només si `stamina >= cost` (`potUsar`).
- Passada: amb més d'un company el destí es tria **tocant el company al mapa** (`state.eligeixCompany`, `triaCompany`); amb un sol company s'agafa automàticament.

---

## 4. Equips, jugadors, estrelles, porters i estadístiques

### 4.1 Equips (`data/equips.ts`, `creaEquip`)
- Quatre jugadors de pista + porter per equip (5 jugadors, índex 0 = porter). `jugadors_pista` = 4 (rang 1–4): amb valors menors els jugadors de més índex van a la banqueta.
- Formació de l'usuari inicial: `QUADRAT_2_2`; rival: `ROMBE_1_2_1` (i `PRESSIO_ALTA` a la 2a part).
- Colors i nom de l'equip de l'usuari es trien al títol (`OPCIONS`). El rival evita colors confusos (`kitRival`).

### 4.2 Estadístiques (`accions.ts`, `equipament.ts`, `consultes.ts`)
| Codi | Significat | S'usa a |
|---|---|---|
| PAT | Patinatge | Velocitat; regat `ganxo`; `conduir`; defensa `d_marcatge` |
| REG | Regat / control d'estic | `regat`, `ganxo`, `x_cullera`, `p_pati`; bully |
| PAS | Passada / precisió | Passades; `x_ras`; probabilitat de xut fora |
| XUT | Xut | Xuts |
| BLQ | Bloqueig | `d_bloqueig` |
| ENT | Entrada / robatori | `d_entrada` |
| BLC | Blocar (porter) | `k_bloca` |
| DES | Desviar (porter) | `k_desvia`, `sig_adam` |

(`types.ts` descriu en comentari altres noms de camps com `potenciaXut`, `forcaFisica`, `reflexosPorter`; el codi real només fa servir els codis de la taula.)

- **Estadística efectiva** (`efectiva(p,k)`) = `stats[k] + stick.statModifiers[k] + skates.statModifiers[k]` (sense límit superior).
- **Energia / FRZ**: `maxStamina` 500 per a tots. **Factor d'energia** = `0,6 + 0,4 x stamina/maxStamina` (rang 0,6–1,0).
- **Equipament** (`equipament.ts`, `EQUIP`):
  - Estics: `freixe` REG+4 XUT−2 · `carboni` XUT+5 PAS+2 · `fibra` PAS+3 REG+2.
  - Patins: `tova88` REG+3 PAT−2 · `mixta92` BLQ+2 · `dura95` PAT+5 REG−2.
  - Camps com `shaftMaterial`, `bladeCurve`, `wheelHardness` són descriptius (no tenen efecte al nucli llegit).

### 4.3 Plantilles amb estadístiques efectives (base + estic + patins)
**HC Alpicat (equip 0, usuari)**
| Jugador | Rol (slot) | Personalitat | Estic / Patins | PAT | REG | PAS | XUT | BLQ | ENT | BLC | DES | Tècnica |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Adam #1 | PORTER | Fred i calculador | fibra / tova88 | 48 | 55 | 58 | 55 | 65 | 60 | 78 | 74 | `sig_adam` |
| Teo #4 | TANCA (slot 0) | Contundent | carboni / dura95 | 67 | 58 | 68 | 81 | 72 | 74 | – | – | `sig_teo` |
| Arnau #2 | ALA_ESQUERRE (slot 1) — **estrella** | L'estrella | freixe / tova88 | 74 | 85 | 66 | 60 | 55 | 55 | – | – | `sig_arnau` |
| Pol #10 | ALA_DRET (slot 2) | Tècnic | fibra / mixta92 | 70 | 74 | 79 | 60 | 60 | 56 | – | – | cap |
| Kenneth #9 | PIVOT (slot 3) | Fred i calculador | carboni / mixta92 | 60 | 68 | 72 | 75 | 62 | 78 | – | – | `sig_kenneth` |

**Rival Olímpic (equip 1)**
| Jugador | Rol (slot) | Personalitat | Estic / Patins | PAT | REG | PAS | XUT | BLQ | ENT | BLC | DES | Tècnica |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Zeno #1 | PORTER | Mur | fibra / tova88 | 48 | 53 | 55 | 52 | 62 | 60 | 72 | 68 | cap |
| Ragnar #5 | TANCA (slot 0) | Dur | carboni / dura95 | 65 | 60 | 64 | 75 | 70 | 72 | – | – | `sig_ragnar` |
| Dante #8 | ALA_ESQUERRE (slot 1) — **estrella** | L'estrella | carboni / mixta92 | 70 | 68 | 64 | 79 | 56 | 55 | – | – | `sig_dante` |
| Orion #11 | ALA_DRET (slot 2) | Ràpid | freixe / dura95 | 77 | 68 | 64 | 56 | 56 | 54 | – | – | cap |
| Lucian #6 | PIVOT (slot 3) | Físic | freixe / mixta92 | 58 | 66 | 64 | 64 | 64 | 76 | – | – | cap |

(Valors efectius calculats a partir de `equips.ts` + `equipament.ts`; els rols de camp tenen BLC/DES = 0 base.) L'"estrella" de cada equip és l'ala esquerra (comentari a `creaEquip`: només ella es distingeix pel cabell). El camp `personality` és informatiu; **no es llegeix a cap fórmula del nucli (per confirmar** si s'usa a la UI/narrador).

### 4.4 Tècniques signatura (`accions.ts`)
Copien una acció base ("base") i la milloren; exigeixen **energia completa del seu cost** per habilitar-se (`potUsar`).
| Id | Jugador | Nom | Base | Stat | Cost | Mult | Efecte (`effect`) |
|---|---|---|---|---|---|---|---|
| `sig_arnau` | Arnau | Aixecada Fantasma | `regat` | REG | 180 | 1,45 | `AIXECADA_IMPARABLE` |
| `sig_teo` | Teo | Fuetada de Mitja Pista | `x_slap` | XUT | 200 | 1,42 | `XUT_ATURADOR` |
| `sig_kenneth` | Kenneth | Rebot de Tanca | `p_tanca` | PAS | 120 | 1,40 | `REBOT_TANCA` (+ `bank`) |
| `sig_adam` | Adam (porter) | Estirada Fulminant | `k_desvia` | DES | 160 | 1,40 | `REFUS_DIRIGIT` |
| `sig_ragnar` | Ragnar | Ganxo Olímpic | `ganxo` | PAT+REG (mitjana) | 170 | 1,40 | `AIXECADA_IMPARABLE` |
| `sig_dante` | Dante | Canonada | `x_slap` | XUT | 190 | 1,38 | `XUT_ATURADOR` |

Efectes **implementats** al nucli:
- `AIXECADA_IMPARABLE`: si el defensor respon `d_bloqueig`, el bonus tàctic és com a mínim +50 % (`avalua`).
- `XUT_ATURADOR`: el factor de distància usa la fórmula de la fuetada (`dist_slap_llunya`, `penal_distancia_slap`) en lloc de la del xut normal.
- `REBOT_TANCA` i `REFUS_DIRIGIT` **no tenen cap lògica específica al nucli** (només `bank: true` fa que `llancaPassada` apunti al mirall de la tanca); si tenen efecte visual/narratiu, és a la UI **(per confirmar)**.

### 4.5 Porters
- Porter = `players[0]` de cada equip (`porterDe`). No compta com a "jugador de pista"; no pot ser portador de duel (`comprovaDuel` el descarta).
- Moviment: segueix la x de la bola dins [8,2; 11,8], y fixa a 0,8 m de la línia de gol, velocitat 4,2.
- Quan té la bola (després d'aturada o rebot), manté `hold = 1,1 s` (1,0 s després d'un gol anul·lat) i després **reparteix** (`porterRepartix`): passada `p_rasa` al company més avançat (millor `−y` o `y` menys 0,1 x distància).
- Accions: `k_bloca` (cost 0) i `k_desvia` (cost 70) + signatura (només Adam). L'usuari tria la defensa del porter quan és el rival qui xuta (`menuPorter`).

---

## 5. Sistema d'accions (`data/accions.ts`)

### 5.1 Catàleg d'accions
`kind`: `dribble` | `pass` | `shot` | `def` | `keeper`. `Cost` en punts de FRZ (sobre 500). `Foul` = coeficient de falta base. "Disp." = on és accessible.

| Id | Nom | Cat. | Stat | Cost | Mult | Foul | Particularitat | Disp. |
|---|---|---|---|---|---|---|---|---|
| `regat` | Regat | DRIBBLE | REG | 90 | 1,10 | 0 | | Usuari (duel amb defensor); IA |
| `ganxo` | Ganxo / Protecció | DRIBBLE | PAT+REG (mitjana) | 70 | 1,05 | 0 | | Només IA (no és als menús) |
| `conduir` | Protegir | DRIBBLE | PAT | 0 | 0,90 | 0 | Gratuïta; guanya 1,6 m | Només IA (fallback) |
| `passada_forcada` | Passar | PASS | PAS | 60 | 0,95 | 0 | Amb defensor | Usuari (duel); IA |
| `p_rasa` | Passar | PASS | PAS | 10 | 1,05 | 0 | Lliure | Usuari (lliure); IA; porter |
| `p_aixecada` | Passada aixecada | PASS | PAS | 50 | 1,00 | 0 | | Només IA (8 %) |
| `p_tanca` | Passada a la tanca | PASS | PAS | 60 | 1,10 | 0 | `bank` (rebot al mirall) | Només IA; base de `sig_kenneth` |
| `p_pati` | Passada amb el patí | PASS | REG | 30 | 1,00 | 0 | `skate` | **No accessible (per confirmar)** |
| `xut_forcat` | Xutar | SHOOT | XUT | 130 | 1,00 | 0 | Amb defensor; +0,08 prob. fora | Usuari (duel); IA |
| `x_ras` | Xut ràpid | SHOOT | XUT+PAS (mitjana) | 70 | 0,95 | 0 | Més precisió | Usuari; IA |
| `x_slap` | Xut potent | SHOOT | XUT | 150 | 1,30 | 0 | +0,06 prob. fora; fuetada | Usuari; IA |
| `x_cullera` | Xut de cullera | SHOOT | XUT+REG (mitjana) | 100 | 1,10 | 0 | | Només IA |
| `x_pati` | Rematada amb el patí | SHOOT | XUT | 60 | 1,25 | 0 | `skate` (gol = anul·lat) | **No accessible (per confirmar)** |
| `d_entrada` | Entrada | DEFENSE | ENT | 90 | 1,15 | 0,30 | `blue` (pot donar targeta) | Usuari i IA (no si la passada és interceptada) |
| `d_bloqueig` | Bloquejar | DEFENSE | BLQ | 60 | 1,05 | 0,08 | | Usuari i IA |
| `d_marcatge` | Marcar | DEFENSE | PAT | 0 | 0,95 | 0 | Sense risc | Usuari i IA |
| `k_bloca` | Aturar | GOALKEEPER | BLC | 0 | 1,05 | 0 | | Porter |
| `k_desvia` | Desviar | GOALKEEPER | DES | 70 | 1,10 | 0 | Deixa rebot sempre que no hi ha gol | Porter |
| `sig_*` | Vegeu 4.4 | | | 120–200 | 1,38–1,45 | 0 | `sig: true` | Si `stamina >= cost` |

`ACT[...].base` indica quina acció "copia" una signatura (s'usa per a la taula COUNTER i per a la distància/probabilitat de fora).

### 5.2 Costos i energia
- En decidir, **l'atacant paga el cost** (`stamina = max(0, stamina − cost)`) abans que el defensor respongui; el defensor paga el seu quan tria (`defensorDecideix`; la IA ho fa a `atacantDecideix`).
- Les accions bàsiques **sempre** es poden fer encara que falti FRZ (es gasta el que queda); només les `sig` exigeixen tot el cost per habilitar-se (només a la UI: `potUsar`; `atacantDecideix` no ho comprova — la IA ho comprova a `planificaAtacIA`/`triaDefensaIA`). Test: "amb 0 de FRZ sempre queda alguna opció disponible".
- **El cost es descompta abans de calcular `factorEnergia`**, per tant una acció cara abaixa el rendiment del mateix duel (p. ex. `x_slap` des de 500 → 350: factor 0,88 en lloc de 1,0). (Observació derivada de l'ordre del codi.)
- FRZ passiva (només en PATINATGE, `pasPartit`): −`frz_patinar` (1,0/s) mentre es mou a velocitat > 1; +`frz_recupera` (3,5/s) en estar aturat. +100 a cada sacada; ple al descans.

### 5.3 Resolució dels duels (`DuelResolver.ts`, `avalua`)

**Variables**
- `A` = acció d'atac, `base = A.base || atkAct`; `D` = acció de defensa; `valorStat(p, s)` = `efectiva(p,s)` o la mitjana si `s` és llista.
- `E(p) = factorEnergia(p) = 0,6 + 0,4 x stamina/maxStamina`.
- `nivell = nivellIA()` (0–1, secció 6).

**Valor d'atac**
```
bonus   = COUNTER[base][defAct] (en %, 0 si no hi és)
          si A.effect == AIXECADA_IMPARABLE i defAct == d_bloqueig: bonus = max(bonus, 50)
V_atk   = valorStat(att, A.stat) x A.mult x E(att) x (1 + bonus/100)
          x forcaAtacIA()                       (només si l'atacant és de l'equip 1)
          x bonus_segon_torn (1,25)             (si phase == 2, xut després de driblar el porter)
          x penal_xut_marcat (0,92)             (xut no especial amb rival a < 3 m)
```
**Valor de defensa** (0 si no hi ha defensor o no ha triat acció)
```
fDist   = 1                                      (no xut, o xut especial)
          xut normal: 1 + penal_distancia_xut(0,025) x max(0, dg − dist_xut_llunya(7))
          x_slap o XUT_ATURADOR: 1 + penal_distancia_slap(0,01) x max(0, dg − dist_slap_llunya(16))
          limitat a penal_distancia_max (1,4)
          dg = distància de l'atacant al centre de la línia de gol (10, yPorteria)
V_def   = valorStat(def, D.stat) x D.mult x E(def) x fDist
          x lerp(0,9; 1; nivell)                 (només si el defensor/porter és de l'equip 1)
          x 0,85                                 (regat especial contra el porter)
```
**Variància**: `V_atk *= 1 + (rng()·2 − 1)·variance` i `V_def` igual, de forma independent (`variance` = 0,12, ±12 %).

**Duels no-xut (regat, passada)**
- `win = !def || !defAct || V_atk > V_def`.
- **Embolicada** (només `kind dribble`, no especial): si `|V_atk − V_def| / max(V_atk, V_def, 1) < bully_embolic (0,04)` → `res = 'embolicada'`, `win = false` → bully.
- Falta: vegeu 2.5.

**Xuts**
```
marge = V_def − V_atk
pFora = clamp( 0,05 + max(0, dg − 8)·0,012 − (PAS_efectiva(att) − 60)·0,002
               + 0,06 si base == x_slap + 0,08 si base == xut_forcat − 0,04 si xut especial , 0 , 0,4 )
ordre: 1) rng() < pFora            → 'fora'
       2) V_atk > V_def            → 'goal' (o 'anul' si A.skate)
       3) defAct base == k_desvia  → 'rebound'
       4) marge < rebound_margin (15) o (defAct == k_bloca i base == x_slap) → 'rebound'
       5) altrament                → 'save'
bully = (res == 'save') i rng() < bully_aturada (0,5)
pal   = (res == 'rebound') i marge < 4 i rng() < 0,7        (només canvia el text/clau 'pal'; la sortida segueix sent rebot)
```
Observació: la taula `COUNTER` de `xut_forcat` i `x_*` es defineix amb claus de porter (`k_*`) per als xuts de pista i amb claus `d_*` per a `xut_forcat`; com que el defensor d'un xut és sempre el porter (`k_*`), el bonus de `xut_forcat` **mai s'aplica** (és 0) **(per confirmar** si és voluntari).

**Exemple numèric** (variància 0, FRZ plena, sense marcatge): Teo `x_ras` a 8 m contra Zeno `k_bloca`: atac = mitjana(XUT 81, PAS 68) = 74,5 x 0,95 x (1 + 10 %) = 77,9; defensa = 72 x 1,05 x fDist (1 + 0,025·(8−7) = 1,025) = 77,5 → gol per marge de 0,4 (si no s'ha activat `pFora` ≈ 3,4 %: 0,05 − (68−60)·0,002).

### 5.4 Taula pedra-paper-tisora (`COUNTER`, bonus % a l'atac)
| Atac \ Defensa | `d_entrada` | `d_bloqueig` | `d_marcatge` |
|---|---|---|---|
| `regat` | −15 | +15 | 0 |
| `ganxo` | +10 | 0 | −15 |
| `conduir` | −10 | +5 | +10 |
| `passada_forcada` | +20 | −30 | −5 |
| `xut_forcat` | +15 | −30 | −10 (no aplicable: defensa = porter) |
| `p_rasa` | +10 | −25 | 0 |
| `p_aixecada` | +10 | +25 | −5 |
| `p_tanca` | +10 | +20 | +15 |
| `p_pati` | 0 | +15 | +5 |

| Atac \ Porter | `k_bloca` | `k_desvia` |
|---|---|---|
| `x_ras` | +10 | 0 |
| `x_slap` | −15 | +10 |
| `x_cullera` | +15 | −10 |
| `x_pati` | −10 | 0 |

Les signatures hereten la fila de la seva `base` (`sig_arnau`→`regat`, `sig_teo`/`sig_dante`→`x_slap`, `sig_kenneth`→`p_tanca`, `sig_ragnar`→`ganxo`). `sig_adam` com a defensa no té fila pròpia: bonus 0 (el bonus es busca per l'atacant, i la clau `sig_adam` no existeix a `COUNTER`), tot i que `base` seva és `k_desvia` per a la regla del rebot i s'hi aplica `(ACT[defAct].base||defAct)==='k_desvia'`.

Lectura de la taula: com més baix (negatiu) el bonus, millor opció per al defensor. La IA, quan "llegeix", tria l'opció amb el bonus més baix.

### 5.5 Aplicació del resultat (`aplicaResultat`, `resultatXut`)
Sempre: `duel = null`, `mode = PATINATGE`, `duelCool = duel_cooldown` (3,5). Ordre: targeta → falta → especial → embolicada → regat/passada/xut.

**Regat** (`regat`, `ganxo`, `conduir`, signatures de regat)
- Guanya: l'atacant avança **2,8 m** (`conduir` 1,6 m) cap a la porteria rival, es desplaça 0,9 m lateralment cap a l'altre costat del defensor, rep un impuls endavant (`avancaSol`), el defensor `stun = 1,8`. `duelsGuanyats[att]++`.
- Perd: el defensor rep la bola (`donaBola`), l'atacant `stun = 1,5`, `robades[def.team]++`.
- Sense defensor/acció: guanya automàticament.

**Passada** (`wall`, el cas de "paret", és codi sense cap acció que l'activi **(per confirmar)**)
- Guanya o sense defensor: el receptor rep la bola (`donaBola(target)`) al lloc on és.
- Perd: el defensor (o el qui ha tallat la passada) rep la bola, atacant `stun = 1,2`, `robades++`.
- Una passada pot ser **interceptada**: `rivalTallaPassada` busca el rival de pista més proper al segment atacant→receptor (a < `intercepta_radi` = 2,2 m i amb projecció entre 0,10 i 0,95 del recorregut); ell és el defensor i no pot fer falta ni usar `d_entrada`. Si no hi ha tallador però hi ha un rival a < 4 m de l'atacant, aquest és el defensor.
- `llancaPassada` (passades de porter i reparticions): bola a `pass_speed` (13 m/s) cap a la posició predita del receptor (+0,4 s de velocitat); `bank` apunta al mirall de la tanca; el passador no pot recollir-la durant 0,6 s.

**Xut** (`resultatXut`: `att.stun = 0,6`, `lastShooter = att`)
| Resultat (`d.res`) | Efecte |
|---|---|
| `goal` | Bola a la porteria; `golMarcat(att.team, false)` |
| `anul` | Gol per acció `skate`: `golMarcat(att.team, true)` → bàner, sense gol, reinicia amb el porter rival |
| `fora` | Bola solta a la tanca del fons (x = 10 ± 3–8, a 0,6 m darrere la línia, velocitat cap a la tanca 7–10 m/s); `noPick = 0,4` a tirador i porter; emet `FORA` |
| `save` | Emet `ATURADA`. Amb `bully` (50 %): bully a la cantonada de l'àrea. Sense: el porter agafa la bola |
| `rebound` | Rebot viu: bola solta a x = 10 ± 3,5, a 1,5–5 m de la línia; `noPick = 0,5` a tirador i porter; emet `REBOT_VIU` |

Els xuts incrementen `stats.xuts[equip]` en `llancaJugada`.

---

## 6. IA tàctica i moviment (`TacticsAI.ts`, `MatchEngine.ts`)

### 6.1 Dificultat dinàmica
```
nivellIA = (half >= 2) ? 1 : clamp((playT − ai_ramp_start) / ai_ramp_len, 0, 1)     // ai_ramp_start 45, ai_ramp_len 60
velocitatIA = lerp(ai_speed_min 0,72 ; ai_speed_max 0,90 ; nivell)   // multiplica la velocitat de l'equip 1
forcaAtacIA = lerp(ai_atk_min 0,82 ; ai_atk_max 0,95 ; nivell)       // multiplica V_atk de l'equip 1
probLecturaIA = lerp(ai_read_min 0,10 ; ai_read_max 0,35 ; nivell)   // prob. d'escollir la contra ideal
defensa_equip1 *= lerp(0,9 ; 1 ; nivell)                              // a V_def
```
`playT` = segons acumulats en PATINATGE (no es reinicia). **Observació derivada**: una part dura només ≈ 36 s de PATINATGE (60 tics x 0,6 s), de manera que a la 1a part `playT` no arriba a 45 i el nivell és ≈ 0; a la 2a part és 1. La rampa (`ai_ramp_len`) només tindria efecte amb `minuts_part` més gran. **(per confirmar** que és la intenció).

### 6.2 Moviment (`movimentIA`, `posicioBase`, `colocaEquip`)
- Mou tots els jugadors excepte el `ctrl` de l'usuari. No fa res durant `calma`.
- **Posició base** (`posicioBase`): per a cada jugador amb `slot` s'agafa `FORM[formació][slot] = [lateral, fondària]`:
  `d = fondària + (fondariaBola − 0,5)·0,5 + (0,06 si l'equip té la bola)`; a la sacada `d = min(d, 0,42)`; `d` limitat a [0,10; 0,92]; `x = 2 + lateral·16`; `y = 37 − d·34` (equip 0) o `3 + d·34` (equip 1).
- Formacions (`FORM`; ordre TANCA, ALA_ESQUERRE, ALA_DRET, PIVOT): `QUADRAT_2_2`, `ROMBE_1_2_1`, `PRESSIO_ALTA`, `CONTRAATAC`. L'usuari pot canviar la seva des del menú de tàctica (només sense bola, `menuTactica`).
- Cada jugador: si porta la bola → `portadorIA`; si és el receptor d'una passada → va cap a la bola prevista (x1,05); si la bola és solta → persegueix qui és més a prop; si el rival té la bola → el defensor més proper **pressiona** (cap a un punt entre el portador i la pròpia porteria: x → centre 15 %, y → porteria 12 %); la resta, a la posició base. Velocitat de moviment sense bola = `velocitat(p)` x 0,9 (x `vel_usuari_factor` 0,92 per als companys de l'usuari).
  - El rival només pressiona si és a `< ai_press_radius x (0,6 + 0,4·nivell)` (6 x 0,6 = 3,6 m a nivell 0; 6 m a nivell 1); els companys de l'usuari sempre pressionen (el més proper). **Pilota solta**: només la persegueix el rival més proper; els companys de l'usuari **no la persegueixen sols** (l'usuari l'ha d'anar a buscar movent el seu jugador).
- **Velocitat** (`velocitat`): `(speed_base + speed_stat·PAT_efectiva/100) x vel_global` (= (4 + 3·PAT/100)·0,45); x `velocitatIA` si és equip 1; x `carry_penalty` (0,92) si porta la bola; x 0,35 si `stun > 0`. Exemple: PAT 74 → 2,8 m/s (uns 14 s per creuar la pista sense pilota).
- **Moviment físic** (`mouA`): acceleració suau (k = 9/60 per pas), velocitat màxima limitada a `d·4` per frenar en arribar; parat si d ≤ 0,2.
- Porter: veure 4.5.
- **Portador de l'IA** (`portadorIA`): camina cap a (10 + 3,5·sin(0,7·t), 6 m davant de la porteria); si un rival és a < 5 m, es desvia ±4 m en x. Cada `ai_act_interval` (3,2 s) i amb `duelCool <= 0` en PATINATGE, si no hi ha rival a < `duel_radius + 0,2`, fa `jugadaLliureIA`.
- `jugadaLliureIA`: si la distància a la porteria ≤ `ai_shot_dist` (12) i `playT > ai_ramp_start x 0,5` (22,5 s) → xut forçat (`iniciaDuel(c, null, false, 'shot')`); si no, amb prob. `ai_prob_passada` (0,3) i company desmarcat → passada.

### 6.3 Decisions del rival (`planificaAtacIA`, `triaDefensaIA`)
**Atac** (en ordre, el primer que s'activa):
1. Duel forçat de passada (`forcat == 'pass'`): passada `p_aixecada` (8 %, `ai_prob_aixecada`) o `p_rasa` (75 % de la resta) o `p_tanca` (25 %).
2. Xut (duel forçat de xut, o especial): si és especial → `x_ras` (dg<6,5) o `x_cullera`/`x_slap`; si no → `x_ras` (dg<7), `x_cullera`/`x_ras` (dg<12), `x_slap` (resta). Amb prob. `ai_prob_signatura` (0,3) i signatura de xut pagable → s'usa.
3. Sense forçat i `dg ≤ ai_shot_dist + 2` (14) i `playT > 22,5`: si està marcat → `xut_forcat`; si no, la mateixa selecció de xut que a 2.
4. Amb prob. `ai_prob_xut_lluny` (0,25) i company desmarcat més avançat (`objectiuPassada`; rival a ≥ 3 m): passada (`passada_forcada` si marcat; si no triaPassadaIA). (El nom del paràmetre suggereix xut, però el codi fa una passada **(per confirmar)**.)
5. Si no, regat: `regat` (2/3) o `ganxo` (1/3); amb 30 % signatura de regat.
- Si l'acció triada és `sig` i no es pot pagar, es canvia a `conduir` (en la pràctica `signatura()` ja filtra per energia).

**Defensa** (`triaDefensaIA`): els candidats són les accions del pool (`POOL_DEF = d_entrada, d_bloqueig, d_marcatge`; `POOL_PORTER = k_bloca, k_desvia`) sense `d_entrada` si la passada és interceptada. Amb prob. `probLecturaIA` tria el candidat amb **el valor més baix a `COUNTER`** (la millor contra); si no, a l'atzar; si surt `d_entrada` amb prob. `ai_prob_entrada_suau` (0,6) es canvia per `d_marcatge`. Quan l'atacant usa una signatura de regat sense altra consideració i el duel és especial, el porter respon `k_bloca`.

### 6.4 Control de l'usuari (`actualitzaControl`)
- Si l'equip té la bola en mans d'un jugador de pista, el `ctrl` és el portador.
- Si no, el `ctrl` és el jugador de pista més proper a la bola (o al portador rival), però només es canvia si el nou és **> 2,0 m** més proper que l'actual (histèresi), o si l'actual és fora/banqueta.
- L'usuari dona un destí (`state.target`); el jugador s'hi mou; sense destí frena (v x 0,88 per pas).

---

## 7. Control de bola, recollida i cooldowns

### 7.1 Bola (`PhysicsRadar.ts`)
- **Portada**: la bola va a 0,75 m davant del jugador (0,5 m del porter) segons la seva orientació `hd`, limitada a la pista.
- **Lliure**: avança amb la seva velocitat; fricció `v *= max(0, 1 − ball_friction·dt)` (0,35/s); rebota contra la tanca amb coeficient `ball_bounce` (0,82), radi de bola 0,15 i cantonades arrodonides de radi `corner_radius` (2 m). Emet `REBOT_TANCA` si la velocitat prèvia > 2,5 i el canvi > 0,3.
- **Gol**: la bola creua y = 3 o y = 37 per davant, amb |x − 10| ≤ 0,85 → `golMarcat`. La xarxa és sòlida per darrere (|x − 10| < 0,95; rebota entre y 2,2–3 i 37–37,8).
- **Recollida** (`pasBola`): només si la bola és lliure. Cada jugador actiu (no `out`/`bench`) amb `noPick <= 0` pot recollir-la si és dins del seu radi: **1,0 m** (jugador), **1,4 m** (receptor d'una passada, `ball.recv`), **1,25 m** (porters). Es dona a la més propera. Emet `RECOLLIDA` (`robada` si era de l'altre equip).
- `donaBola(p)`: `carrier = p`, `recv = null`, `lastTeam = p.team`, `act = 0`, torna a oferir el menú, **`duelCool = max(duelCool, pickup_cool)`**; si és porter, `hold = 1,1`.

### 7.2 Cooldowns i temporitzadors
| Temporitzador | Valor | On s'estableix |
|---|---|---|
| `duelCool` després de rebre la bola | ≥ `pickup_cool` (2,0) | `donaBola` |
| `duelCool` després d'un duel | `duel_cooldown` (3,5) | `aplicaResultat`; bully |
| `duelCool` després de tancar menú | 0,5 | `tancaMenu` |
| `duelCool` a la sacada | 1,2 (i `pickup_cool` en acabar la cinemàtica) | `sacada`, `sacadaOficial` |
| `duelCool` després de reiniciar amb porter / de lliure | 1,0 / 1,5 | `reiniciaAmbPorter`, `iniciaEspecial` |
| `noPick` passador | 0,6 | `llancaPassada` |
| `noPick` tirador i porter | 0,5 (rebot) / 0,4 (fora) | `resultatXut` |
| `stun` guanyador/perdedor | 1,8 defensor (regat guanyat), 1,5 atacant (regat perdut), 1,6 (paret guanyada), 1,2 (passada perduda), 1,4 defensor en falta, 0,6 tirador | `aplicaResultat` |
| `calma` | `calma_sacada_s` (3,5) | `sacadaOficial` |
| `hold` del porter | 1,1 / 1,0 | `donaBola`, `reiniciaAmbPorter` |
| `introT` (menú no clicable) | 0,45 duel; 0,5 lliure; 0,4 fase 2; 0,25 tàctica | `iniciaDuel`… |

- **Duel automàtic** (`comprovaDuel`): el portador (no porter, `stun <= 0`, `duelCool <= 0`) obre un duel amb el rival de pista més proper (sense `stun`) a `< duel_radius` (1,7 m).
- **Orientació del portador**: qui recupera la pilota (`donaBola`) o acaba de passar-la (`miraAtac`) queda **encarat cap a la porteria rival** (`hd` = −π/2 l'equip 0, +π/2 el rival), i mentre porta la pilota `mouA` no li canvia l'`hd`: la pilota és sempre davant seu, encara que es mogui enrere o de costat. A la vista de dalt el portador es dibuixa sempre mirant cap a l'atac.
- **Jugadors amb `stun > 0`** es mouen a 0,35 x i no poden iniciar duels ni ser-ne defensor automàtic.

---

## 8. Paràmetres de `data/config.json` (tuning)

Format de cada entrada: `{ value, min, max, step, [desc] }`. `tune.<clau>` llegeix `value` en viu (`rt.ts`).

| Clau | Valor | Min–Max | Què fa | Categoria |
|---|---|---|---|---|
| `seed` | 1 | — (nombre simple) | Llavor de l'RNG; `?seed=` a l'URL la sobreescriu (`seedFrom`) | gate |
| `volume` | 0,5 | 0–1 | Volum general (`Sfx.ts`) | feel |
| `golden_cap` | 120 | 30–600 | Segons de joc màxims del gol d'or abans d'acabar en empat | gate |
| `speed_base` | 4 | 2–8 | Velocitat base (m/s) | feel |
| `speed_stat` | 3 | 0–6 | Velocitat afegida per 100 de PAT | curve |
| `carry_penalty` | 0,92 | 0,6–1 | Multiplicador de velocitat del portador | feel |
| `duel_radius` | 1,7 | 1–4 | Radi (m) en què un rival obre un duel | feel |
| `pilota_solta_radi` | 3,0 | 1,5–5 | Radi (m) al voltant de la pilota solta en què l'usuari i un rival obren el duel per la pilota | feel |
| `duel_cooldown` | 3 | 0–12 | Segons sense duels després d'una jugada | gate |
| `variance` | 0,12 | 0–0,3 | Variació ± aplicada a V_atk, V_def i bully | curve |
| `rebound_margin` | 15 | 0–40 | Marge V_def−V_atk per sota del qual una aturada és rebot | curve |
| `ball_friction` | 0,35 | 0–1,5 | Fricció de la bola lliure | feel |
| `ball_bounce` | 0,82 | 0,3–1 | Elasticitat del rebot a la tanca/xarxa | feel |
| `pass_speed` | 13 | 6–24 | Velocitat (m/s) de les passades llançades | feel |
| `corner_radius` | 2 | 1–3 | Radi de les cantonades arrodonides | feel |
| `free_hit_from` | 10 | 2–20 | Falta d'equip a partir de la qual hi ha lliure directe | gate |
| `free_hit_every` | 5 | 1–10 | Cada quantes faltes més es repeteix el lliure | gate |
| `blue_chance` | 0,14 | 0–1 | Prob. de targeta blava en una entrada que és falta | curve |
| `blue_seconds` | 60 | 10–120 | Durada de la suspensió per blava | gate |
| `red_seconds` | 90 | 20–240 | Temps abans que entri suplent després de vermella | gate |
| `ai_ramp_start` | 45 | 0–120 | Segons de `playT` abans que la IA comenci a créixer; també (x0,5) llindar perquè xuti | gate |
| `ai_ramp_len` | 60 | 10–180 | Durada de la rampa de dificultat de la IA | gate |
| `ai_speed_min` | 0,72 | 0,4–1,2 | Velocitat IA a nivell 0 | curve |
| `ai_speed_max` | 0,90 | 0,4–1,3 | Velocitat IA a nivell 1 | curve |
| `ai_atk_min` | 0,82 | 0,5–1,2 | Multiplicador d'atac IA a nivell 0 | curve |
| `ai_atk_max` | 0,95 | 0,5–1,3 | Multiplicador d'atac IA a nivell 1 | curve |
| `ai_read_min` | 0,10 | 0–1 | Prob. de llegir la contra a nivell 0 | curve |
| `ai_read_max` | 0,35 | 0–1 | Prob. de llegir la contra a nivell 1 | curve |
| `ai_shot_dist` | 12 | 6–22 | Distància màxima (m) a la porteria perquè la IA xuti (+2 en duel) | feel |
| `ai_act_interval` | 3,2 | 1–8 | Segons entre accions lliures del portador IA | feel |
| `ai_press_radius` | 6 | 3–20 | Radi base de pressió del rival | feel |
| `jugadors_pista` | 4 | 1–4 | Jugadors de camp per equip (la resta, banqueta) | gate |
| `beat_s` | 1,4 | 0,5–4 | Durada de referència del beat per a la barra de progrés quan el beat espera clic (`TopCinematicView.ts`); no la llegeix `Beats.ts` | feel |
| `vel_global` | 0,45 | 0,2–1,5 | Multiplicador global de velocitat | feel |
| `calma_sacada_s` | 3,5 | 0–10 | Segons d'immobilitat de la IA després de la sacada | gate |
| `beat_auto_s` | 1,5 | 0,8–3 | Durada base dels beats automàtics | feel |
| `vol_xut_s` | 0,9 | 0,4–2 | Durada del vol del xut | feel |
| `vol_porteria_s` | 1,2 | 0,4–2,5 | Durada del vol cap al porter | feel |
| `vol_passada_s` | 1,3 | 0,5–2,5 | Durada del vol de la passada | feel |
| `minuts_part` | 20 | 1–45 | Minuts que marca el rellotge de cada part | gate |
| `durada_part_s` | 120 | 30–1200 | Segons reals de patinatge que duren aquests minuts | gate |
| `tick_s` | 0,6 | 0,2–3 | Segons reals per tic (−10 s de joc) | gate |
| `frz_patinar` | 1,0 | 0–12 | FRZ/s perduda en patinar | curve |
| `frz_recupera` | 3,5 | 0–8 | FRZ/s recuperada aturat | curve |
| `pickup_cool` | 2,0 | 0–4 | `duelCool` mínim en rebre la bola | gate |
| `pausa_possessio` | 1 | 0–1 | 1 = el joc s'atura a oferir el menú en tenir la bola | gate |
| `cps` | 40 | 10–120 | Caràcters per segon del narrador en beats que esperen clic (`Narrator.ts`) | feel |
| `dist_xut_llunya` | 7 | 4–12 | Distància a partir de la qual el xut normal perd força | curve |
| `dist_slap_llunya` | 16 | 8–24 | Distància a partir de la qual la fuetada perd força | curve |
| `penal_distancia_xut` | 0,025 | 0–0,06 | Penalització per metre (xut normal) | curve |
| `penal_distancia_slap` | 0,01 | 0–0,04 | Penalització per metre (fuetada) | curve |
| `penal_distancia_max` | 1,4 | 1–2 | Límit del factor de distància | curve |
| `bonus_segon_torn` | 1,25 | 1–1,6 | Bonus del xut després de driblar el porter al lliure | curve |
| `penal_xut_marcat` | 0,92 | 0,7–1 | Multiplicador del xut amb rival a < 3 m | curve |
| `ai_prob_passada` | 0,3 | 0–1 | Prob. de passada lliure de la IA | curve |
| `ai_prob_signatura` | 0,3 | 0–1 | Prob. que la IA usi tècnica especial | curve |
| `ai_prob_xut_lluny` | 0,25 | 0–1 | Prob. que la IA intenti (segons codi) una passada en duel | curve |
| `ai_prob_entrada_suau` | 0,6 | 0–1 | Prob. de canviar `d_entrada` per `d_marcatge` | curve |
| `vel_usuari_factor` | 0,92 | 0,7–1,1 | Velocitat dels companys de l'usuari | feel |
| `ai_prob_aixecada` | 0,08 | 0–0,3 | Prob. de passada aixecada de la IA | curve |
| `intercepta_radi` | 2,2 | 0–5 | Radi per tallar una passada en vol (0 = mai) | curve |
| `bully_aturada` | 0,5 | 0–1 | Prob. que una aturada acabi en bully | curve |
| `bully_embolic` | 0,04 | 0–0,15 | Diferència relativa màxima perquè un regat quedi embolicat (0 = mai) | curve |

(La columna "Categoria" és la classificació de tuning feel/curve/gate aplicada per l'autor d'aquest document; no consta al JSON.) Valors **no al JSON** i codificats al codi (cal passar-los a dades si es volen ajustar): fórmula de `pFora` (0,05; 0,012; 0,002; 0,06; 0,08; 0,04; topall 0,4), `pal` (marge<4, 0,7), `factorEnergia` (0,6/0,4), cost i multiplicadors de les accions, taula COUNTER, alcada dels impulsos de regat (2,8/1,6/4,2 m), `stun`, `hold` del porter, mides d'àrea, radis de recollida, `bonus` AIXECADA_IMPARABLE (50), factor 0,85 del regat especial, +100 FRZ a la sacada, fouls 1,4/0,6.

---

## 9. Taula de resultats possibles per tipus de duel

Legenda: guanya/perd = de l'atacant. Probabilitats condicionades a l'estat del partit; vegeu les fórmules a 5.3.

| Tipus de duel | Resultat | Condició | Conseqüència |
|---|---|---|---|
| **Regat** (`regat`, `ganxo`, `conduir`, sig. de regat) | **win** (`dribbleWin`) | `V_atk > V_def` (o sense defensor) | Atacant avança 2,8 m (1,6 `conduir`) amb la bola; defensor `stun` 1,8; `duelsGuanyats`++ |
| | **lose** (`dribbleLose`) | `V_atk <= V_def` | Defensor roba la bola; atacant `stun` 1,5; `robades`++ |
| | **embolicada** | `|V_atk−V_def|/max < 0,04` | Bully al lloc; sense guanyador |
| | **falta** | `rng < foul x (1,4 guanya / 0,6 perd)`; només `d_entrada`/`d_bloqueig` | Falta d'equip +1; potser targeta; després `stop`/`free`/`penal` |
| **Passada** (`passada_forcada`, `p_*`, sig. kenneth) | **win** (`passWin`) | `V_atk > V_def` o sense defensor | La bola arriba al receptor; si hi ha defensor `duelsGuanyats`++ |
| | **lose** (`passLose`) | `V_atk <= V_def` | Defensor/tallador recupera la bola; atacant `stun` 1,2; `robades`++ |
| | **falta** | Com a regat (no si la passada és interceptada) | Igual que a dalt |
| | (**embolicada**) | No s'aplica (només regats) | — |
| **Xut** (`x_*`, `xut_forcat`, sig. de xut) | **goal** | No `fora` i `V_atk > V_def` | +1 gol; cinemàtica; sacada de l'equip que l'encaixa |
| | **anul** | `goal` amb acció `skate` | Gol anul·lat; el porter rival reinicia amb la bola |
| | **fora** | `rng < pFora` (0–40 %) | Bola solta que rebota a la tanca del fons |
| | **rebound** (REBOT_VIU) | No gol; porter `k_desvia`, o `marge < 15`, o `k_bloca` contra `x_slap` | Bola solta a l'àrea; `pal` (text) si `marge < 4` (70 %) |
| | **save** | No gol; `marge >= 15` i no desviament | 50 % bully a la cantonada de l'àrea; 50 % el porter agafa la bola |
| | **falta** | No es pot (els xuts no tenen falta) | — |
| **Regat especial (1r torn del lliure)** | **win** (`free2`) | `V_atk > V_def·0,85` aprox. (el porter respon `k_bloca`) | Atacant avança 3,2 m; fase 2 de xut amb +25 % |
| | **lose** (`freeDribbleFail`) | Altrament | Porter agafa la bola (`ATURADA`); atacant `stun` 1 |
| **Xut especial (penal / 2n torn lliure)** | goal / anul / save / rebound / fora | Igual que xut (sense `fDist`, sense penal de marcat, `pFora` −0,04; `bully` possible per a `save`) | Igual que xut |
| **Bully** (art. 13) | guanya equip 0 / equip 1 | `REG` x (1 ± 0,12), empat → equip 0 | Guanyador rep la bola; `duelCool` 2,0 |

---

## 10. Llista de dubtes i observacions

Detall dels punts marcats "(per confirmar)" al document:

1. **Suplents després de vermella**: amb 5 jugadors i `jugadors_pista = 4` no hi ha ningú a la banqueta; una vermella deixa l'equip amb un menys permanentment (secció 2.5).
2. **Accions inaccessibles**: `x_pati`, `p_pati` (no són a cap menú ni a la IA) i, per a l'usuari, també `ganxo`, `conduir`, `x_cullera`, `p_aixecada`, `p_tanca` (només la IA les fa servir). `wall` (paret) no existeix a cap acció: el codi de "paret" és mort.
3. **Efectes sense lògica**: `REBOT_TANCA` i `REFUS_DIRIGIT` només són etiquetes al nucli; `sig_adam` no té fila a `COUNTER`.
4. **`xut_forcat` a `COUNTER`** té claus de defensa de pista però el seu defensor és sempre el porter (`k_*`): el bonus mai s'aplica.
5. **Rampa de la IA**: amb `minuts_part = 10` una part són ~36 s de PATINATGE i `ai_ramp_start = 45`: el nivell és 0 a la 1a part i 1 a la 2a; la rampa gradual no es veu mai.
6. **Gol en pròpia porteria**: qualsevol bola que creui la línia compta pel contrari sense distingir autogol.
7. **`ai_prob_xut_lluny`**: el nom diu "xut", el codi tria una passada.
8. **`personality`**, `shaftMaterial`, `bladeCurve`, `wheelHardness`: sense efecte al nucli llegit.
9. **Estat GOL/LLIURE_DIRECTE**: el comentari de `types.ts` en parla com a modes del GDD; al codi no existeixen com a modes.
10. **Pilars de disseny**: deduïts del codi, no d'un document de pilars; cal validar-los amb el creative director.
11. **Menú tàctic i `volume`/`beat_s`/`cps`**: llegits per fitxers de UI (`Sfx.ts`, `TopCinematicView.ts`, `Narrator.ts`), que no s'han llegit sencers en aquesta passada.
12. **`golden_cap`**: el comentari de `tick`/`golden` i el text "29:50 → 29:40" a `MatchEngine.ts` pressuposa 30 min per part; el valor actual és 10 min.
