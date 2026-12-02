# Revisió de jugabilitat i game feel — OK Legends

Data: 2026-12-02 · Revisor: game-designer · Mètode: lectura de codi (no s'ha executat el joc; cap valor no s'ha mesurat en partida).
Fitxers llegits: `src/core/MatchEngine.ts`, `TacticsAI.ts`, `DuelResolver.ts`, `MenuModels.ts`, `Beats.ts`, `PhysicsRadar.ts`, `data/config.json`, `src/scenes/MatchScene.ts`, `src/input.ts`, `src/ui/BottomRadarView.ts`, `TacticalMenu.ts`, `Juice.ts`, `TopCinematicView.ts`, `docs/ok-legends/DISSENY_JOC.md`, `GUIA_VS_ACTUAL.md`.
No llegits: `Sfx.ts`, `Narrator.ts`, `Hud.ts`, `Guio.ts`, `data/accions.ts` i `data/equips.ts` (estadístiques i COUNTER s'han pres de `DISSENY_JOC.md` §5.4). Per això l'equilibri de duels **no s'ha avaluat amb les plantilles reals**.

> Nota de coordinació: el coordinador ja hi afegeix un **joystick virtual** i **impacte al cop d'estic** (hit-stop, flaix, sacsejada, estela). Els punts C1 i C3 descriuen la causa al codi actual perquè aquesta feina també la corregeixi; no són feina duplicada.

## Xifres de referència (calculades a partir del codi)

| Magnitud | Càlcul | Valor |
|---|---|---|
| Velocitat del portador de l'usuari (PAT ~70) | (4 + 3·0,70)·0,45·0,92 | **~2,5 m/s** (19 px/s al radar) |
| Rival al principi del partit | ·`ai_speed_min` 0,72 | ~2,0 m/s |
| Creuar la pista amb la bola | 40 m / 2,5 | **~16 s** (la guia diu 4–5 s) |
| Cinemàtica d'un regat | 3×1,5 + resultat 1,4 + clic | **~6 s** |
| Cinemàtica d'un xut (ras) | 1,5+1,05+0,9+1,2 + 1,4 + clic | **~6 s** |
| Cinemàtica d'una passada | 1,35+1,05+1,3 + 1,4 + clic | **~5 s** |
| Patinatge garantit entre interrupcions | `duel_cooldown` 3 s → ~7,5 m | Proporció joc/pausa ≈ **1:2** |
| Dit sobre el radar | ~45 px / 7,7 px/m | El dit tapa **~6 m** de pista (el radar en fa 20 d'alt) |

Conclusió: el joc és lent tant patinant com a les cinemàtiques, i s'interromp sovint. L'usuari veu molta pausa i poca acció.

---

## CRÍTICS

### C1 — El control "no fa cas": el jugador controlat canvia sol i s'esborra el destí
- **On:** `src/core/MatchEngine.ts:109-122` (`actualitzaControl`), `:112` i `:120` (`state.target = null`), `src/core/TacticsAI.ts:52-58` (el company més proper pressiona sempre, sense límit de radi per a l'equip 0).
- **Causa:** sense la bola, l'usuari controla el jugador més proper a la bola o al portador. Si un altre company és 2 m més a prop, el control li passa i el `target` s'esborra. La IA (línia 56: `t === 0 ||` …) fa que un company corri sempre cap al portador rival, així que aviat queda més a prop que el teu jugador. El control salta a mig arrossegament: el jugador que movies s'atura i un altre corre cap al dit. El mateix passa en rebre una passada (`donaBola` → canvi de `ctrl`) i després d'un regat guanyat (`avancaSol`, `:417`).
- **Proposta:**
  1. Mentre `ptr.down` (o el joystick) estigui actiu, **no canviar mai de `ctrl`** si no és per possessió. Ara aquesta regla no existeix.
  2. Pujar la histèresi de 2,0 m a **4,0 m** i afegir-hi temps mínim: canviar només si l'altre és més a prop durant ≥0,4 s. Clau nova a config: `ctrl_histeresi_m: 4.0`, `ctrl_histeresi_s: 0.4`.
  3. Que el company que pressiona no sigui mai el més proper al `ctrl` (o limitar-li el radi igual que al rival: `ai_press_radius`).
  4. En canviar de control, mostrar l'anell blau amb un pols (anell de `Juice` + so `clic`). Ara el canvi és mut.

### C2 — Les tecles de fletxa estan girades 90° respecte al radar
- **On:** `src/scenes/MatchScene.ts:90-91` comparat amb `src/ui/BottomRadarView.ts:15` (`ptRadar`: la x de la pista és la vertical de la pantalla i la y de la pista és l'horitzontal, invertida).
- **Causa:** `ArrowRight` suma a `ctrl.x`, que al radar és **avall**, i `ArrowUp` resta a `y`, que al radar és **dreta**. A l'escriptori (i a les proves amb `window.game.press`) el jugador no va on indica la fletxa.
- **Proposta:** fer servir `target = {x: ctrl.x + dy*4, y: ctrl.y - dx*4}` (dreta → atac, amunt → part de dalt del radar), o millor encara passar-ho per `metresDeRadar` des d'un vector en píxels. Cal un test unitari: "ArrowRight acosta el ctrl a la porteria rival (y disminueix)".

### C3 — El cop d'estic no té impacte: la pilota surt lenta i el so va desfasat
- **On:**
  - `src/ui/TopCinematicView.ts:80`: `bolaAnime` anul·la explícitament l'aixafada i l'estirada (`void ang; void estira; void aixafa;`). Tots els comentaris "s'aixafa al cop / surt estirada" (l. 404-408, 447-448, 468) són codi mort.
  - `:444`: `xBola = lerp(tc.x, …, k*k)`. És una corba d'**acceleració** (ease-in): la pilota surt de l'estic **a poc a poc** i accelera després. Ha de ser al revés: ease-out, amb el 60 % del recorregut en el primer 25 % del temps.
  - `:405` i `:408` (xut des de darrere): `u` lineal repartit en 0,9 s + 1,08 s, és a dir ~2 s per arribar a la porteria a velocitat constant.
  - `:466`: `p*p*0.35 + p*0.65` és una altra lleugera acceleració.
  - `:513-514`: el so `xoc` sona a l'**inici** del beat del cop. A la passada (`clau = 1`) el contacte visual (`copeja`) arriba a p ≥ 0,7 del beat 1 (~0,74 s més tard), i la pilota no es mou fins al beat 2. A més, `tremola`/`flaixa` només s'apliquen si `especial(d)`.
  - `src/ui/Juice.ts:41-42`: `congela()` (hit-stop) i `fotogramaImpacte()` existeixen però **no es criden enlloc**. `zoom` tampoc no s'assigna mai.
  - `Juice.ts:90`: `PASSADA` només fa `whoosh` i un anell de 24 px. `ATURADA` (l. 99) i `JUGADA` (l. 89) no fan res.
- **Proposta** (per completar la feina del coordinador):
  - Treure el `void` i aplicar escala anisotròpica: aixafada `sx 1,4 / sy 0,6` durant 2 fotogrames al contacte, i estirada `sx 1+0,5·estira` en la direcció del vol.
  - Corba de sortida: `k' = 1 - (1-k)^3`. Pilota visible a la sortida durant ≤0,25 s.
  - Disparar `xoc` + hit-stop **en el fotograma de contacte** (passada: beat 1 a p = 0,7, o moure `copeja` a l'inici del beat 2), no a l'inici del beat.
  - Valors de partida: hit-stop passada **0,04 s**, xut normal **0,07 s**, xut especial **0,12 s** + `fotogramaImpacte()`. Sacsejada 2 / 4 / 7. Vibració 15 / 30 / 50 ms. Flaix 0,15 / 0,25 / 0,5 (només als especials ple).
  - Config: `vol_xut_s` 0,9 → **0,5**, `vol_porteria_s` 1,2 → **0,7**, `vol_passada_s` 1,3 → **0,8**. Ara, amb `FACTOR_VOL` x_slap 0,6, una fuetada triga 1,3 s en total. Amb els valors nous, 0,72 s.
  - `ATURADA`: so `parada` + sacsejada 3 + espurnes al porter. `PASSADA` rebuda: `pop` + anell al receptor.

### C4 — Massa interrupcions i massa llargues (el ritme no és "dinàmic")
- **On:** `data/config.json` (`duel_radius` 3,2, `duel_cooldown` 3, `pickup_cool` 2, `beat_auto_s` 1,5, `pilota_solta_radi` 3), `src/core/Beats.ts:21-24`, `MatchEngine.ts:176-196`.
- **Causa:** a 2,5 m/s, 3 s de cooldown són ~7,5 m de patinatge abans que es torni a obrir un menú. Cada jugada consumeix ~5-6 s i un clic obligatori. Un rival a 3,2 m (1,5 cos de distància al radar real) ja atura el joc. A més, `comprovaPilotaSolta` obre un menú per a qualsevol pilota solta amb un rival a 3 m.
- **Proposta (valors):**

| Clau | Ara | Proposat | Per què |
|---|---|---|---|
| `vel_global` | 0,45 | **0,70** | portador ~3,9 m/s; creuar la pista en ~10 s |
| `duel_radius` | 3,2 | **2,2** | menys duels "a distància"; l'anell del radar continua avisant (×2,4) |
| `duel_cooldown` | 3,0 | **2,5** | amb més velocitat dona ~10 m de joc lliure |
| `beat_auto_s` | 1,5 | **1,0** | regat de 4,5 s a 3 s |
| `pilota_solta_radi` | 3,0 | **2,0** | menys menús per rebots trivials |
| `calma_sacada_s` | 3,5 | **2,0** | 3,5 s amb tothom quiet es percep com un bug |

  - Afegir una opció de "resultat automàtic": l'últim beat, quan el resultat és clar (regat/passada guanyats), avança sol als 1,2 s en lloc d'esperar un clic (`Beats.ts:33`). Mantenir el clic per a gols, faltes i robades.

---

## IMPORTANTS

### I1 — El portador patina d'esquena: "el patinatge es veu malament"
- **On:** `MatchEngine.ts:138` (el portador no actualitza mai `hd`), `PhysicsRadar.ts:37-38` (la bola sempre a 0,75 m en direcció `hd`), `TopCinematicView.ts:125` (el portador sempre mira a l'atac).
- **Causa:** si l'usuari arrossega cap enrere o de costat amb la bola, el sprite i la bola continuen mirant a la porteria rival i el jugador llisca d'esquena (*moonwalk*), tant al radar com a la vista de dalt.
- **Proposta:** el portador gira cap a la velocitat amb un límit (p. ex. 6 rad/s, clau `gir_portador`) i la bola el segueix. Només s'encara automàticament a l'atac quan és quiet o després de rebre.

### I2 — Cicle de patinatge que sembla caminar
- **On:** `TopCinematicView.ts:87-91` (cicle de 4 fotogrames a 3,5–6,5 Hz, desacoblat del desplaçament), `:67` (balanceig vertical de fins a ~3 px, que és un patró de caminar), `:126` (histèresi 1,0/0,3 m/s). El comentari de `:86` diu "UNA sola pose" però el codi fa cicle: contradicció amb la decisió de l'usuari recollida a `GUIA_VS_ACTUAL.md` §6.
- **Causa:** el patinatge és impuls i lliscament. Una cadència fixa més un bob sinusoidal es llegeix com caminar, i a ~2,5 m/s (73 px/s a la vista) els peus "rellisquen" sobre el parquet.
- **Proposta:** pose de lliscament (`patina_2`) el 70 % del temps i pose d'impuls (`patina_1/3`) només en accelerar (|Δv| > 0,5 m/s²) o cada ~0,6 s alternant cames. Balanceig vertical ≤1 px, i substituir-lo per inclinació lateral ±3° sincronitzada amb l'impuls. Línies de velocitat (`:130`) a partir de 1,5 m/s en lloc de 2: amb la velocitat actual gairebé no surten mai.

### I3 — La càmera de patinatge salta quan la bola és solta
- **On:** `TopCinematicView.ts:108-110`.
- **Causa:** sense portador, el focus és el jugador més proper a la bola. Quan canvia, `focus` salta metres d'un fotograma a l'altre.
- **Proposta:** suavitzar `focus` (lerp 8·dt) i, amb la bola solta, enfocar la bola, no un jugador.

### I4 — Toc accidental al menú quan s'obre sol
- **On:** `MatchScene.ts:71-73` + `TacticalMenu.ts:136-139` + `MatchEngine.ts:332` (`introT = 0.45`).
- **Causa:** el menú surt sol (duel automàtic) a la mateixa meitat de pantalla on l'usuari toca o arrossega per moure's. Un toc després de 0,45 s tria i confirma una opció d'un sol toc.
- **Proposta:** ignorar qualsevol gest que hagi **començat abans** d'obrir el menú (guardar `t` de `pointerdown`) i pujar `introT` a **0,6 s** (clau nova `menu_bloqueig_s`). Opcional: el primer toc selecciona i el segon confirma només als duels automàtics.

### I5 — El botó ACCIÓ fa pampallugues però no fa res
- **On:** `BottomRadarView.ts:122-123` (pols si `rival`: el rival té la bola a < 5 m), `MenuModels.ts:128-135` (sense possessió no obre res i no emet cap so).
- **Causa:** se't convida a prémer en defensa i no passa res: és una affordance falsa.
- **Proposta:** en defensa, que ACCIÓ obri el duel defensiu si el portador rival és a < `duel_radius`·1,5, o bé treure'n el pols i emetre `MENU_NO` (el so ja existeix a `Juice.ts:105`).

### I6 — Els rebots els guanya quasi sempre el rival
- **On:** `TacticsAI.ts:48-51` (el rival més proper persegueix la pilota solta; els companys de l'usuari no), `MatchEngine.ts:421` (`duelCool` 3 s després de cada xut, que bloqueja `comprovaPilotaSolta`).
- **Causa:** després d'un rebot o d'un xut fora, la IA va a la pilota durant 3 s mentre el teu equip és quiet i tu has d'anar-hi a mà a 2,5 m/s. Resultat: una pèrdua sense decisió, i sense entendre per què.
- **Proposta:** que el company més proper de l'equip 0 (que no sigui `ctrl`) també persegueixi la pilota solta, o que el `ctrl` canviï automàticament al més proper a la bola en aquell moment (amb la regla de C1). Reduir el cooldown post-xut a 1,0 s només per a `comprovaPilotaSolta`.

### I7 — IA estranya: zig-zag i rival plantat davant la porteria
- **On:** `TacticsAI.ts:72` (tots els portadors rivals fan la mateixa sinusoide `sin(t·0,7)·3,5`), `:74` (finta ±4 m que canvia de signe quan `c.x ≈ o.x`, cosa que fa tremolar el jugador), `:72` + `:77` (s'atura a 6 m de la porteria i espera fins a 3,2 s, `ai_act_interval`).
- **Proposta:** fase per jugador (`+ c.id`); histèresi en la direcció de la finta (mantenir-la ≥0,8 s); `ai_act_interval` 3,2 → **1,8** quan és a < `ai_shot_dist`, perquè xuti en arribar.

### I8 — Clau de config mal connectada
- **On:** `TacticsAI.ts:104` fa servir `ai_prob_xut_lluny` per decidir una **passada** (ja apuntat a `DISSENY_JOC.md` §10.7).
- **Proposta:** crear `ai_prob_passada_duel` (0,25) i que `ai_prob_xut_lluny` faci el que diu, o eliminar-la.

---

## MENORS

- **M1** `MatchEngine.ts:149`: `scroll` fa servir `vx=1,vy=1` per defecte quan no hi ha portador. És un número màgic sense efecte clar. Revisar-ho o treure-ho.
- **M2** `MatchEngine.ts:134`: la frenada en arribar (`min(vel, d·4)`) fa que, amb el dit sobre el jugador, aquest "tremoli" a < 0,2 m. Proposta: zona morta de 0,4 m i no frenar si `ptr.down`.
- **M3** `TopCinematicView.ts:513`: al regat, el `xoc` sona a l'inici del beat 2, però el contacte (`driblat`) arriba a p > 0,3. Moure el so a p = 0,3.
- **M4** `Juice.ts:91`: `REBOT_TANCA` calcula `p` i no el fa servir. Afegir-hi espurnes petites (4) i sacsejada 1.
- **M5** `Juice.ts:88`: `DUEL` fa `alerta` + 30 ms a cada duel, també als oberts manualment. Diferenciar: so més suau quan `manual`.
- **M6** Documentació desfasada: `GUIA_VS_ACTUAL.md` §2 diu `duel_radius` 1,7 i `duel_cooldown` 2,0; `DISSENY_JOC.md` §2.2 parla de `tick_s` a salts de 10 s, `pausa_possessio = 1` i menú de tàctica. El codi actual té rellotge continu, `pausa_possessio = 0` i el menú de tàctica tret (`MenuModels.ts:134`). Cal actualitzar-la perquè les decisions de tuning es basin en dades certes.
- **M7** Claus de `config.json` sense ús aparent al codi llegit: `tick_s`, `pausa_possessio`, `beat_s` (només com a durada del beat de resultat). Confirmar-ho i podar-les o documentar-les.

## Equilibri de duels (parcial)

- La logística de gol (`DuelResolver.ts:16`, ESCALA 9) i `rebound_margin` 15 fan que la gran majoria dels xuts no marcats acabin en **rebot**. Combinat amb I6, això dona possessions al rival. Proposta: `rebound_margin` 15 → **8** per tenir més aturades netes (porter amb la bola), o arreglar primer I6.
- `bully_aturada` 0,5: la meitat de les aturades acaben en bully (2 bàners, ~3 s). Proposta: **0,2**.
- `bully_embolic` 0,04: amb `variance` 0,12, ~10–15 % dels regats igualats acaben en bully (estimació, no mesurada). Proposta: **0,02**.
- `xut_forcat` contra el porter: el bonus de COUNTER mai s'aplica (`DISSENY_JOC.md` §10.4). L'opció no té cap avantatge de lectura i és una opció falsa al menú "marcat".
- **No avaluat:** domini d'opcions per plantilla (calen `data/accions.ts` i `data/equips.ts`). Recomanació: `/balance-check` amb aquests fitxers.

## Ordre de treball recomanat

1. C1 + C2 (control). Sense això, el joystick nou heretarà els canvis de jugador.
2. C3, completant la feina d'impacte en curs (corba ease-out, aixafada, so al contacte, valors `vol_*`).
3. C4 (taula de config). Es pot provar en una sessió de playtest amb el panell de tuning.
4. I1–I2 (patinatge), I4–I6 (claredat), la resta.

**Criteris de playtest:** (a) en 10 arrossegaments seguits, 0 canvis de jugador no demanats; (b) l'usuari descriu el cop de xut com "fort" sense que se li pregunti; (c) relació temps patinant/temps en menú+cinemàtica ≥ 1:1; (d) cap toc accidental al menú en 5 minuts de joc.
