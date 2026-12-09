# OK Legends — Referència: Captain Tsubasa IV (SNES, 1993)

Anàlisi de **com Tsubasa 4 fa cada jugada** (cinemàtiques, ritme, narració, menús) i com portar-ho a OK Legends.
Aquest document és de **referència i proposta**: no canvia cap codi. La implementació es decidirà a part.

- **Font:** vídeo «Captain Tsubasa 4: 1st Walkthrough [Scenario 1 (Sao Paulo vs Paysandú)] SNES», 29:37, canal Retro Games Squad
  (`https://www.youtube.com/watch?v=BsUkNfNiUH8`). Partit complet de 2 temps (resultat final 6-2).
- **Mètode:** skill `watch` (`.claude/skills/watch/`). Fulls de contacte de tot el vídeo (1 fotograma cada 4 s) per fer el mapa de jugades, i
  després fulls a 1-2 fotogrames/segon de 10 finestres de 20-60 s. Cap captura es guarda al repositori (són dels autors del joc): es citen
  per **temps del vídeo** (mm:ss).
- **Llegenda:** `[VIST]` observat directament · `[ESTIMAT]` durada calculada comptant fotogrames (±0,5 s) · `[NO VIST]` no apareix a les
  parts analitzades, no s'afirma res.
- **Idioma del joc:** japonès. Les traduccions de les frases són meves i aproximades.

---

## 1. Estructura de la pantalla (resposta curta a «per què sembla un altre joc»)

Tsubasa 4 té **dos modes de pantalla**, i el pas de l'un a l'altre és el que fa que sembli dinàmic:

