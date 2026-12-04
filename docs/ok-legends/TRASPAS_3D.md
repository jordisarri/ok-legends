# OK Legends — Document de traspàs per refer el joc en 3D (altre motor)

> **Per a qui és.** Per començar una conversa nova (amb Claude o un altre assistent) i construir **directament el joc que vull**, en **3D**, amb un altre motor.
> **Què és.** Un resum autocontingut de la **visió, les regles, les mecàniques, les dades, el ritme de les cinemàtiques, l'aspecte anime i les lliçons apreses** de la versió 2D (Phaser 4 + TypeScript + Vite) que no ha acabat de convèncer gràficament.
> **Regla d'or del traspàs:** es manté **tot el disseny de joc i l'aspecte anime**; només canvia la tecnologia (de sprites 2D a models 3D amb estètica anime/cel-shading).
> **Idioma:** català (tots els textos del joc, els comentaris i la documentació). L'usuari escriu en català i juga des del mòbil.
> **Repositori de referència:** `jordisarri/ok-legends`, branca `master`. Aquest fitxer: `docs/ok-legends/TRASPAS_3D.md`.

---

## 0. Com fer servir aquest document en una conversa nova

1. Enganxa o adjunta aquest fitxer a la conversa nova.
2. Si l'assistent pot veure el repositori, el que val la pena **reaprofitar tal qual** és a la secció 16 (dades JSON, taula de regles, textos en català, proves del nucli, retrats, portada).
3. Primer decidiu el motor (secció 13). Després feu un **prototip vertical mínim** (secció 14) abans de generar cap asset definitiu.
4. **No repetiu els errors de la secció 12**, sobretot: no recompondre cap/cos per codi, i validar cada personatge en moviment i des de totes les càmeres abans de multiplicar-lo.

---

## 1. Visió

**Títol:** OK Legends. **Equip de l'usuari:** HC Alpicat (samarreta vermella, pantalons negres). **Rival:** Rival Olímpic (blau).

**Pitch.** Hoquei patins tàctic i cinematogràfic, inspirat declaradament en *Captain Tsubasa* (sobretot el IV de SNES) i en l'anime esportiu dels 90 (*Slam Dunk*). El partit alterna:
1. **Patinatge en temps real** per una vista tàctica (radar) amb control d'una mà.
2. **Duels per menús estil JRPG** en temps congelat quan un rival atrapa el portador (energia, pedra-paper-tisora, estadístiques).
3. **Cinemàtiques d'anime** de cada jugada (regat, passada, xut, gol, falta), amb perspectives exagerades, rolls de càmera, línies de velocitat, tallades diagonals i un **narrador** que escriu el comentari lletra a lletra.

**Pilars:**
1. **Ritme pausat, calmat i llegible** (no frenètic). No s'ha d'accelerar mai la velocitat global dels jugadors.
2. **Decisió tàctica** pedra-paper-tisora amb energia (FRZ).
3. **Reglament fidel d'hoquei patins** (pista 20×40, regla del patí, bully, faltes d'equip, lliure directe, penal, gol d'or).
4. **Aspecte anime/manga de debò**: molt game juice, molt reactiu, menús clars.
5. **Dificultat suau i creixent** (la IA rival aprieta a la 2a part).
6. **Determinisme del nucli** (mateixa llavor = mateix partit; la lògica no depèn del dibuix).

**Plataforma i format:** mòbil, **vertical 9:16**, joc amb **una sola mà** (tàctil). Teclat/ratolí com a secundari.

**Referències de gènere:** *Captain Tsubasa III/IV* (estructura de pantalla i plans), *Final Fantasy* (menús), anime esportiu dels 90.

---

## 2. Regles de disseny de l'usuari (s'han de complir SEMPRE)

Aquestes són decisions fermes que l'usuari ha anat donant. En 3D encara tenen més sentit:

