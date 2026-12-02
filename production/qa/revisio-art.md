# Revisió d'art — OK Legends (desembre 2026)

Revisió feta per l'Art Director llegint `assets/art/manga/**` (PNG vistos un a un), `src/ui/TopCinematicView.ts`, `Sprites.ts`, `VectorArt.ts`, `Fons.ts`, `PanelSlot.ts` (parcial), `data/pistes.ts`, `data/equips.ts`, la documentació `docs/ok-legends/ART_I_CINEMATIQUES.md` i `PROMPTS_JUGADORS_V2.md`, i les captures de `production/qa/evidence/`.
No s'ha tocat cap codi ni cap asset. **Abast:** no s'han obert `porter_cara*`, `porter_base`, les porteries, els fons PNG ni la majoria de variants `_v2/_v3/_v4` (només `idle_v2/v3/v4` i `patina_2_v3`). Les observacions sobre aquests fitxers es basen en les captures o en el codi.

Prioritats: **CRÍTIC** = es veu malament a cada partida o trenca una regla de l'usuari · **IMPORTANT** = incoherència visible en una cinemàtica concreta · **MENOR** = polit o deute de documentació.

---

## CRÍTIC

### C1. El cicle de patinar `patina_1/2/3` són tres dibuixos diferents, no un cicle
- **Fitxers:** `assets/art/manga/jugador/patina_1.png`, `patina_2.png`, `patina_3.png` (i les seves `_v2.._v4`); `src/ui/TopCinematicView.ts` `cadencia()` (l. 87–92).
- **Problema:** cada fotograma canvia la composició sencera:
  - `patina_1`: el tors i el cap giren cap a l'**esquerra** de la imatge (3/4 de cara, mirant a l'esquerra); l'estic penja a l'esquerra amb una sola mà.
  - `patina_2`: mira a la dreta, però l'estic va **enrere i amunt** (pala a l'esquerra de la imatge, ~x 25, y 240) amb una mà, i l'altra mà és buida endavant.
  - `patina_3`: mira a la dreta i porta l'estic **endavant a dues mans**, amb la pala a terra a la dreta.
  L'estic canvia de mà i de costat, el cap gira 90°, la silueta i el bbox salten (bbox y0: 137 / 35 / 127). A 3,5–6,5 fps es veu com un parpelleig de tres jugadors diferents. A més, el codi **contradiu la documentació i la regla R15** («sprite de patinar fix amb petit balanceig»): el comentari de `cadencia()` diu «UNA de sola», però el codi fa el cicle `[1,2,3,2]`, i l'equip rival el fa al revés.
- **Proposta:** (a) a curt termini, tornar a R15: `cadencia()` sempre retorna una sola pose. **No ha de ser `patina_2`**, perquè té l'estic enrere i la pilota queda flotant (vegeu C2). La més adequada per portar pilota és `patina_3` (estic endavant, pala a terra a la dreta). Mantenir el balanceig i la inclinació per codi. (b) A mitjà termini, regenerar un cicle real de 3 fotogrames **a partir d'un sol fotograma clau** (el mateix tors, cap, mans i estic; només canvien les cames). Vegeu G1.

### C2. La pilota no és a la pala en les poses de patinar
- **Fitxers:** `src/ui/Sprites.ts` `PUNTA` (l. 37–42); `patina_1.png`, `patina_2.png`.
- **Problema:** `PUNTA.patina_1 = [470,462]` i `PUNTA.patina_2 = [470,462]` posen la pilota davant del patí dret, però en tots dos PNG la pala és a l'**esquerra** de la imatge (patina_1 ~ (65,440), patina_2 ~ (25,240)). Al regat, a la passada, a la sacada (beat 2, `patina_2` fix) i a l'enfilada del xut, la pilota va sola per terra mentre l'estic apunta enrere. Només `patina_3` té la punta ben mesurada. A més, a la vista de joc (`patinatge()`, l. 132) la pilota del portador es dibuixa a un `+44 px` fix, sense mirar `puntaEstic`, de manera que no segueix cap pose.
- **Proposta:** amb C1(a) el problema desapareix si es fa servir `patina_3`. Si es mantenen les altres poses, cal remesurar `PUNTA` sobre el PNG (pala real) o deixar de dibuixar-hi la pilota. A la vista de joc, fer servir `puntaEstic(pose)` en lloc dels 44 px.