| Mode | Què es veu | Quan |
|---|---|---|
| **Joc** `[VIST]` | A dalt: vista lateral de la pista que segueix el portador (cos gran, estadi al fons). A baix: **radar tàctic** (pista en perspectiva amb punts). Sobre el radar surt el **menú** «どうする?» («Què fas?») amb el nom del jugador i l'energia «ガッツ» (guts) | mentre el jugador decideix |
| **Cinemàtica** `[VIST]` | Pantalla completa de plans curts (cares, inserts, fons de moviment). A baix, sempre, el **narrador «ON AIR»** (retrat + globus de text amb vora d'espines) | des que s'executa l'acció fins que torna el joc |

Coincidència important: la nostra pantalla (visor superior + narrador + menú + radar) **ja és gairebé la mateixa disposició**.
La diferència no és el layout sinó **què passa entre dues decisions**.

Regles de composició que es repeteixen a tot el vídeo `[VIST]`:

1. **Marcador i rellotge**: durant la cinemàtica **desapareix el marcador** i només queda el rellotge, congelat. El marcador torna quan
   es veu la xarxa (gol) o en tornar al joc.
2. **Tres formats de pla**: panoràmic amb barres negres (cares), **quadre petit centrat sobre negre** (inserts de bota, pilota, xarxa,
   àrbitre), i pantalla completa (estadi, cel, camp).
3. **El narrador no s'atura mai** i canvia de frase a cada pla: sempre 1-3 línies curtes, sovint només el nom i el verb.
4. **Mai un clic entre plans.** Els únics punts d'espera són els menús de decisió.
5. **Cada tipus de moviment té el seu fons** (vegeu §2).

---

## 2. Catàleg de plans (vocabulari)

| Pla | Descripció `[VIST]` | Durada típica `[ESTIMAT]` | Ús |
|---|---|---|---|
| **P-CARA** | Cara gran en franja panoràmica, **fons de línies de velocitat vermelles** i barres negres. Una exclamació curta al narrador («いけー!» = «Vaig!», «これだ!» = «Això!», «ウッ!» = esforç) | 1-1,5 s | Inici de xut, tacle, esforç; només el protagonista de l'acció |
| **P-INSERT-BOTA** | Quadre petit centrat sobre negre: la bota entrant al cop de la pilota (fons de gespa en línies) | 0,5-1 s | Moment exacte del cop (xut, passada llarga) |
| **P-INSERT-BOLA** | Quadre petit: només la pilota (la bota entra a la capa següent) | 0,5 s | Abans del cop |
| **P-COS-VELOCITAT** | Cos del jugador **de dalt o 3/4**, sobre **fons de línies verticals verdes** que corren. El narrador diu el **nom de l'acció** | 2-4 s | Xut especial, regat especial |
| **P-COS-ESTRELLES** | Cos sobre **fons negre amb estrelles** de colors | 1,5 s | Regat especial (Passió Estampida) |
| **P-WIPE** | El cos apareix amb un **degradat/transició pixelada** en diagonal | 0,5 s | Entrada al xut normal |
| **P-CEL** | **Cel blau amb núvols**; la pilota creua l'enquadrament, a vegades en **diagonal** i **creixent** (s'acosta a càmera) | 1,5-2 s | Pilota en vol |
| **P-ESTADI-DIAG** | Graderia **inclinada** (roll d'anime) amb el jugador petit i la pilota a dalt | 1-2 s | Pilota viatjant cap a porteria |
| **P-ESTADI** | Pla general de l'estadi, graderia i tanca, jugador o porter creuant | 1-3 s | Porter que es llança, defensor que corre |
| **P-CAMP-DALT** | Camp en **franges diagonals verdes** vist des de dalt, pilota petita que s'acosta | 1 s | Aproximació al porter |
| **P-XARXA** | Quadre petit sobre negre: la **xarxa** amb la pilota dins (o el pal) | 2-2,5 s | Gol, pal |
| **P-CELEBRA** | Quadre petit: companys amb els braços alts, cel de fons | 4-6 s | Gol |
| **P-ARBITRE** | Quadre petit: **àrbitre** (cos sencer) | 1,5-2 s | Falta, xiulet, inici, fi |
| **P-GK-CARA** | Franja panoràmica: cara del **porter amb guant gran** | 3-4 s (amb menú) | Decisió del porter |
| **P-CAMP-LATERAL** | Vista lateral de joc: dos o tres jugadors petits corrent sobre el camp, **sense barres** | 1-3 s | Passada, regat, tacle, intercepció |
| **P-CAMP-PERSP** | Camp en **perspectiva inclinada** amb el jugador | 1 s | Triar destinatari de passada |
| **P-FILA-MIT** | Fila de jugadors en barra panoràmica (pre/post partit) | llarg | Fora de joc: pre-partit i vestidor |

Ressalts de **moviment** `[VIST]`: línies verticals verdes = «va molt ràpid»; cel = «la pilota vola»; franges diagonals = «el camp passa per sota»;
graderia inclinada = «tensió». **Un sol cos de jugador reutilitzat** per a tot; només la cara canvia, i només en P-CARA.

---

## 3. Jugada per jugada

Notació: `[temps en vídeo]` · plans en ordre · durades `[ESTIMAT]`. Les frases del narrador són en japonès al joc.

### 3.1 Portar la pilota (desplaçament lliure) `[VIST]`
- Vista lateral del portador, el fons s'hi mou. Sense menú, sense text a la pista: només el **narrador** diu coses del tipus
  «X-kun avança!» (むかっていく!), «X-kun passa!», «X-kun agafa la pilota!».
- El radar de sota mostra posicions. Quan hi ha decisió, **el rellotge s'atura i s'obre el menú** sobre el radar.
- El joc **no és continu**: és *decisió → seqüència → decisió*. El rellotge salta 10-30 s de partit per acció.

### 3.2 Menú de decisió `[VIST]`
- Finestra «どうする?» (Què fas?): nom del jugador, **ガッツ (guts)** disponible (400, 580…), i a la dreta l'acció amb el **cost**.
  Dues columnes: acció principal (パス, ドリブル, シュート) i, si es selecciona, les variants amb cost (トップスピンパス 30, パッションスタンピード 30,
  ドライブシュート 250, ネオサイクロン 500).
- Atac: «OFこうどう» (acció ofensiva). Defensa: «DFこうどう». Porter: «GKこうどう».
- El menú **mai** apareix sobre una cinemàtica; sempre sobre el radar, mantenint la vista lateral al fons.
- Estil: caixa blava fosca amb vora clara fina; el cursor és el text groc.

### 3.3 Passada normal `[VIST]` (11:20-11:50, 14:30-15:00)
1. Menú → **Passar** (パス) o variant (トップスピンパス 30).
2. **Triar destinatari**: pla P-CAMP-PERSP (camp en perspectiva) amb cursor i un text dalt «どこにパス?» (A on passes?).
3. P-CAMP-LATERAL del passador: narrador «X-kun, passa!» (≈ 1,5 s).
4. P-CEL: la pilota creua (≈ 1,5 s), narrador «X-kun, passada!».
5. P-CAMP-LATERAL del receptor: «X-kun, rep la pilota!» (パスキャッチ!) (≈ 1,5-2 s).
6. Torna el joc amb el receptor i el menú.
Total ≈ 6-8 s, **un sol clic** (el de triar destinatari).

### 3.4 Passada tallada (intercepció) `[VIST]` (23:30-24:00)
- Passa com 3.3 fins al pla del vol, però un **defensor entra des de baix** en primer pla (P-CAMP-LATERAL) i talla.
- Narrador: «X-kun ha arribat!» (がきた!) → «X-kun, passada tallada / ha pres la pilota!» (ボールをとった!).
- **No hi ha cara ni menú**; el defensor és el mateix cos amb altre color. El control passa a l'altre equip sense interrupció.

### 3.5 Regat vs defensor `[VIST]` (8:30-9:15, 11:20-11:45, 20:20-20:50)
1. Un defensor arriba (el narrador ho avisa: «X-kun ha arribat!» = がきた!). **Menú de decisió** (Driblar/Passar/Xutar).
2. **Driblar** → menú de regats: «Regat normal», «Heel Lift» (ヒールリフト!), o l'especial **Passió Estampida (30 guts)**.
3. Regat normal: P-CAMP-LATERAL, atacant i defensor es creuen (≈ 3 s), narrador «X-kun, regat!» → «Heel Lift!».
4. Regat especial: **P-COS-ESTRELLES** (cos sobre negre amb estrelles, ≈ 1,5 s, narrador «Passió Estampida!»), tallada a P-CAMP-LATERAL.
5. Resultat: «**Ho ha esquivat!**» (かわした!) (≈ 2 s) i torna el menú.
- El mateix cos de jugador amb pose de regat; **cap cara** en el regat normal.

### 3.6 Tacle (defensa) `[VIST]` (8:30-9:10)
1. El rival té la pilota. Menú **DF**: nom del defensor + opcions (Tacle). Cost implícit.
2. **P-CARA** curta del defensor (cara amb «ウッ!» d'esforç) (≈ 1 s) amb narrador «X-kun va a tacar!».
3. P-CAMP-LATERAL: el defensor **es llança a terra** (sprite de lliscar) i l'atacant passa per sobre o l'esquiva (≈ 2 s).
4. Resultat: «**Ha esquivat!**» (かわした!) si falla; «**X-kun ha pres la pilota!**» (ボールをとった!) si guanya.
- No hi ha tacles «fallits amb falta» al fragment vist: la falta és una altra via (3.8).

### 3.7 Bloqueig `[VIST]` (22:50-23:40)
- Defensa davant una passada o xut: menú **DF** amb opcions «Bloqueig» i «Bloqueig potent (Power Block) 180».
- P-CAMP-LATERAL: defensor en primer pla i passador/atacant a dalt; narrador «X-kun, bloqueig potent!».
- Resultat immediat: «Oooh!» → pilota **solta** (3.10) o «X-kun ha pres la pilota!».
- Un cop de **pilota solta** reabre el joc amb un narrador que diu qui la segueix.

### 3.8 Xut normal (Drive Shoot, 250 guts) `[VIST]` (11:20-12:20) — 18:20 de partit
1. Menú → **Xutar** → Drive Shoot (250) o Neo Cyclone (500).
2. **P-CARA** (3 s): cara de Tsubasa a la franja vermella, narrador «いけー!» («Vaig!»).
3. **P-WIPE** (0,5 s): el cos entra amb una transició en diagonal, pilota als peus.
4. **P-INSERT-BOTA** (1 s): bota que toca la pilota (so de cop).
5. **P-ESTADI-DIAG** (2 s): graderia inclinada, jugador petit i pilota alta; narrador «X-kun, Drive Shoot!».
6. **P-CAMP-DALT** (1 s) → **P-CEL** (2-3 s): la pilota creixent a la porteria.
7. **P-ESTADI** (3 s): porter es llança de costat; narrador «Sarsano-kun, es llança amb tot!» (けんめいにとぶ!).
8. **P-XARXA** (2,5 s): xarxa amb pilota; narrador «Gol! / Ha entrat! (きまった!ゴール!!)».
9. **P-CELEBRA** (4-6 s) + narrador llarg («El Neo Cyclone de Tsubasa ha travessat la porteria del Paysandú!»).
10. **P-ARBITRE** (2 s): «Kick-off del Paysandú» (キックオフです!).
Total ≈ 25-30 s amb **zero clics**. El marcador reapareix a la xarxa (pas 8).

### 3.9 Xut especial (Neo Cyclone, 500 guts) `[VIST]` (7:20-8:20, 27:00-27:40)
- Igual que 3.8 però el pas 3-4 es substitueix per **P-COS-VELOCITAT** (3-4 s) sobre línies verticals verdes: el narrador diu el **nom del xut**,
  i s'hi afegeix un **P-INSERT-BOTA** de 1 s després. Tot el pla de defensor (un company que corre i «no arriba!», だがとどかない!) s'intercala
  entre el pas 5 i el 6 (≈ 2,5 s).
- La cara només surt **una vegada**, al principi.

### 3.10 Pilota solta / rebot `[VIST]` (14:30-15:00, 19:40-20:00, 33:00)
- Després d'un xut aturat, parat, pal o bloqueig: **P-CEL** amb pilota que baixa lenta (1,5-2 s), narrador «Ha quedat solta!» (こぼれ玉になった~!).
- Segon pla P-CAMP-LATERAL: un jugador «Segueix la pilota!» (フォローした!), de qualsevol equip. Torna el joc.

### 3.11 Aturada del porter `[VIST]` (14:30-14:50, 19:40)
- **Decisió pel porter** (quan el xut és del rival i el jugador té el porter): **P-GK-CARA** (cara amb guant gran, 3-4 s) amb menú «GKこうどう»
  → **Catch / «Braç dret d'or (おうごんのみぎうで) 200 guts»** o **Punching (パンチング)**.
- **P-ESTADI**: el porter es llança, la pilota passa pel costat. Narrador «Ho ha parat!» (とめた~!) o «Punching!».
- Si és puny/rebot → 3.10. Si és captura → torna el joc amb el porter amb la pilota.
- A les parades **no es mostra** la cara del porter mentre es llança: només la mà de P-GK-CARA i el sprite d'estadi.

### 3.12 Falta i penal `[VIST]` (19:55-21:00)
1. Un defensor rival cau o el portador cau (P-CAMP-LATERAL). Narrador «X-kun ha caigut!» → «Falta de X-kun!» (はんそくだ!).
2. **P-ARBITRE** (2 s ×2): xiulet i àrbitre. Narrador «Sanpaulo té un **penal**» (ペナルティキックがあたえられます!).
3. **Menú «ペナルティキック»**: «Tria el xutador» amb la llista de jugadors (cursor) sobre el radar. Es poden fer servir els jugadors de l'equip.
4. **Pla del porter** (camp inclinat amb porteria): fletxes de **colors** per triar direcció; narrador «Sarsano ha descobert un forat/ha llegit!».
5. P-CAMP-LATERAL xutador (1 s) → P-INSERT-BOTA → P-XARXA o **pal** («Ha donat al pal!», あっとゴールポストにあたった!) → pilota solta (3.10).
- Només un clic per triar xutador; el resultat és automàtic.

### 3.13 Sacada, mig temps, final `[VIST]`
- **Sacada**: P-ARBITRE (xiulet) → joc. El narrador diu «Kick-off de X!» (キックオフです!).
- **Mig temps / final**: cartell del marcador, menú del vestidor (Continuar partit, Dades d'equip, Canviar). Pantalla de resultat amb retrat de jugadors.
- **Fora de joc, córner, saque de banda, gol en pròpia, canvi de jugador** `[NO VIST]`. No s'afirma res.

### 3.14 Narrador `[VIST]`
- Retrat d'un comentarista amb ulleres i etiqueta «ON AIR» a l'esquerra; globus blau fosc amb **vora d'espines** a la dreta.
- **Una frase per pla**, sovint nom + verb («Tsubasa-kun, Neo Cyclone!»). Exclamacions de tres tipus: *verb d'acció* («va», «passa»),
  *nom del colp* («Drive Shoot!») i *reacció* («Oooh!», «Ha quedat solta!», «Gol!»).
- En el gol: tres línies llargues de lluïment. En la resta: una línia.
- **Sempre visible** a la franja inferior durant les cinemàtiques, mai tapa la peça principal.

---

## 4. Ritme (comparat)

| Aspecte | Tsubasa 4 `[VIST]/[ESTIMAT]` | OK Legends (segons `revisio-jugabilitat.md` i `Beats.ts`) |
|---|---|---|
| Durada d'un xut sencer | 25-30 s **sense clics** (inclou celebració) | ~6 s amb **1 clic** |
| Plans per xut | 9-12, de 0,5 a 4 s | 3-4 beats de 1-1,5 s en una mateixa escena |
| Clics per xut | 0 (només el menú abans) | 1 al resultat |
| Plans de pilota viatjant | 4-5 (cel, diagonal, camp, estadi, xarxa) | 1 (lineal) |
| Cares | 1 pla, només al principi | Cares incrustades a tots els cossos |
| Narrador | 1 frase per pla, sempre en moviment | Narrador per beat, text lent |
| Decisions per minut | ~1 cada 15-25 s de vídeo | ~1 cada 6 s de patinar + 6 s de cinemàtica |
| Menú | Sobre el radar, mai sobre cinemàtica | Panell amb opcions al mateix lloc |
| Rellotge | Congelat en cinemàtica; salta a l'acabar | Continu (20 min en 2 min reals) |

---

## 5. Proposta per a OK Legends

> Pendent d'aprovació. Cap d'aquests canvis està fet.

### 5.1 Un sol format de **guió de plans** (dades)
Substituir els beats fixos per llistes de plans en un fitxer `data/plans.json`, un guió per jugada i per resultat. Esquema orientatiu:

```jsonc
{
  "xut_normal_gol": [
    { "pla": "cara",        "dur": 1.2, "fons": "linies_vermelles", "narra": "{xutador}: Vaig!" },
    { "pla": "insert_bota", "dur": 0.8 },
    { "pla": "estadi_diag", "dur": 1.8, "narra": "{xutador}, {colp}!" },
    { "pla": "cel_creix",   "dur": 2.0 },
    { "pla": "porter",      "dur": 2.0, "narra": "{porter} s'estira!" },
    { "pla": "xarxa",       "dur": 2.0, "narra": "Gol!" },
    { "pla": "celebra",     "dur": 4.0 }
  ]
}
```
El narrador i les variables (`{xutador}`, `{colp}`, `{porter}`) es resolen amb `i18n/ca.ts`. El guió inclou el resultat (gol, aturada, pal, bloqueig…).

### 5.2 Plans nous que necessitem (taula de treball)

| Pla | Reutilitza | Falta |
|---|---|---|
| cara | cares per equip + retrat | fons de **línies de velocitat** i franja amb barres |
| insert_bota / insert_bola | `anim_xut_lat` | quadre petit centrat + so de cop |
| cos_velocitat | `anim_xut_front`, `anim_corre_cam` | **fons de línies verticals** que corren (shader o bandes) |
| cel / cel_creix | `fons` | pilota que **creix** i gira + núvols amb parallax |
| estadi_diag | fons de pavelló | **roll** (inclinació) de la graderia |
| camp_dalt | parquet en perspectiva | franges diagonals o parquet en vol |
| xarxa | porteria | quadre petit sobre negre amb pilota dins |
| celebra | pose de celebració | un pla d'equip amb braços alts |
| arbitre | retrat existent | cos sencer petit sobre negre |
| porter_cara | `porter_cara_*` | guant gran, panoràmic |

### 5.3 Jugades → guions (resum)
- **Passada:** passador (lateral) → cel (pilota) → receptor, ≈ 6-8 s. **Tallada:** defensor entra des de baix al pla del cel.
- **Regat:** menú → 2 plans laterals → «ha esquivat!» (≈ 4-5 s). **Regat especial:** pla d'estrelles.
- **Tacle:** cara curta → lliscada lateral → resultat. **Bloqueig:** pla lateral amb defensor en primer pla → pilota solta.
- **Xut:** 8-9 plans (§3.8). **Xut especial:** afegeix cos_velocitat + defensor que «no arriba».
- **Aturada:** cara del porter amb guant → vol → pilota solta o captura. **Pal:** xarxa/pal + pilota solta.
- **Falta + penal:** àrbitre ×2 → menú de xutador → pla del porter amb direcció → xut.
- **Pilota solta:** cel lent → «X segueix la pilota».

### 5.4 Ritme
- **Rellotge de joc congelat** durant les cinemàtiques (`MatchEngine.ts`), amb un petit salt en tornar al joc, en comptes de córrer.
- **Zero clics entre plans**; un clic o toc permet **saltar** la cinemàtica (accessibilitat) i només els menús d'acció esperen.
- **Menú sempre sobre el radar** (ja ho fem), mai sobre la cinemàtica.
- Aplicar també les xifres de `production/qa/revisio-jugabilitat.md` (`vel_global`, `duel_radius`, `duel_cooldown`) per reduir el temps entre menús.

### 5.5 Pla de feina suggerit (ordre)
1. **Infraestructura de plans** (`data/plans.json`, reproductor, narrador per pla) — substitueix `Beats.ts`/`TopCinematicView.ts` pas a pas.
2. **Xut normal i gol** (el més visible), amb fons de velocitat, cel, estadi diagonal, xarxa i celebració.
3. **Passada i intercepció**, **regat/tacle/bloqueig**.
4. **Aturada, pal, pilota solta**.
5. **Falta, penal, àrbitre**.
6. **Xuts especials** i regats especials.
7. Ajustar el rellotge i el ritme (§5.4).

Cada punt: captura a `production/qa/evidence/` com demana `CLAUDE.md` (UI i Visual/Feel).

### 5.5.1 Estat de la implementació (2026-12-03)

- **FET — xut per plans** (passos 1-2 de l'ordre): `data/plans.json` + `src/core/Plans.ts` (guió i durades), `Beats.ts`/`MatchEngine.ts`/`Guio.ts`
  (beats = plans, una frase per pla) i `TopCinematicView.cineXutPlans` amb els plans `cara`, `cos`, `insert_bota`, `cel`, `porter` i `resultat`
  (els dos últims reaprofiten l'escena de porteria existent). Un xut normal dura ≈ 8 s i un d'especial ≈ 10,2 s, sense cap clic.
- Config: `plans_xut` (0 = torna als 5 beats antics) i `plans_ritme` (multiplica totes les durades) a `data/config.json`.
- Evidència: `production/qa/evidence/xut-plans-1-cara.png` … `xut-plans-6-resultat.png`. Tests: `tests/unit/plans.test.ts` i el test «un xut avança sol pla a pla».
- **FET — passada i regat per plans** (2026-12-03): mateixa mecànica (`plansPassada`, `plansRegat` a `Plans.ts`; claus `mira/passa/vaPer/avanca/troba/fa/final`
  a `Guio.ts`). Passada: `busca`, `passa`, `cel_passada` (cel amb la pilota que se'n va), `vol` (la pilota viatja i arriba o és tallada) i `resultat`.
  Regat: `avanca`, `troba`, `jugada` i `resultat`; el regat especial afegeix el pla `estrelles` (fons de camp d'estrelles amb la pose del regat).
  Flags `plans_passada` i `plans_regat` (0 = beats antics). Evidència: `passada-ok-*`, `passada-tallada-*`, `regat-ok-*`, `regat-especial-*` a
  `production/qa/evidence/`. 71 tests passen.
- **FET — tacle, bloqueig i marcatge** (2026-12-03): pla `defensor` (franja amb el nom de l'acció: entrada vermella, bloqueig blau, marcatge verd) després de `troba`
  al regat i de `passa` a la passada, només si hi ha un defensor de camp amb acció `d_*`. Tacle = llisca, bloqueig = salt amb línies que es tanquen, marcatge = pas lateral.
- **FET — aturada amb la cara del porter**: pla `porter_cara` (franja blava, primer pla de cara) entre `cel` i `porter` a tots els xuts. El jugador només
  decideix el porter en el menú d'acció davant d'un xut rival (`menuPorter`); la resta és automàtic.
- **FET — defensor que «no arriba»**: pla `no_arriba` als xuts especials si hi ha un rival de camp (`d.noArriba`): es llança sobre línies de velocitat i cau.
- **FET — celebració del gol per plans** (`gol` a `plans.json`, flag `plans_gol`): `celebra` (golejador i dos companys saltant), `cara_gol` (franja groga) i `grada`
  (afició dibuixada amb confeti). Total 5,2 s.
- **FET — àrbitre**: si hi ha falta, la jugada acaba amb el pla `arbitre` (FALTA!, qui l'ha comesa, targeta i PENAL!/LLIURE DIRECTE!); el retrat de l'àrbitre surt al narrador.
- **FET — rellotge congelat**: el rellotge només baixa patinant; en duel, menú i cinemàtica és aturat (test «el rellotge del partit només baixa patinant»).
- Evidència: `tacle-*`, `bloqueig-*`, `marcatge-*`, `passada-bloqueig-*`, `xut-especial-*`, `falta-penal-*`, `gol-*` a `production/qa/evidence/`. 77 tests.
- **FET — pilota solta per plans** (`pilota` a `plans.json`, flag `plans_pilota`): `pilota_busca`, `pilota_disputa` (estic contra estic, carrera o intercepció segons l'opció triada) i `resultat`; el resultat s'aplica en acabar la cinemàtica (`aplicaPilota`).
- **FET — vista de dalt amb graderia inclinada**: pla `camp` a la passada (entre `cel_passada` i `vol`): pista en planta amb tots els jugadors, el camí de la pilota i dues graderies en diagonal.
- **FET — sons de cop revisats**: `copFort` (xut especial), `cop` (xut), `copSuau` (passada), `tacle`, `parada` al bloqueig, `xoc` a la disputa de la pilota i `ovacio` a la graderia del gol.
- **FET — revisió d'art i jugabilitat (2026-12-03):** un clic salta al pla `resultat` (i un altre acaba la jugada); la celebració del gol també es pot saltar; `plans_ritme` invàlid ja no penja el joc i cap pla baixa de `plans_min_s` (0,5 s); `no_arriba` només si el rival és a menys de `plans_noarriba_radi` (9 m); el pla `defensor` mai queda mut; el sostre del pavelló substitueix el cel; `insert_bota` gairebé a pantalla completa amb flaix; cares a sang amb el nom gran; graderia del gol amb l'afició il·lustrada del fons i silueta de fans. 86 tests.
- **FET — acabats:** paleta única per significat (`PAL` a `TopCinematicView.ts`: atac taronja; entrada vermella, bloqueig blau, marcatge verd; fons de xut verd, especial fosc amb estrelles), franja d'acció amb el nom de la jugada als plans `cos`, `passa`, `jugada` i `defensor`, àrbitre il·lustrat al seu pla, tipus `Duel`/`ClauNarra` a `Plans.ts` i `Guio.ts`, i `factor_vol` (`plans.json`) i `beat_final_factor` (`config.json`) fora de `Beats.ts`.
- **PENDENT:** res.
- **Diferències respecte a Tsubasa 4 (conscients):** el cos és el nostre sprite frontal/lateral (no vist de dalt); la inserció de la bota és la mateixa
  imatge ampliada i retallada, no un dibuix a part; el pla del defensor que «no arriba» (xuts especials) encara no hi és.

### 5.6 Preguntes obertes
- ~~Rellotge congelat?~~ **Decidit (2026-12-03): congelat** en duel, menú i cinemàtica; baixa només patinant.
- ~~Porter controlat pel jugador?~~ **Decidit (2026-12-03):** només decideix l'acció del porter quan el rival xuta; la resta és automàtic.
- Quin nivell de **cares** per xut: només al principi, com al joc de referència, o també al porter i al defensor?
- Volem també **Neo Cyclone** i altres colps amb nom, o un sol catàleg de colps (ja n'hi ha a `data/accions.json`)?

---

## 6. Límits d'aquesta anàlisi

- S'han mirat unes 10 finestres de 20-60 s (≈ 8 min de 29) a 1-2 fotogrames/segon. Les durades són estimades.
- No hi ha àudio analitzat (les captions són automàtiques i no serveixen): **els sons de cop, xiulet i música no s'han estudiat**.
- No s'han vist fora de joc, córners, sacades de banda, canvis ni pròrroga.
- La traducció del japonès és aproximada; els noms dels colps són els del joc.

### 5.5.2 Revisió després de provar-ho al mòbil (2026-12-03)
- Qualsevol rival a prop del portador (sense con frontal) obre el duel, també quan el portador és el rival i l'usuari el toca; la IA no xuta si està marcada.
- Una passada sense rival al segment és sempre correcta; `intercepta_radi` 1,6.
- Pilota més gran (`BOLA_K` 0,55, mínim en vol) i sense cua; minimapa amb punta de fletxa de direcció (ja no hi ha la diana).
- Sense botó d'acció ni rètol: un toc/clic a qualsevol lloc obre el menú; la barra de baix només mostra nom i energia a tot l'ample.
- Seqüència del xut: cara → cos (carrega) → cara del porter → cop → vol → estirada del porter → (gol) pla `xarxa` (només gol): una de les dues il·lustracions manga (`assets/art/manga/xarxa/xarxa_front.png` o `xarxa_lat.png`, escollida a l'atzar a cada gol amb la llavor del joc) amb la pilota negra tibant la xarxa; la imatge vibra a l'impacte i la pilota gira (taques i reflexos vectorials); durant el resultat es manté | (parada) animació del rebuig.
- Pla `xarxa` (només gols): pilota gran que entra a la xarxa, que es deforma i vibra; sense porter.
- Menú del porter quan xuta el rival: primer pla de la cara del porter.
- Sacada: la de la IA és automàtica (`sacada_ia_s`); la de l'usuari espera el seu toc.

### 5.5.3 Gol: celebració amb clic, entrada multi-tàctil i sons
- El gol es queda al pla `celebra` (golejador celebrant) fins que el jugador fa clic (mínim `gol_clic_min_s`); el primer clic continua amb `cara_gol` i graderia, el segon salta la cinemàtica. Es mostra "toca per continuar".
- `input.ts`: un segon dit és una acció immediata (obre el menú d'acció, també patint sol); el toc d'un sol dit tolera 16 px / 450 ms.
- `Sfx.ts`: només queden els tres xiulets de l'àrbitre.

### 5.5.4 Cara a cara amb el porter, aixeca i pica, dorsals
- Si el portador de l'usuari arriba a `cara_porter_radi` (3 m) del porter rival o travessa la línia de porteria, s'obre el menú **Xutar · Driblar · Passar · Aixeca i pica** (`menuPorteria`, `iniciaCaraAPorter`, `d.special = 'cara'`). El regat guanyat dóna xut de bonus.
- **Aixeca i pica** (`x_aixeca`): una sola acció; el pla `aixeca` substitueix el `cos` (la pilota puja amb l'estic i es pica a l'aire).
- A les vistes de joc i de duel només surten el portador i, si és al menú, el defensor: cap company o rival extra.
- **Marcar** (`d_marcatge`) no costa energia: el menú ho indica («Energia: sense cost»).
- Dorsals: el número es calcula amb l'origen real del sprite i l'escala de la textura.
- El gol espera el clic sense text.

### 5.5.5 Constructor de cares
Cos únic sense cap + cap buit vectorial + 10 cabells i 4 barbes per jugador, amb editor (`cares.html`); veure `docs/ok-legends/CAPS.md`. Els moviments especials, lligats a una cara concreta, queden pendents.

### 5.5.6 Passada, duel per la pilota i àrbitre «a l'Captain Tsubasa» (2026-12-09)
- Codi nou: `src/ui/CamPassada.ts` (càmera manual: l'aspecte Tsubasa no gira ni amplia el visor; ratlles dirigides, línies de concentració, estela, bandes) i `src/ui/PlansPassada.ts` (els plans). `TopCinematicView` només n'hi passa un context (`ctxPas`).
- Passada (2,4 s sense defensor): `passa` = tall als ulls inclinat + passador baix amb diagonal i cercle de mira sobre el receptor; `insert_bota` = el cop a pantalla gairebé completa amb ratlles cap al receptor i tall de llum; `vol` = pilota amb estela creuant en ralentí final (el defensor entra des de baix); `resultat` = tall al receptor amb zoom-in i aturada de fotogrames, o la tallada del defensor, la falta o la paret; `camp` = vista de dalt inclinada que s'apropa.
- Duel per la pilota: `pilota_busca` = cara a cara dividit en diagonal; `pilota_disputa` = xoc d'estics amb flaix, carrera en diagonal o intercepció; `resultat` = guanyador gran, perdedor a terra.
- Àrbitre (2,0 s): cop de zoom al xiulet, pantalla dividida amb la cara sorpresa de qui ha comès la falta, targeta i banda inclinada. Evidència: `production/qa/evidence/cine-passada-*.png`.