| # | Regla |
|---|---|
| R1 | **Direcció d'atac fixa:** l'equip de l'usuari ataca cap a la **dreta**, el rival cap a l'**esquerra** (a les cinemàtiques es mirallitza). |
| R2 | **Només els jugadors essencials** a cada escena (1–3 per cinemàtica). A la vista de joc, només els més propers a la pilota + porters. |
| R3 | **L'àrbitre només surt com a retrat** al quadre del narrador, mai a la pista. El comentarista també és un retrat manga amb **animació de parlar**. |
| R4 | **Un sol clic només on cal** (al resultat). La resta de beats són automàtics. El narrador **mai congela** l'escena mentre vola la pilota. |
| R5 | **Ritme lent i calmat.** No pujar `vel_global`. |
| R6 | **Cap targeta** (blava/vermella): ho va descartar l'usuari (veure nota a la secció 5.6). |
| R7 | **Cada part dura 25 minuts accelerats** (decisió de l'usuari; el `config.json` actual diu `minuts_part = 20` → **verificar i fixar-ho en 25**). Rellotge accelerat, només corre mentre es patina. |
| R8 | **El porter d'hoquei patins va SEMPRE ajupit i no salta mai** (només treu una mà o un peu); és **més gran que la porteria**. Porta **casc/màscara de porter d'hoquei** (gàbia i protecció de barbeta) i **guants de color llampant (taronja neó)**, amb colors editables. |
| R9 | **Pilota de mida de tennis** i **sempre negra**; es dibuixa/anima per codi (aixafada, estirada, estela), no com a part del personatge. |
| R10 | **Els personatges no porten pilota ni línies de velocitat incrustades**: la pilota i els efectes són capes separades. |
| R11 | **Només sons de xiulet** (només el xiulet de l'àrbitre és un so "real"; la resta d'àudio és mínim/sintètic). |
| R12 | **Control tàctil:** un toc net = obre el menú d'acció **només si hi ha una jugada possible**; **arrossegar = joystick virtual**. Si el portador és prop de la porteria rival, el menú d'acció s'obre sol. |
| R13 | **Mínims canvis de personatge a les cinemàtiques:** les animacions han de venir d'animacions reals del mateix model, no de substituir imatges. |
| R14 | **Cap equip en banqueta:** porter + 4 jugadors de pista per equip, sense suplents. |
| R15 | **Equip personalitzable:** nom, samarreta, pantalons, mitgetes, color del porter i cabell. El rival s'adapta sol perquè no es confongui. |
| R16 | **Només una cara per a tothom** excepte les estrelles (Arnau #2 i Dante #8); el porter Adam és ros platí. *(En 3D es pot ampliar: veure secció 9.2.)* |
| R17 | **Quan marquem un gol, celebra UN SOL jugador, en primer pla: el que ha marcat.** |
| R18 | **Els números de dorsal** es posen per codi (textura/decal), no al model. |
| R19 | **Textos i guió en català** (arquitectura preparada per multiidioma més endavant). |

---

## 3. Estructura de pantalla i flux

### 3.1 Pantalla (a la versió 2D: vertical 9:16, lògica 360×640)
- **HUD** a dalt: marcador `AA-BB`, rellotge `MM:SS`, part (`1a PART` / `2a PART` / `GOL D'OR`), noms d'equip, faltes d'equip `faltes n/3`.
- **Visor superior (~55 %)**: la vista del joc / cinemàtica (en 2D, un panell d'anime).
- **Meitat inferior (~45 %)**: segons el mode, **radar tàctic** (pista vista de dalt, discs amb dorsal), **menú de duel** (JRPG) o **narrador** (retrat + text).
- **Zona segura:** 22 px de marge lateral i inferior; res d'important més a prop de les vores.

> **En 3D:** es pot mantenir exactament aquest format (visor 3D a dalt + radar/menú a baix), o fer que la vista de joc sigui 3D a pantalla completa amb el radar com a mini-mapa. **Recomanació:** mantenir el format partit en dues zones — és la identitat del joc i funciona bé a una mà.

### 3.2 Pantalles
`Boot (càrrega)` → `Portada` (personalització d'equip: pestanyes "El teu equip" / "Equip rival"; nom i colors de samarreta, pantalons, mitgetes, porter i cabell) → `Partit` amb capes **pausa**, **mitja part**, **resultats** (toc/Enter per tornar a jugar).
- **Portada il·lustrada 9:16:** logo a dalt al centre, menú a baix; il·lustració espectacular de manga (porter amb l'estic alçat). Arxiu actual: `assets/art/manga/fons/portada.png`.
- Persistència de la personalització: `localStorage['okl_equip']` (a la versió web).

### 3.3 Modes del partit (màquina d'estats)
| Mode | Què passa | Rellotge |
|---|---|---|
| **PATINATGE** | Temps real. L'usuari mou el seu jugador (destí tàctil o joystick). La IA mou la resta. | Corre |
| **DUEL** | Temps congelat. Menú JRPG apilat (atac, defensa, porter, xuts, especials, tàctica). | Aturat |
| **CINEMÀTICA** | Plans curts de la jugada (beats) + narrador. | Aturat |

Fluxos:
- Duel automàtic: PATINATGE → (rival a prop del portador) → DUEL → CINEMÀTICA → resultat aplicat → PATINATGE.
- Pilota solta: si el jugador de l'usuari i un rival són a ≤ 3 m de la pilota → duel per la pilota (menú curt).
- Gol: CINEMÀTICA(gol, celebració d'un sol jugador) → CINEMÀTICA(sacada) → PATINATGE.
- Lliure directe / penal: banner → duel especial → cinemàtica → (fase 2) → PATINATGE.

---

## 4. Temps, pista i reglament

### 4.1 Pista
- **20 × 40 m.** Equip 0 (usuari, HC Alpicat) ataca cap a `y = 0` (línia de gol a y = 3); equip 1 (rival) cap a `y = 40` (línia a y = 37).
- **Porteria:** 1,70 m d'amplada (mitja porteria 0,85 m). Xarxa sòlida per darrere.
- **Àrea:** |x − 10| ≤ 4,5 i |y − yPorteria| ≤ 5,4. **Punt de penal** a 5,4 m; **punt de lliure directe** a 7,4 m.
- **Tanca perimetral** amb cantonades arrodonides (radi 2 m); la pilota **rebota** a la tanca (coef. 0,82; fricció 0,35/s; radi pilota 0,15 m).
- Límits de moviment dels jugadors: x ∈ [1, 19], y ∈ [1,2; 38,8].

### 4.2 Temps
- **2 parts.** Rellotge de joc accelerat que **només corre en mode PATINATGE** (es congela en duels, menús i cinemàtiques). Valor de referència: cada part marca `minuts_part` minuts (decisió de l'usuari: **25**) i dura pocs minuts reals de patinatge (a la versió 2D, `durada_part_s`). *(Reajustar a l'equilibri que es vulgui al nou joc.)*
- Final de la 1a part: banner de descans, FRZ de tothom al màxim, faltes d'equip a 0, sacada oficial del rival, rival en `PRESSIO_ALTA` a la 2a part.
- Final de la 2a part: si hi ha empat → **gol d'or** (primer gol guanya; si s'esgota el temps, empat).
- Final: resultat (victòria / derrota / empat) i pantalla de resultats.

### 4.3 Sacada (inici, després de gol, 2a part)
Cinemàtica de **3 beats, un sol jugador a pantalla cada vegada**:
1. El sacador sol; l'àrbitre xiula (retrat); **espera un clic**.
2. El sacador toca la pilota **enrere** i **es queda una estona en la postura de passada** (no torna a la postura inicial; "com als animes"). La pilota surt volant cap a la càmera.
3. La vista canvia al **company més endarrerit**, que la rep i la controla (mirant cap a la porteria rival).
Després: `calma` de 3,5 s en què ningú de la IA es mou (l'usuari sí). Després d'un gol treu qui l'ha encaixat.

### 4.4 Faltes, lliure directe, penal, bully
- **Falta:** només en duels de regat/passada amb defensor, no especials. Probabilitat = `foul × (atacant guanya ? 1,4 : 0,6)`. Només `d_entrada` (foul 0,30) i `d_bloqueig` (0,08) en poden generar. **Els xuts no generen falta.**
- Faltes **d'equip** acumulades (`faltes n/3` al marcador). **Lliure directe** a la 3a falta d'equip i cada 3 més (valors actuals `free_hit_from = 3`, `free_hit_every = 3`). **Penal** si la falta és dins l'àrea del defensor.
- **Lliure directe:** dues opcions — *Driblar el porter* (si guanya, avança 3,2 m i xut amb bonus ×1,25) o *Xutar* directe. **Penal:** menú de xut directe.
- **Regla del patí:** un gol impulsat amb el patí (`x_pati`, `p_pati`) s'**anul·la** (banner `anul`) i reinicia el porter rival amb la pilota. *(A la versió 2D són accions inaccessibles als menús: decidir si es mantenen.)*
- **Bully (art. 13):** en un regat "embolicat" (resultat gairebé empat) o en una aturada del porter amb bully (50 %): els dos jugadors més propers es disputen la pilota (guanya el de més REG efectiu × (1 ± 12 %), empat → usuari).
- **Targetes:** *descartades per l'usuari* (a la versió 2D hi va haver una implementació de blaves/vermelles que no s'ha de portar). **Qualsevol codi que en parli és històric.**

---

## 5. Mecàniques de duel

### 5.1 Estadístiques
| Codi | Significat |
|---|---|
| PAT | Patinatge (velocitat) |
| REG | Regat / control d'estic |
| PAS | Passada / precisió |
| XUT | Xut |
| BLQ | Bloqueig |
| ENT | Entrada / robatori |
| BLC | Blocar (porter) |
| DES | Desviar (porter) |

- **Efectiva** = base + modificadors d'estic + modificadors de patins.
- **Energia / FRZ:** màxim 500 per a tothom. **Factor d'energia** = `0,6 + 0,4 × FRZ/500` (rang 0,6–1,0). Es perd 1,0/s patinant (a > 1 m/s) i es recupera 3,5/s aturat; +100 a cada sacada; ple al descans.
- **Equipament:** estics `freixe` (REG+4 XUT−2), `carboni` (XUT+5 PAS+2), `fibra` (PAS+3 REG+2); patins `tova88` (REG+3 PAT−2), `mixta92` (BLQ+2), `dura95` (PAT+5 REG−2).

### 5.2 Catàleg d'accions
`kind`: DRIBBLE · PASS · SHOOT · DEFENSE · GOALKEEPER. Cost en FRZ (sobre 500).

| Id | Nom | Stat | Cost | Mult | Notes |
|---|---|---|---|---|---|
| `regat` | Regat | REG | 90 | 1,10 | atac (duel amb defensor) |
| `ganxo` | Ganxo / Protecció | (PAT+REG)/2 | 70 | 1,05 | només IA |
| `conduir` | Protegir | PAT | 0 | 0,90 | gratuïta, només IA |
| `passada_forcada` | Passar | PAS | 60 | 0,95 | amb defensor |
| `p_rasa` | Passar | PAS | 10 | 1,05 | lliure |
| `p_aixecada` | Passada aixecada | PAS | 50 | 1,00 | arc; només IA |
| `p_tanca` | Passada a la tanca | PAS | 60 | 1,10 | rebota al mirall; només IA |
| `p_pati` | Passada amb el patí | REG | 30 | 1,00 | `skate` |
| `xut_forcat` | Xutar | XUT | 130 | 1,00 | amb defensor, +8 % de fora |
| `x_ras` | Xut ràpid | (XUT+PAS)/2 | 70 | 0,95 | més precisió |
| `x_slap` | Xut potent (fuetada) | XUT | 150 | 1,30 | +6 % de fora |
| `x_cullera` | Xut de cullera | (XUT+REG)/2 | 100 | 1,10 | només IA |
| `x_pati` | Rematada amb el patí | XUT | 60 | 1,25 | `skate`, gol = anul·lat |
| `d_entrada` | Entrada | ENT | 90 | 1,15 | foul 0,30 |
| `d_bloqueig` | Bloquejar | BLQ | 60 | 1,05 | foul 0,08 |
| `d_marcatge` | Marcar | PAT | 0 | 0,95 | sense risc |
| `k_bloca` | Aturar | BLC | 0 | 1,05 | porter |
| `k_desvia` | Desviar | DES | 70 | 1,10 | deixa rebot |
| `sig_*` | Tècniques signatura | segons base | 120–200 | 1,38–1,45 | només si FRZ ≥ cost |

Les accions bàsiques **sempre** es poden fer (encara que falti FRZ); només les signatura exigeixen el cost complet. L'atacant paga el cost abans que el defensor respongui; el cost es descompta **abans** de calcular el factor d'energia.

**Tècniques signatura:**
| Id | Jugador | Nom | Base | Cost | Mult | Efecte |
|---|---|---|---|---|---|---|
| `sig_arnau` | Arnau | Aixecada Fantasma | `regat` | 180 | 1,45 | si el defensor bloqueja, bonus mínim +50 % |
| `sig_teo` | Teo | Fuetada de Mitja Pista | `x_slap` | 200 | 1,42 | la penalització de distància usa la de la fuetada |
| `sig_kenneth` | Kenneth | Rebot de Tanca | `p_tanca` | 120 | 1,40 | rebot al mirall |
| `sig_adam` | Adam (porter) | Estirada Fulminant | `k_desvia` | 160 | 1,40 | refús dirigit |
| `sig_ragnar` | Ragnar | Ganxo Olímpic | `ganxo` | 170 | 1,40 | com Arnau |
| `sig_dante` | Dante | Canonada | `x_slap` | 190 | 1,38 | com Teo |

> Al menú es mostren com «Regat especial», «Xut especial», «Passada especial» (`T.especial`); el nom propi només es diu en executar-la (és la cinemàtica que el "revela", estil anime).

### 5.3 Resolució d'un duel
```
V_atk = stat(att) × mult(acció) × E(att) × (1 + COUNTER/100)
        × forcaAtacIA (només equip 1) × 1,25 (fase 2 de lliure) × 0,92 (xut amb rival a < 3 m)
V_def = stat(def) × mult(defensa) × E(def) × fDist × lerp(0,9;1;nivellIA) (només equip 1)
        (variància ±12 % independent a cada costat)
fDist (només xuts): 1 + 0,025 × max(0, dg − 7); fuetada: 1 + 0,01 × max(0, dg − 16); topall 1,4
```
- **No-xut (regat, passada):** guanya l'atacant si `V_atk > V_def` o no hi ha defensor. Si `|V_atk − V_def| / max < 0,04` → **embolicada** (bully).
- **Xut:** `marge = V_def − V_atk`. `pFora = clamp(0,05 + max(0, dg − 8)×0,012 − (PAS−60)×0,002 + 0,06 (slap) + 0,08 (forçat) − 0,04 (especial), 0, 0,4)`.
  Ordre: 1) `rng < pFora` → **fora**; 2) `V_atk > V_def` → **gol** (o *anul·lat* si `skate`); 3) desviament del porter → **rebot**; 4) `marge < 15` (o parada de slap) → **rebot**; 5) altrament **parada**. Una parada té 50 % de bully a la cantonada de l'àrea.
  **Pal:** si és rebot amb `marge < 4`, 70 % de probabilitat que es narri com a pal.