### C3. El porter es llança: `k_dive` s'usa, contra la regla R18
- **Fitxers:** `TopCinematicView.ts` l. 463 (`Math.abs(kxT - kx) > 45 ? 'k_dive'`); `assets/art/manga/porter/porter_dive.png`.
- **Problema:** la regla de l'usuari diu «porter ajupit, no es llança». La documentació diu que `k_dive` «no s'usa a cap cinemàtica», però el codi el fa servir quan la pilota baixa va a més de 45 px. A més, `porter_dive.png` porta **línies de velocitat dibuixades** dins del sprite, cosa que trenca R14 (cap efecte als sprites).
- **Proposta:** treure `k_dive` d'aquesta branca: `k_guardes` o una pose nova `porter_peu` (cama estirada de costat, prevista a PROMPTS v2 §4). Retirar `porter_dive.png` de `assets/art/manga/` (moure'l a una carpeta d'arxiu) perquè el glob no el carregui.

### C4. `porter_atrapa` és un salt, no una parada ajupida
- **Fitxer:** `assets/art/manga/porter/porter_atrapa.png`.
- **Problema:** el cos és completament vertical i estirat, recolzat en una sola cama i amb el braç amunt: es llegeix com un salt. PROMPTS v2 demana «body still low with knees bent … (NOT jumping)». Al costat de `porter_idle` i `porter_guardes` (molt baixos i amples), el canvi de silueta és brusc.
- **Proposta:** regenerar-lo (G3) a partir de `porter_idle`: mateixa alçada de maluc, només s'aixeca el guant de captura.

### C5. Les variants de cara (`jugador_v/*_v2..v4`) contradiuen R12 i PROMPTS v2
- **Fitxers:** `assets/art/manga/jugador_v/` (39 PNG); `src/data/equips.ts` (`cara: 2/3/4`); `Sprites.ts` `nomPng`.
- **Problema:** la regla R12 i PROMPTS v2 diuen «una sola cara per a tothom, excepte l'estrella». Ara hi ha quatre cares (base, rapat i somrient, barba i cabell castany, pentinat de costat). En canvi, les estrelles Arnau i Dante fan servir la cara **base** (`cara: 0`), és a dir, la mateixa que no té cap tret especial. A més, `idle_v2` té un traç diferent (línia més fina i ombrejat amb trama, a l'estil del còmic occidental) i expressió somrient; no lliga amb el traç del 90 de la resta.
- **Proposta:** **decisió de l'usuari** (vegeu les preguntes del final). Opció A: complir R12, és a dir, tots `cara: 0` i una cara pròpia per a Arnau i Dante (G4). Opció B: mantenir la varietat, però actualitzar R12 i PROMPTS i repassar `_v2`, que és la que més s'allunya de l'estil.

### C6. Barreja de dos estils: personatges manga i retrats vectorials
- **Fitxers:** `src/ui/VectorArt.ts` `narrador()`, `arbitre()`; captures `pista-linies-hoquei-valla-blava-numeros-mapa.jpg`, `terra-perspectiva-pilota-petita-guardes-porter.png`.
- **Problema:** el retrat del narrador (32×40, cap rodó, ulls de cercle, estil pictograma) i el de l'àrbitre són la peça més visible de la meitat inferior i no tenen res a veure amb el manga cel·lular dels jugadors ni amb el fons pintat. És l'incoherència que més es nota a cada pantalla.
- **Proposta:** generar els retrats manga (G5) amb les mateixes emocions que el vector (neutre, sorprès, tens, eufòric) i boca oberta/tancada. Mentre no hi siguin, almenys donar al vector un contorn i ombra a dos tons com la resta.

---

## IMPORTANT

### I1. El porter té un altre estil i un altre equipament
- **Fitxers:** `porter/porter_idle.png`, `porter_guardes.png`, `porter_atrapa.png`, `porter_dive.png`.
- **Problema:** traç més fi i net (sense la línia gruixuda del 90 dels jugadors), pell molt més fosca, cabell platí, **ulleres o visera al front i cara descoberta** (PROMPTS v2 demana una careta amb reixa). La silueta i l'estil semblen d'un altre joc. En la vista de joc i en la mateixa escena de xut conviu amb jugadors de traç gruixut.
- **Proposta:** decidir si Adam porta casc amb reixa (més fidel a l'hoquei patins) o visera. Regenerar les poses de porter amb el full de personatge dels jugadors com a referència de traç (G3). El cabell ros és correcte (R12).

### I2. Escala del porter respecte del jugador
- **Fitxer:** `TopCinematicView.ts` (`ks = 3.9` a l'escena de porteria lateral; jugadors amb `ESC_Y(324) ≈ 2.98`).
- **Problema:** en el xut lateral, el porter (`fixa`) és un ~30 % més gran que el jugador de l'escena anterior, tot i que tots dos fan ~175 cm (`PORTERIA_CM`). En el tall, el canvi d'escala es nota. A més, `ESC_Y` **ignora l'escala `s`** que passa cada escena (`if (!o.fixa) s = ESC_Y(yb)`), de manera que la «perspectiva forçada» de la passada (passador 3,9 i receptor 2,0) i el defensa «minúscul al fons» del regat no es veuen com descriu el document. Només hi influeix `yb`.
- **Proposta:** calcular `ks` amb la mateixa regla que els jugadors (o amb `PORTER_K` respecte de la boca, com al xut des de darrere) i documentar a ART_I_CINEMATIQUES §4 que `s` no té efecte, o deixar que `s` funcioni quan l'escena vulgui perspectiva forçada.

### I3. Poses en un context equivocat
- **Passada amb pose de xut de pala:** `ALIAS.carrega/copeja = xut_pala_*` (`Sprites.ts` l. 20). Una passada curta es veu com un *slap* amb l'estic per sobre de l'espatlla. Proposta: una pose de passada pròpia (G2) o, com a mínim, fer servir `driblat` → `xut_pala_copeja` sense la fase de càrrega alta.
- **Totes les variants de xut fan servir el mateix dibuix:** `ras`, `reves`, `giro` i `lliscant` són àlies de `pala` (l. 22–23), però `PUNTA` té valors per a aquestes variants que ja no es fan servir (`xut_giro_copeja` y=115, `xut_lliscant_copeja` y=52...) i el `manifest.json` llista PNG que **no existeixen**. Cal decidir si es generen (G2) o si es netegen el manifest, `PUNTA` i `varXut()`.
- **Embolicada del regat:** l'atacant fa servir `defensa` (l. 263). Es veuen dos defenses de cara i l'atacant perd la lectura de qui porta la pilota. Proposta: atacant `driblat`, defensa `defensa`.
- **Xut des de darrere:** després de `esq_xut0` el xutador passa directament a `esquena` (pose de patinar d'esquena, l. 400). `esq_xut1` (la continuació del cop) **mai es mostra**. A més, `esq_xut1.png` **no és una vista d'esquena**: és un 3/4 de perfil mirant a la dreta amb la cara visible, i `NUM_ESQUENA.esq_xut1` posaria el dorsal al pit. Proposta: regenerar `esq_xut1` d'esquena (G2) i fer-lo servir al beat 2.
- **Sacada beat 2:** el receptor és `patina_2`, amb l'estic enrere, quan rep una pilota que li arriba (l. 238). Fer servir `idle` o `patina_3`.

### I4. Orientació «tots miren a la dreta» no es compleix en tots els PNG base
- **Fitxers:** `patina_1.png` (mira a l'esquerra, vegeu C1), `idle.png`, `idle_v*.png`, `defensa.png` (frontals, mirant l'espectador amb l'estic a la dreta), `cau.png` (cau d'esquena, amb els peus a la dreta).
- **Problema:** quan el codi els mirallitza per al rival, `idle` i `defensa` frontals queden simètrics i no es nota l'orientació. En canvi, `patina_1` acaba mirant **cap enrere** en tots dos equips.
- **Proposta:** norma de pipeline: tota pose de jugador de camp amb el pit i la mirada cap a +x (3/4 de perfil dret com a mínim). Revisar `idle` perquè giri més cap a la dreta (s'hi pot posar també la pilota amb més lectura).

### I5. Porteries de la vista de joc: vectors en lloc dels PNG
- **Fitxer:** `TopCinematicView.ts` `marc()` (l. 145–151).
- **Problema:** a la vista de joc la porteria és un rectangle blanc translúcid amb vora taronja de 3 px. A les cinemàtiques, en canvi, és el PNG `porteria_34` o `porteria_frontal`, amb marc taronja gruixut i xarxa dibuixada. És el mateix objecte en dos estils, i a més la vista de joc el dibuixa de cara amb una mida fixa (62×44).
- **Proposta:** fer servir `porteria_frontal.png` escalat a la vista de joc (o `porteria_34` amb flip), amb la mateixa escala `PORTERIA_CM` respecte del jugador.

### I6. Fons: tres llenguatges diferents en un mateix partit
- **Fitxers:** `fons/pavello_0..3.png` (públic pintat, amb llums i profunditat), `Fons.ts` `fons_tanca` (vector gris amb rectangles pastel; `tanca.png` **no es carrega** i el `tanca_blava.png` que esmenta el document **no existeix**), decorat del xut des de darrere dibuixat per codi (`cineXutDarrere` l. 361–369: paret `#2a3a70` amb rectangles, tanca blau cel, parquet degradat).
- **Problema:** en passar de la vista de joc al xut des de darrere, canvien la paret, la tanca i el terra. El pavelló pintat té un nivell de detall i d'il·luminació que els personatges (cel pla) no tenen, i els personatges hi «suren». Les captures mostren tanques diferents: blava (jpg) i fusta amb reblons (png).
- **Proposta:** (1) una sola tanca: decidir blava o fusta i carregar-la des de PNG a `Fons.ts`. (2) El xut des de darrere ha de fer servir `pavello_*` i `parquet_pla` projectat, no un decorat propi. (3) Baixar el contrast i la saturació del públic (o desenfocar-lo una mica) perquè els jugadors en destaquin: jerarquia figura/fons.

### I7. La pilota: la documentació diu una cosa i el codi en fa una altra
- **Fitxer:** `TopCinematicView.ts` `bolaAnime()` l. 79–82.
- **Problema:** el document descriu l'estirada i l'aixafada d'anime (`[FET]`), però el codi fa `void ang; void estira; void aixafa` i la pilota és sempre rodona. Les captures antigues (`art-png-xuts-i-porteries.png`) mostren la pilota estirada i molt grossa, i les noves la mostren petita. A més, a la vista de joc i al primer pla del regat la mida varia molt (`s` 2,6 a 3,4 per `BOLA_K`).
- **Proposta:** decidir-ho (vegeu les preguntes). Si es vol l'efecte manga, reactivar-lo amb límits suaus (estira ≤ 0,6). Si no, corregir ART_I_CINEMATIQUES §5. La vora clara de la pilota es manté, perquè funciona contra les genolleres negres.

### I8. Clons a la mateixa escena
- **Captura:** `pista-linies-hoquei-valla-blava-numeros-mapa.jpg` (sacada): dos jugadors iguals, mateixa cara i mateix fotograma, un tallat per la vora.
- **Problema:** la documentació diu «un sol jugador cada vegada» a la sacada, però la captura en mostra dos. Amb una sola cara (R12), dos companys en la mateixa pose es llegeixen com un error de duplicació.
- **Proposta:** a la sacada, només un jugador (com diu el codi actual: comprovar que la captura és vella i, si no, que no s'hi barregi la vista de joc). En general, dos jugadors del mateix equip a la mateixa escena mai en el mateix fotograma ni a la mateixa alçada.

---

## MENOR

- **M1. Documentació desfasada:** ART_I_CINEMATIQUES §2.1 té les puntes antigues (`idle` (412,437) contra `[475,447]` al codi), parla de PNG `xut_ras/reves/giro/lliscant` que no existeixen, diu que `cadencia()` retorna sempre `patina_2` (fals) i que `k_dive` no s'usa (fals). Cal actualitzar-la després de les decisions.
- **M2. `manifest.json` de `jugador/`:** llista 8 poses de xut sense PNG; i `celebra`/`esq_xut1`/`xut_*_carrega` tenen bbox amb `y1` > 471 (peus per sota de la línia base: el jugador «s'enfonsa» uns píxels). Repassar amb `prepare_sprites.py`.
- **M3. `porter_base.png`** no s'usa enlloc; o bé passa a ser el full de referència del porter (recomanat), o bé s'arxiva.
- **M4. `porter_dive`/`porter_atrapa` tenen el bbox fins a y 489–512:** la pose surt del quadre per sota; amb C3 i C4 se soluciona.
- **M5. Inclinació del porter de cara:** a `cineXutDarrere` el sprite `kf1` es gira 32° sencer (l. 394–395) per «anar cap a la pilota»: sembla que caigui. Fer-ho amb un desplaçament, sense gir, o amb una pose `porter_cara_costat`.
- **M6. Recolor de cabell del rival** (`CARES.rival.hair #d9a441`, ros daurat): tot l'equip rival és ros, com el porter Adam (que és de l'equip de l'usuari). Es pot confondre «ros = porter». Proposta: rival amb cabell castany o roig.
- **M7. Logo:** `fons/logo.png` viu dins de `fons/` i es carrega com a `fons_logo`; per ordre, hauria d'anar a `ui/` (`ui_logo_main.png`, segons la convenció de noms).
- **M8. Convenció de noms:** cap asset segueix `[categoria]_[nom]_[variant]_[mida]`; no cal renomenar ara (trencaria `ALIAS`), però els nous sí que haurien de seguir-la (p. ex. `char_jugador_patina_01.png`, `char_porter_peu.png`, `ui_retrat_narrador_euforic_boca.png`).

---

## Gràfics a generar (prompt breu, sempre amb el full de personatge com a referència)

| # | Fitxer(s) | Prompt breu (afegir al PREFIX de PROMPTS v2) |
|---|---|---|
| G1 | `patina_a/b/c` (cicle real) | «3-frame skating loop of the SAME key pose facing right: torso 35° forward, BOTH hands on the stick, blade on the floor in front-right; ONLY the legs change (A push-left, B glide, C push-right). Identical head, arms, stick in all frames.» Fer-ho en una sola imatge (tira de 3) perquè siguin coherents, i després retallar. |
| G2 | `passada_carrega/copeja`, `esq_xut1` (d'esquena) i, si es volen, `xut_ras_*` | Passada: «short push pass, stick low behind the front skate, both hands, no backswing above the hip». `esq_xut1`: «seen from BEHIND, follow-through, stick forward low to the right, back of the jersey fully visible, face NOT visible». |
| G3 | `porter_idle`, `porter_guardes`, `porter_atrapa`, `porter_peu`, `porter_cara`, `porter_cara_amunt` | PREFIX porter de PROMPTS v2 + «same thick 90s ink line as the field-player sheet; blond Adam; full cage mask (decidir); NEVER jumping, hips stay low; no speed lines». `porter_atrapa`: «from porter_idle, only the catching glove raised». |
| G4 | `*_estrella` (Arnau, Dante) — només si es tria l'opció A de C5 | «same body sheet, distinctive star face: (definir tret) …», només per a `idle`, `driblat`, `xut_pala_*`, `celebra`. |
| G5 | `narrador_{neutre,sorpres,tens,euforic}_{0,1}`, `arbitre_{0,1}` (+ targetes, si cal) | «bust portrait, anime sports manga 90s, thick ink line, 2-tone cel shading, 3/4 view facing right; TV commentator in red blazer with microphone / referee in black jersey with yellow stripes and whistle; mouth closed / open versions; plain white background». |
| G6 | `tanca` única (blava o fusta) | «rink barrier strip, side view, flat cel shading, low detail, seamless horizontal tile, matching the pavilion palette». |

## Reaprofitar

- **`patina_3.png`** com a pose fixa de patinar (C1a), amb la punta ja ben mesurada.
- **`porter_base.png`** com a full de referència per regenerar el porter (G3).
- **`porteria_frontal.png`** per a la vista de joc (I5).
- **`pavello_*` + `parquet_pla`** per al xut des de darrere, en lloc del decorat per codi (I6).
- **`assets/art/narrador/parla.png` i `*/portrait.png`** (carpetes antigues no carregades): revisar-los com a base dels retrats (G5) abans de generar-ne de nous.
- **`tanca.png`** (existeix i no es carrega): avaluar-lo com a tanca única (G6).

## Decisions pendents de l'usuari

1. **Cares (C5):** una sola cara + estrelles (R12) **o** mantenir les quatre cares i actualitzar la regla?
2. **Patinar (C1):** pose fixa (`patina_3`) ara i cicle nou més endavant, **o** esperar el cicle nou?
3. **Porter (I1):** careta amb reixa **o** visera com ara?
4. **Pilota (I7):** amb estirada/aixafada d'anime **o** sempre rodona?
5. **Tanca (I6):** blava **o** de fusta?