- **Duel per la pilota solta:** *Lluita la pilota* (REG vs REG), *Arriba primer* (PAT vs PAT), *Intercepta la passada* ((ENT+BLQ)/2 vs PAT del receptor), *Deixa-ho*.

### 5.4 Taula pedra-paper-tisora (bonus % a l'atac; més negatiu = millor per al defensor)
| Atac \ Defensa | `d_entrada` | `d_bloqueig` | `d_marcatge` |
|---|---|---|---|
| `regat` | −15 | +15 | 0 |
| `ganxo` | +10 | 0 | −15 |
| `conduir` | −10 | +5 | +10 |
| `passada_forcada` | +20 | −30 | −5 |
| `xut_forcat` | +15 | −30 | −10 |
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

### 5.5 Conseqüències del resultat
- **Regat guanyat:** l'atacant avança 2,8 m cap a la porteria rival (1,6 m `conduir`), defensor atordit 1,8 s. **Perdut:** el defensor roba la pilota; atacant atordit 1,5 s.
- **Passada guanyada:** la pilota arriba al receptor. **Perduda/interceptada:** el qui talla (rival més proper al segment, a < 2,2 m) la roba; atacant atordit 1,2 s. Passada guanyada = **pilota al receptor** (sempre).
- **Xut:** tirador atordit 0,6 s. Gol / fora (rebota a la tanca del fons) / parada (el porter la reté o bully) / rebot viu (pilota solta a l'àrea).
- **Cooldowns:** després d'un duel 3,5 s sense nous duels; en rebre la pilota ≥ 2 s; en tancar un menú 0,5 s.

### 5.6 Notes
- Les **targetes** (blaves/vermelles) i els **suplents** estan descartats. Les faltes d'equip i el lliure directe es mantenen.
- `personality` dels jugadors és només informatiu (narrador/UI), no afecta cap fórmula.
- Valors "màgics" que cal passar a dades al joc nou: `pFora`, factor d'energia, cost/mult d'accions, taula COUNTER, impulsos de regat, `stun`, radis de recollida, +100 FRZ a la sacada.

---

## 6. Equips, jugadors i IA

### 6.1 Plantilles (4 de pista + porter; porter = `players[0]`)
**HC Alpicat (usuari)** — samarreta `#d7263d`, pantalons i mitgetes `#15151c`, porter `#f2c200`.
| Jugador | Rol | Estic / Patins | PAT | REG | PAS | XUT | BLQ | ENT | BLC | DES | Signatura |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Adam #1 | PORTER | fibra / tova88 | 48 | 55 | 58 | 55 | 65 | 60 | 78 | 74 | `sig_adam` |
| Teo #4 | TANCA | carboni / dura95 | 67 | 58 | 68 | 81 | 72 | 74 | – | – | `sig_teo` |
| Arnau #2 (estrella) | ALA_ESQUERRE | freixe / tova88 | 74 | 85 | 66 | 60 | 55 | 55 | – | – | `sig_arnau` |
| Pol #10 | ALA_DRET | fibra / mixta92 | 70 | 74 | 79 | 60 | 60 | 56 | – | – | cap |
| Kenneth #9 | PIVOT | carboni / mixta92 | 60 | 68 | 72 | 75 | 62 | 78 | – | – | `sig_kenneth` |

**Rival Olímpic** — color base blau (el rival evita colors confusos amb els de l'usuari).
| Jugador | Rol | Estic / Patins | PAT | REG | PAS | XUT | BLQ | ENT | BLC | DES | Signatura |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Zeno #1 | PORTER | fibra / tova88 | 48 | 53 | 55 | 52 | 62 | 60 | 72 | 68 | cap |
| Ragnar #5 | TANCA | carboni / dura95 | 65 | 60 | 64 | 75 | 70 | 72 | – | – | `sig_ragnar` |
| Dante #8 (estrella) | ALA_ESQUERRE | carboni / mixta92 | 70 | 68 | 64 | 79 | 56 | 55 | – | – | `sig_dante` |
| Orion #11 | ALA_DRET | freixe / dura95 | 77 | 68 | 64 | 56 | 56 | 54 | – | – | cap |
| Lucian #6 | PIVOT | freixe / mixta92 | 58 | 66 | 64 | 64 | 64 | 76 | – | – | cap |

Personalitats (informatives): Adam *fred i calculador*, Teo *contundent*, Arnau *l'estrella*, Pol *tècnic*, Kenneth *fred i calculador*; Zeno *mur*, Ragnar *dur*, Dante *l'estrella*, Orion *ràpid*, Lucian *físic*.

### 6.2 Formacions
`QUADRAT_2_2` (usuari per defecte), `ROMBE_1_2_1` (rival per defecte), `PRESSIO_ALTA` (rival a la 2a part), `CONTRAATAC`. L'usuari les canvia amb el menú de tàctica (només sense pilota). Posició base de cada slot: `[lateral, fondària]` relativa a la pilota i a si l'equip la té.

### 6.3 Moviment i velocitat
`velocitat = (4 + 3 × PAT/100) × vel_global (0,45)`; ×0,92 si porta la pilota; ×0,35 si atordit; IA rival ×(0,72 → 0,90 segons nivell). Porter: segueix la x de la pilota dins [8,2; 11,8] a 0,8 m de la línia, repartiment després de reté.
**Duel automàtic:** quan un rival és a < 3,2 m del portador (valor actual `duel_radius`), s'obre el duel. **Menú d'acció automàtic** quan el portador és a < 6 m de la porteria rival (`zona_xut_auto_radi`).
**Recollida de la pilota:** radi 1,0 m (jugador), 1,4 m (receptor d'una passada), 1,25 m (porter).
El portador sempre queda **encarat cap a la porteria rival** (la pilota davant seu).

### 6.4 IA rival
- **Dificultat dinàmica:** `nivellIA` creix amb el temps de patinatge i és 1 a la 2a part: augmenta velocitat, força d'atac, probabilitat de "llegir" la contra ideal (10 % → 35 %) i defensa.
- **Atac:** xuta si és prop de la porteria (≤ ~12–14 m); passa si hi ha company desmarcat (30 %); sinó regat o ganxo; 30 % de probabilitat d'usar signatura si en té i pot pagar.
- **Defensa:** amb probabilitat `probLecturaIA` tria la contra ideal (valor més baix a COUNTER); sinó, a l'atzar; l'entrada es canvia per marcatge el 60 % de les vegades.

---

## 7. Interfície i control (mòbil, una mà)

- **Patinar:** arrossegar el dit = **joystick virtual**; un **toc net** a un jugador/botó = obre el menú d'acció **només si hi ha una jugada possible**. Botó ACCIÓ amb parpelleig quan hi ha un rival a prop.
- **Menú de duel (JRPG):** a la dreta, llista de files de 32 px amb color d'accent segons categoria (regat `#35c4ff`, passada `#5ee08a`, xut `#ff6b3d`, defensa `#ffd23f`, porter `#ff9ff3`); fila seleccionada amb paral·lelogram i triangle. A l'esquerra, retrat del jugador (cos sencer, mai només cara), nom, **ENERGIA** (barra verda > 55 %, taronja > 28 %, vermella), i estadístiques **TU / RIVAL** amb números **verds si guanyes i vermells si perds**. Les tècniques especials surten com a «Xut especial», etc.
- **Elecció de company** (passada): tocar el company al radar (verd = lliure, taronja = marcat).
- **Radar:** pista horitzontal; discs de 8,5 px amb dorsal; anell cian al jugador controlat; destí amb creu; cercle de duel al voltant del portador; la pilota és un disc negre.
- **HUD:** marcador `AA-BB` a Bangers, rellotge, FRZ del jugador controlat.
- **Tipografies:** **Rajdhani** (text, negreta) i **Bangers** (títols i xifres). Contorn fosc `#0a0f24`.
- **Narrador:** quadre amb retrat manga (comentarista) i text que s'escriu lletra a lletra; primer toc completa el text, segon passa de frase; en beats de pilota en vol avança sol.
- **Mentre es decideix**, el fons segueix en moviment: parquet ràpid i tanca/públic més lents.
- **Accessibilitat pendent (cal incloure-ho des del principi al nou joc):** text escalable, mode daltònic, no només color (formes), gamepad, `prefers-reduced-motion`, opció de saltar cinemàtiques, botó de silenci i volum, vibració opcional, zones tàctils ≥ 44 px, safe areas dinàmiques.

---

## 8. Cinemàtiques i ritme (el cor de l'estil Tsubasa)

### 8.1 Principis
- **Dos modes de pantalla** (referència Tsubasa IV): *joc* (visor lateral que segueix el portador + radar a baix) i *cinemàtica* (plans curts, sempre amb narrador a sota).
- **Mai un clic entre plans.** Els únics punts d'espera són els menús de decisió i el resultat final de cada jugada.
- **Cada moviment, el seu fons:** línies de velocitat per a "va ràpid"; cel per a "la pilota vola"; franges de camp per a "el camp passa per sota"; graderia inclinada per a "tensió".
- **Perspectives d'anime:** *roll* (inclinació de càmera) i *zoom* exagerats, **tall diagonal** entre plans, primers plans extrems de peus/pilota, contrapicat.
- Les escenes es construeixen en coordenades **normalitzades** (atac sempre cap a +x) i es mirallitzen quan ataca el rival.

### 8.2 Beats per tipus de jugada
| Tipus | Beats | Durada (s) | Detall |
|---|---|---|---|
| **Xut** | 5 | 1,5 · 1,05 · 0,9 · 1,2 · clic | 0 s'enfila → 1 arma (zoom 1,3→1,95, roll −6→−13°) → 2 xuta (pilota aixafada i estirada, flaix blanc si especial, tall diagonal) → 3 vol a porteria (porteria 3/4 amb porter) → 4 resultat (gol / fora / pal / rebot / parada) |
| **Passada** | 4 | 1,35 · 1,05 · 1,3 · clic | passador gran i a prop, receptor petit al fons; pilota arran de terra (arc si aixecada, rebot si a la tanca); resultat: bona / tallada / falta |
| **Regat** | 4 | 1,5 · 1,5 · 1,5 · clic | persecució baixa → defensa creix cap a càmera → primer pla extrem de peus i pilota (zoom 2,0) → resultat (guanya / perd / embolicada / falta) |
| **Sacada** | 3 | clic · 1,3 · 1,2 | vegeu 4.3 |
| **Gol** | – | ~2,6 s | **un sol jugador en primer pla celebrant** (el golejador), text «GOL» a Bangers amb rebot, so, flaix blanc, confeti, vibració |
| **Banner** | – | 1,4–2,6 s | descans, gol d'or, gol anul·lat, final, bully, penal, lliure |

**Guions de plans** (dades a `data/plans.json`, estil Tsubasa IV): un xut normal és `cara (1,1) → cos (1,2) → porter_cara (1,0) → insert_bota (0,7) → cel (1,4) → porter (1,4) → xarxa (2,2) → resultat (2,1)`; una passada és `busca → passa → defensor → cel_passada → camp → vol → resultat`; el gol és `celebra (2,0) → cara_gol (1,4) → grada (1,8)`.
**Vocabulari de plans (de Tsubasa IV):** P-CARA (cara en franja amb línies de velocitat), P-INSERT-BOTA (quadre petit del patí entrant a la pilota), P-INSERT-BOLA, P-COS-VELOCITAT, P-CEL (la pilota creua el cel), P-ESTADI-DIAG (graderia inclinada), P-XARXA (la xarxa amb la pilota dins), P-CELEBRA, P-ARBITRE (retrat), P-GK-CARA (cara del porter amb guant gran), P-CAMP-LATERAL.

### 8.3 Efectes ("game juice")
Sacsejada de càmera, *hit-stop* (aturada d'1–3 fotogrames al cop), flaix blanc (gol i xut especial), línies de concentració, trames de punts, onomatopeies de còmic, vibració, confeti, aixafat i estirat de pilota, anells expansius a la xarxa. **El xiulet** és el so principal; la resta d'àudio és mínim.

### 8.4 Ritme
Beats automàtics de 1,5 s; vols de pilota de 0,9–1,3 s; **mai accelerar la velocitat global**; la primera cinemàtica és molt lenta i pausada. Els clics només al resultat.

---

## 9. Aspecte anime (guia d'art per al 3D)

### 9.1 Estil
**Manga esportiu dels 90 (*Captain Tsubasa*, *Slam Dunk*) adaptat a hoquei patins**:
- Proporcions exagerades: cos prim d'~8,5 caps d'alçada, cames molt llargues, **mans i guants grossos**, **patins de 4 rodes grossos** (rodes blanques o negres), **genolleres grosses**, estic de fusta curt corbat, cap petit amb **ulls enormes amb brillantor de 4 puntes**, cabell punxegut i brillant que flueix amb el moviment, suor, expressió intensa.
- **Ombrejat plans de 2 tons (cel-shading), contorn gruixut de gruix variable, llum de contorn (rim light), colors saturats.** No fotorealista, no pixel art, no hoquei gel.
- **Càmera i posada en escena d'anime** (secció 8) sobre el 3D: *smear frames*, línies de velocitat, *impact frames* de 1–2 fotogrames en blanc i negre, plans inclinats.
- **Entorn:** pavelló d'hoquei patins amb **parquet càlid**, tanca de fusta, **graderia plena** de públic en estil manga, parets blau nit (`#26325e → #161d3c`), focus al sostre, bàners.

### 9.2 Personatges (jugador de pista)
- Equipament en **colors clau** per recolorar: samarreta, pantalons, mitgetes, guants i vora. L'usuari tria els colors de l'equip i el rival s'adapta sol. En 3D → materials parametritzats (no textures cuites).
- **Dorsal i nom** aplicats per codi.
- **Cara/cap:** a la versió 2D el cap i el cos desquadraven quan es componia el cap per codi. **En 3D el cap va dins del model (mateix rig), i la variació de cara/cabell/barba/pell es fa amb peces del mateix rig (cabell com a malla extra, barba com a malla o textura, tons de pell com a paràmetre del material).** No hi ha cap necessitat de "posar" el cap.
- Cabells previstos: *Calb, Rapat, Curt despentinat, Pentinat enrere, Mitja melena* (cap cabell llarg ni cua de cavall); colors de cabell: `#1a1210, #3a2414, #5a3a22, #8a5a2e, #c89a4a, #d9d2c0, #8a2a1a, #2a2a38`; barbes: *sense barba, barba de 3 dies, barba una mica més llarga amb bigoti*; 6 tons de pell. Les estrelles (Arnau, Dante) es distingeixen pel cabell; la resta, "una sola cara".
- Aspectes de cara de la versió 2D: 0 (cabell fosc curt i punxegut, base), 2 (cabell rapat, cara rodona), 3 (barba curta i cabell mig), 4 (cabell curt pentinat de costat, cara fina).

### 9.3 Porter
- **Sempre ajupit, no es llança mai:** treu una mà o un peu. Més gran que la porteria.
- **Casc/màscara de porter d'hoquei** (gàbia + protecció de barbeta), **guants de color llampant (taronja neó) editable**, guardes blanques i casc editables (colors a la personalització de l'equip), cabell ros platí que surt del casc (Adam).
- Poses/animacions: idle ajupit, guardes (aturar baix amb peu), atrapa (mà alta), de cara a càmera (idle i amunt), aturada amb estic.

### 9.4 Animacions necessàries (llista de la versió 2D → per a 3D)
**Jugador:** idle (tres quarts), patinar (cicle de 3 poses + variacions, amb fase diferent per jugador), patinar de cara a càmera i d'esquena, regat (driblat), defensa (postura baixa), entrada, intercepta, passa (càrrega + copeja), xut en 4–5 variants (pala, ras, revés, giro, lliscant; cadascuna amb *càrrega* i *copeja*, de costat i de front), xut amb esquena a càmera (2 poses), cau, celebra (salt amb els braços alts i l'estic), esquena (defensor d'esquena mirant l'atacant), primer pla de xut de front, sacada (postura de passada que es manté).
**Porter:** idle ajupit, guardes, atrapa, aturada de cara (2), reparteix.
**Retrats:** comentarista i àrbitre (manga, bust, boca que parla en 7 quadres) per al quadre del narrador.
> En 3D, definir un **rig comú** i fer-ne les animacions *mocap/keyframe* amb exageració d'anime (anticipació, *smear*, *hold* en postures clau). **Les posicions clau "pose-to-pose" són la clau de l'estil Tsubasa**: s'ha de poder aturar el model 1–3 fotogrames a la millor postura.

### 9.5 Pilota
Negra, **de mida de tennis**, sense textura de pilota d'hoquei; **estirada en la direcció del moviment i aixafada al cop**; ombra al terra; estela curta. Es controla per codi (no és animació del personatge).

### 9.6 Textos de la UI
Tota la UI en català; veure `src/i18n/ca.ts` (objecte `T`) per a tots els textos de banners, narrador (frases amb noms), menús i guió de cada jugada (`src/ui/Guio.ts`).

---

## 10. Narrador i àrbitre
- **Comentarista:** retrat manga al quadre inferior esquerre, text que s'escriu lletra a lletra (≈40–120 cps), animació de parlar mentre escriu; expressions segons el moment (eufòric en gol/aturada, tens en lliure/penal/últims segons, sorprès en xuts especials).
- **Àrbitre:** surt **només com a retrat** quan xiula (inici de la sacada, falta). Mai a pista.
- Frases per tipus de jugada: `crit, fa, bolaVa, porterResp, final` (xut); `mira, passa, vaPer, final` (passada); i les de gol, banner, sacada.

---

## 11. Arquitectura i dades (portables)
El nucli de la versió 2D és **independent del dibuix** i portable a qualsevol llenguatge:
- `core/MatchEngine.ts` (partit, estats, sacada, gol, faltes), `core/DuelResolver.ts` (fórmules), `core/TacticsAI.ts` (IA), `core/PhysicsRadar.ts` (física de pilota 2D i moviment), `core/Beats.ts` (beats de cinemàtica), `core/MenuModels.ts` (menús com a dades), `core/rt.ts` (estat + `tune` + RNG).
- Dades: `data/config.json` (centenars de paràmetres amb `value/min/max/step/desc`), `src/data/accions.ts` (accions i COUNTER), `src/data/equips.ts` (jugadors), `src/data/equipament.ts` (estics, patins, paletes), `data/plans.json` (guions de plans), `data/cares.json` (cabells, barbes, colors, pells), `src/i18n/ca.ts` (textos).
- **Principis a mantenir:** nucli determinista amb RNG amb llavor (`mulberry32`), estat serialitzable pla, emissió d'esdeveniments (`fxq`) que la capa visual consumeix; UI que **només mostra** (mai modifica l'estat); valors de joc **dirigits per dades**; proves unitàries del nucli (104 proves a la versió 2D).
- **Una cosa que passa a ser 3D:** la simulació ja és en metres sobre un pla 2D (x 0–20, y 0–40). **Es pot mantenir la simulació 2D tal qual i només *representar-la* en 3D** (cada jugador és un (x, y) amb orientació; el 3D és només visualització). Això és molt més barat que simular física 3D. Recomanat.

---

## 12. Lliçons apreses (què NO repetir)

1. **No compondre el cap sobre un cos sense cap per codi.** Va produir caps decapitats, desquadrats, taques i "casquets" de cabell postissos a cada pose nova. Cada pose requeria ajustos manuals de posició/mida/rotació. La causa de fons: sprites 2D amb perspectiva i inclinació diferents a cada pose.
2. **No generar sprites amb IA pose per pose esperant consistència.** Cada pose generada ha de ser revisada (mans de més, estic trencat, forats, taques, samarreta amb errors, cap que no quadra). Cada correcció és un cicle car. El 3D resol això de soca-rel.
3. **La generació amb IA canvia la pose si es demanen canvis estructurals** (p. ex. treure una mà). Funciona bé només per canvis menors amb la mateixa pose.
4. **Les noves poses no han de dependre de pilota ni línies de velocitat dibuixades**: tot això va per codi (regla R10).
5. **Qualsevol canvi d'aspecte s'ha de validar sempre en moviment** i des de totes les càmeres de les cinemàtiques, no només amb una captura estàtica d'una pose.
6. **Provar en un dispositiu real (mòbil).** Les capturas de l'usuari van revelar problemes que no es veien a l'escriptori (mides, text petit, targets tàctils).
7. **Mantenir un únic document de regles** (aquest) i no fer canvis de disseny sense registrar-los; moltes decisions de l'usuari van arribar com a correccions sobre captures.
8. **Evitar l'excés d'efectes simultanis:** l'usuari prefereix escenes netes amb pocs personatges.

---

## 13. Decisions tecnològiques per prendre al començar (preguntes obertes)

| Decisió | Opcions | Consideracions |
|---|---|---|
| **Motor** | Godot 4 · Unity · Unreal 5 · Web (three.js / Babylon.js) | Mòbil (iOS/Android) vertical; estil toon/cel-shading amb contorn; moltes cinemàtiques amb càmeres programables. **Godot 4** i **Unity** són els més àgils per a un indie en mòbil; **three.js/Babylon** si es vol continuar al navegador i reutilitzar el nucli TypeScript tal qual. |
| **Llenguatge** | TypeScript / GDScript / C# | Reutilitzar el nucli TS si web; portar-lo a C# (Unity) o GDScript/C# (Godot) si no. El nucli no depèn de cap llibreria gràfica. |
| **Estil visual 3D** | Cel-shading + contorn inversió de casc ("inverted hull") + *rim light*; o shader toon amb rampa de 2 tons | Veure secció 9.1. Prototipar-ho amb **1 personatge** abans d'escalar. |
| **Origen dels models** | Modelats a mà / Blender · generadors de models IA (3D) · packs | Cal **un rig comú** per a tots els jugadors i un rig per al porter. |
| **Animació** | Pose-to-pose a mà · mocap + exageració | L'estil exigeix postures clau molt marcades i *holds*. |
| **Càmera** | Càmeres programades per jugada (rail/spline) amb *roll* i FOV variable | La càmera és l'estil: cal poder escriure cada beat com a una càmera amb *roll*, FOV, posició i durada. |
| **Format de pantalla** | Mantenir visor + radar (9:16) o 3D a pantalla completa | Recomanat mantenir-ho (veure 3.1). |

---

## 14. Pla de feina suggerit (ordre)

1. **Prototip d'estil (1–2 dies):** 1 jugador 3D amb cel-shading i contorn; 3 càmeres d'anime (contrapicat, primer pla de peus, tall diagonal) i una animació de xut. Si això no "fa anime", s'ajusta abans de continuar. **Aquest és el criteri d'èxit principal.**
2. **Simulació mínima:** portar el nucli (pista 20×40, moviment, pilota, duel i regles) sense gràfics; verificar-ho amb les proves existents.
3. **Vista de joc 3D + radar:** representar la simulació 2D en 3D amb càmera que segueix el portador, i el radar a baix.
4. **Menú de duel JRPG** amb dades de `accions`, energia i estadístiques TU/RIVAL.
5. **Cinemàtiques una per una** (guions de plans): sacada → regat → passada → xut → gol → banners → falta/penal/lliure.
6. **Narrador** (retrats manga animats, text lletra a lletra) i **HUD** (marcador, rellotge, faltes).
7. **Personalització d'equip** (colors, cabells, barbes, pells) i **portada**.
8. **IA, dificultat, equilibri**, 2 parts + gol d'or.
9. **Polit**: *game juice*, so (xiulet), accessibilitat, mòbil.

**Criteri de qualitat:** cada pas es valida **en moviment al mòbil**, amb captures retingudes. No es dona per bo res que només "es vegi bé en una captura".

---

## 15. Punts oberts / decisions pendents de l'usuari
- **Mida real de la part:** 25 minuts accelerats (R7); definir durada real i equilibri.
- **Regla del patí** (`x_pati`, `p_pati`): mantenir (i fer-ho accessible) o treure.
- **Estil de cara:** una sola cara + estrelles, o més varietat (en 3D és barat afegir-ne).
- **Nombre de jugadors:** 4 + porter (decisió actual) i **sense suplents**.
- **Targetes:** descartades (R6). Confirmar que continuen descartades.
- **Multiidioma:** català ara; castellà i anglès més endavant.
- **Plataformes** objectiu (iOS, Android, web) i monetització (cap especificada).
- **Equip rival i campionat/mode:** el joc actual és només **partit únic**. Falten: lliga/copa, més rivals, progressió, desbloqueig d'equipament.

---

## 16. Inventari del repositori (què reutilitzar)

| Recurs | On | Utilitat per al joc nou |
|---|---|---|
| Disseny detallat de les regles | `docs/ok-legends/DISSENY_JOC.md` | Font de veritat de les fórmules i regles (aquest document en resumeix el nucli) |
| UI i flux | `docs/ok-legends/UI_I_FLUX.md` | Mapes de pantalla, controls i problemes d'accessibilitat coneguts |
| Cinemàtiques | `docs/ok-legends/ART_I_CINEMATIQUES.md`, `REFERENCIA_TSUBASA4.md` | Beats i vocabulari de plans (plans, càmeres, durades) |
| Prompts / art | `docs/ok-legends/PROMPTS_SPRITES.md`, `PROMPTS_JUGADORS_V2.md` | Descripció d'estil per a models/concept art |
| Dades | `data/config.json`, `data/plans.json`, `data/cares.json`, `src/data/*.ts` | Dades directament importables |
| Textos en català | `src/i18n/ca.ts`, `src/ui/Guio.ts` | Narrador, banners, menús |
| Nucli del partit | `src/core/*.ts` + `tests/unit/*` | Lògica determinista amb proves (104) |
| Portada | `assets/art/manga/fons/portada.png` | Il·lustració 9:16 amb el porter i l'estic alçat |
| Retrats narrador/àrbitre | `assets/art/narrador/*_parla.png` | Spritesheets (8 quadres de 128 px) de parlar |
| Fons (pavelló, tanca, parquet) | `assets/art/manga/fons/` | Referència per al decorat 3D |
| Referència de personatge | `docs/ok-legends/ref/personatge_full_v2.webp` i `assets/art/manga/jugador/*.png` | Concept art del jugador (poses) |
| Sprites de jugador/porter (2D) | `assets/art/manga/jugador*/`, `porter/` | **Només com a referència visual** per modelar en 3D (no reutilitzables directament) |

---

## 17. Resum en una frase

> *Un joc d'hoquei patins de mòbil, vertical i amb una sola mà, que alterna patinatge tàctic en temps real amb duels JRPG i cinemàtiques d'anime de cada jugada (càmeres exagerades, tall diagonal, narrador que escriu), amb aspecte de manga esportiu dels 90 (cel-shading, contorn gruixut, ulls enormes), personalització d'equip, IA que aprieta a la 2a part, ritme pausat i regles fidels d'hoquei patins. Es refà en 3D conservant-ne tot el disseny.*
