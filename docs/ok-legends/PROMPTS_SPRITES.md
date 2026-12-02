# OK Legends — Prompts per generar els sprites i les animacions

Document de treball per a l'art final del joc (substitueix els gràfics vectorials provisionals de `src/ui/VectorArt.ts`).
Tot en català, igual que el joc. Els prompts van en anglès perquè els generadors d'imatges l'entenen millor; les notes i les
instruccions, en català.

> **Què ha canviat respecte a la versió anterior**
> 1. L'equipació **ja no es genera amb els colors d'un equip**: el jugador tria el color de la samarreta, dels pantalons i de les
>    mitgetes a la portada. Els sprites es generen amb **colors clau** (§2) i el joc els recolora (`src/ui/Recolor.ts`).
> 2. L'estil és **manga esportiu exagerat** (desproporcions, perspectives impossibles, línies de força), no un anime «net» de perfil (§1).
> 3. Hi ha **vistes noves** que ja fa servir el joc: d'esquena, porter de cara, retrat de l'àrbitre i primers plans (§4.3 i §5).

## 0. Regles que s'han de complir SEMPRE

- **Esport:** hoquei patins (rink hockey), **NO** hoquei gel, **NO** hoquei línia.
  - **Patins de 4 rodes** en dues línies (quad roller skates), botes altes i rodes ben visibles (grans: és un element d'estil).
  - **Genolleres** grans i **guants** gruixuts.
  - **Estic de fusta corbat** (curt a la punta, no com el de gel) i **bola SEMPRE NEGRA** (mai blanca, mai taronja).
  - Porter: mascareta, **guardes de les cames** grosses, guants de porter, peto acolchat, estic curt.
- **Estil:** manga esportiu dels 90 (*Captain Tsubasa*) amb **desproporcions i exageració** (bloc base, §1). Adaptat a l'hoquei patins,
  amb colors saturats i sense soroll de textura.
- **NO** pixel art, **NO** fotorealisme, **NO** 3D, **NO** text, números ni logotips dins la imatge (el joc posa els números).
- **Vista:** el perfil mirant a la **dreta** és només la vista **base**. Cada pose té la seva càmera (taules 4 i 5): contrapicat, tres quarts,
  d'esquena, de cara, des de dalt en diagonal. Els del rival es giren per codi (flip), no cal generar-los mirant a l'esquerra.
- **Fons:** transparent (o un sol color pla per treure'l després). Cap pista, cap públic, cap ombra al terra.
- **Llum:** des de dalt a l'esquerra; ombra de color pla per sota i **llum de contorn** (*rim light*) clara a la vora oposada.
- **Mida de treball:** 512 × 512 px, cos sencer dins del quadre (fins i tot amb l'exageració), peus a 8% del límit de baix i la mateixa
  escala en totes les poses. Exportar també a 256 × 256. Les poses amb perspectiva extrema (primers plans) poden retallar el cos, però
  han de seguir fent servir el mateix quadre de 512 × 512.
- **Colors clau obligatoris** a l'equipació (§2) i **cap altre element** del dibuix pot ser magenta, cian, groc ni verd pur.

## 1. Bloc base (enganxar al principi de TOTS els prompts)

```
Full-body anime sports character sprite in the over-the-top style of 90s sports manga (Captain Tsubasa, Slam Dunk), adapted to ROLLER HOCKEY (rink hockey). EXAGGERATED MANGA PROPORTIONS: very tall slender body about 8.5 heads tall, small head, narrow waist, extremely long legs, oversized hands and thick gloves, oversized quad roller skates with big four-wheel plates in two rows, the wheels WHITE (or black), never yellow, magenta, cyan or green, dark skate boots (navy, gray or black), huge knee pads, a short curved wooden hockey stick and a BLACK ball. Huge expressive eyes with sharp star-shaped highlights, spiky glossy hair that flows with the motion, intense facial expression, sweat drops. Dynamic pose with strong foreshortening and wide-angle perspective, twisting spine, impossible but spectacular anatomy, the body breaking the frame outline. Thick dark outline with varying line weight, flat two-tone cel shading plus a bright rim light, saturated colors. KIT IN KEY COLORS: jersey pure magenta #FF00FF, shorts pure cyan #00FFFF, socks pure yellow #FFFF00, flat shading using only darker shades of the same hue, no numbers, no logos, no stripes. Plain transparent background, no floor shadow, no text. Not pixel art, not realistic, not 3D, not ice hockey.
```

### Receptes d'exageració (afegir segons la pose)

| Recurs de manga | Frase per al prompt |
|---|---|
| Cames gegants en perspectiva | `extreme foreshortening, the front leg and skate enormous in the foreground, the head small in the distance` |
| Contrapicat (*low angle*) | `dramatic low-angle shot from the floor, looking up at the player, towering figure` |
| Horitzó inclinat (*dutch angle*) | `tilted dutch angle camera, dynamic diagonal composition` |
| Línies de força | `bold manga speed lines radiating from the point of impact, motion blur on the stick` |
| Imatges residuals | `three fading after-images of the player trailing behind` |
| Suor i tensió | `sweat drops flying, clenched jaw, veins on the forearm` |
| Impacte | `white impact flash and shockwave ring at the contact between stick and ball` |
| Energia (només tècniques especials) | `glowing energy aura in a single flat color, comic-style burst shapes` |

## 2. Equipacions: colors clau i recolorat al joc

**Es pot fer, i és la manera de fer-ho bé:** el jugador tria **tres colors independents** (samarreta, pantalons, mitgetes) i el nom de
l'equip a la portada (`src/scenes/TitleScene.ts`, desat al navegador). Els mateixos sprites serveixen per a qualsevol equip.

**Per què no «equipació blanca».** Una equipació tota blanca només es pot acolorir d'un sol color (multiplicant tot el sprite) i no permet
separar samarreta, pantalons i mitgetes. Per això els sprites es generen en **colors clau**: tres tons purs que no apareixen enlloc més del
dibuix, i el joc els substitueix píxel a píxel:

| Peça | Color clau al sprite | To (HSV) | S'acoloreix amb |
|---|---|---|---|
| Samarreta | **magenta pur** `#FF00FF` (ombra: el mateix to més fosc, p. ex. `#B200B2`) | 300° | color de samarreta triat |
| Pantalons | **cian pur** `#00FFFF` (ombra `#00B2B2`) | 180° | color de pantalons triat |
| Mitgetes | **groc pur** `#FFFF00` (ombra `#B2B200`) | 60° | color de mitgetes triat |
| Samarreta del porter | **verd pur** `#00FF00` (ombra `#00B200`) | 120° | groc (o verd si la samarreta de l'equip és groga) |

Funcionament (`src/ui/Recolor.ts`, provat a `tests/unit/core.test.ts`): per a cada píxel prou saturat (S ≥ 0,45) amb el to a ± 22° d'un color clau,
el color triat se li aplica multiplicat pel valor del píxel; així la zona base queda del color exacte i l'ombra una mica més fosca. La pell, la
fusta de l'estic, el negre i el blanc no es toquen. Els vorets suavitzats es barregen.

Regles perquè el recolorat funcioni:

- Els colors clau han de ser **plans i purs** (només dos tons: base i ombra). Sense degradats, sense textura, sense brillantors blanques
  damunt la roba.
- **Cap altre element** pot tenir un to magenta, cian, groc ni verd: ni cabell, ni ulls, ni rodes (blanques o negres), ni guants ni botes (fosques), ni genolleres (grises o blau fosc), ni estic (fusta marró), ni
  bola (negra), ni cintes del cap (blanques o negres), ni les mascaretes (gris metàl·lic).
- Detalls que **no** són recolorables i es queden tal com es dibuixen: contorn fosc, genolleres i guants (gris fosc), patins (negre i blanc),
  vora del coll (blanc), pell i cabell.
- **Cap número ni logotip** dins la imatge; el joc el dibuixa. A les vistes d'esquena, l'espatlla queda llisa per posar-hi el número per codi.
- Perquè la samarreta quedi bé amb tots els colors, el dibuix no ha de portar franges ni ratlles: només la forma i l'ombra.

**Equipacions per defecte** (valors del joc a `src/data/equipament.ts`; ja no es dibuixen als sprites, són només els colors que el joc aplica):

| Equip | Samarreta | Pantaló | Mitgetes | Porter |
|---|---|---|---|---|
| **HC Alpicat** (per defecte) | vermell `#d7263d` | negre `#15151c` | **negres** `#15151c` | groc `#f2c200` |
| **Rival Olímpic** | blau `#2d6cdf` | blanc `#f4f1ea` | blaves `#2d6cdf` | verd `#24b070` |

Paleta triable a la portada: vermell `#d7263d`, blau `#2d6cdf`, blanc `#f4f1ea`, negre `#15151c`, groc `#f2c200`, verd `#24b070`,
taronja `#ff7a2a`, lila `#8a3fd1`. Si el jugador tria una samarreta massa semblant a la del rival, el rival canvia sol de color
(`kitRival`). La bola és **sempre negra**.

## 3. Els jugadors: una sola cara per a tothom i una estrella per equip

Decisió de disseny: **tots els jugadors de pista de tots els equips tenen la mateixa cara, el mateix cabell i la mateixa complexió.** Es distingeixen
només pel **número** (que posa el joc) i pel **color de l'equipació** (que tria el jugador). Només tenen un disseny propi:

- **L'estrella de cada equip:** Arnau (HC Alpicat) i Dante (Rival Olímpic). És l'ala esquerra, la que fa la tècnica especial més vistosa.
- **El porter** (casc, mascareta i protecció, per tant es veu diferent). Adam, el porter de l'Alpicat, té el **cabell ros**.

Per ara **no hi ha suplents**: cada equip és porter + 4 jugadors de pista.

Es genera **una sola vegada** el jugador base en pose neutra (`idle`) i després es fa servir com a referència (*character reference*) per a la resta de
poses i per a tots els jugadors. **Cap prompt parla de colors d'equip:** tots porten l'equipació en colors clau (§2).

| Qui | Equip | Disseny | Prompt (després del bloc base) |
|---|---|---|---|
| **Jugador base** (Teo, Pol, Kenneth; Ragnar, Orion, Lucian) | Tots | **Morè, pell bronzejada, cabell negre i curt, cara decidida** | `field player, tanned skin, short black hair, determined square-jawed face, athletic build, no headband, no beard, no ponytail` |
| **Arnau** (2) — estrella | HC Alpicat | Diferent: es veu de lluny | `STAR player, tanned skin, brown spiky hair tied in a long flowing ponytail with a lock over one eye, big confident grin, glowing sharp eyes, slightly taller and more muscular, the player the camera loves` |
| **Dante** (8) — estrella | Rival Olímpic | Diferent | `STAR player, tanned skin, long silver-white hair tied back in a ponytail, a scar across the left eyebrow, fierce smirk, glowing sharp eyes, slightly taller and more muscular` |
| **Adam** (1) — porter | HC Alpicat | **Cabell ros** | `goalkeeper, blond hair visible under the mask pushed up, calm and calculating look, white face mask with dark visor, chest protector in pure green #00FF00 with a darker green shadow, enormous leg guards, huge keeper gloves, short stick, tanned skin` |
| **Zeno** (1) — porter | Rival Olímpic | Com el base, amb mascareta | `goalkeeper, short black hair under the mask pushed up, tanned skin, white face mask with dark visor, chest protector in pure green #00FF00, enormous leg guards, huge gloves, imposing wall-like presence` |

Noms del rival: amb més aura, gens típicament catalans (Zeno, Ragnar, Dante, Orion, Lucian).

> Si més endavant vols més varietat, el primer pas és afegir una segona cara base per equip, no una per jugador.

### Narrador i àrbitre (retrats que surten en un quadre, mai a la pista)

L'àrbitre **no es veu mai a la pista**: quan xiula (inici de la sacada, faltes) surt en un quadre, igual que el narrador. Dos retrats cadascun:

```
Narrador — Anime sports announcer, bust shot behind a desk microphone, short dark hair, round glasses, red blazer, white shirt, wide excited eyes with star highlights, mouth open as if shouting a play-by-play, exaggerated manga expression, thick dark outline, flat cel shading, transparent background, no text.
Àrbitre — Anime rink hockey referee, bust shot, black jersey with two thin horizontal yellow stripes, black cap, serious thick eyebrows, silver whistle in the mouth, cheeks puffed, small yellow sound-lines coming out of the whistle, exaggerated manga expression, thick dark outline, flat cel shading, transparent background, no text.
```
Dues versions de cada un: **boca tancada** i **boca oberta/xiulant** (2 frames per fer-los «parlar»). Fitxers: `narrador_1.png`, `narrador_2.png`, `arbitre_1.png`, `arbitre_2.png`.
En aquests retrats el color de la roba **no** és un color clau (no es recolora).

## 4. Poses i animacions (2 a 4 fotogrames, sense *spritesheets*)

No cal generar fulls d'animació. Per simular moviment n'hi ha prou amb **2 o 4 imatges soltes** per acció, que el joc
alterna a 6–10 fotogrames per segon. Cada fotograma es genera amb el **mateix personatge de referència** i el **mateix
quadre** (peus a la mateixa altura) perquè no «salti» en alternar-los.

Format de fitxer: `jugador_pose_N.png` (p. ex. `marc_corre_1.png`, `marc_corre_2.png`).

### 4.1 Poses del jugador de pista (vista lateral: les de base)

Cada una porta una **càmera** pensada per ser espectacular (l'últim paràgraf del prompt).

| Pose (codi) | Fotogrames | Què es veu | Frase del prompt (afegir al jugador) |
|---|---|---|---|
| `idle` | 2 | Esperant, balanceig suau | `standing ready on quad skates, knees deeply bent, stick low in front, one shoulder dropped, confident stare. Frame 2: same pose with the body 1px higher and the stick tip slightly moved. Slight low-angle camera` |
| `corre` (patina) | **4** | Patinant amb la bola | `skating at full speed with the ball on the stick, body leaning forward at an extreme angle, one gigantic leg pushing back, the other gliding, hair and ponytail streaming back, speed lines. Frame 1: right leg pushing back. Frame 2: legs together gliding. Frame 3: left leg pushing back. Frame 4: legs together gliding. Chase camera slightly below, front skate enlarged by perspective` |
| `carrega` | 2 | Prepara el xut | `winding up for a monstrous shot, stick pulled far back behind the body, torso twisted like a spring, eyes locked on the target, veins on the forearm, sweat flying. Dutch angle camera` |
| `copeja` | 2 | Cop de xut | `follow-through of a powerful shot, stick swung forward and down so fast it blurs, white impact flash at the ball, speed lines, body stretched like a bow. Extreme foreshortening on the stick` |
| `driblat` | 2 | Fa un regat | `dribbling pose, ball glued to the stick, hips twisted impossibly to one side, a quick feint with an after-image trail of two ghost copies, sly smile` |
| `defensa` | 2 | Defensa/aguanta | `defensive stance, low crouch, stick flat on the floor blocking the lane, arms wide like a wall, focused scowl, looming and huge. Low-angle camera` |
| `cau` | 2 | Cau o perd la bola | `falling backwards after losing the ball, skates flying high in the air, surprised wide-eyed face, stick spinning away, dust-cloud shapes` |
| `celebra` | 2 | Celebra un gol | `celebrating a goal, one fist raised high, mouth wide open shouting, other arm with the stick pointing up, huge smile, glittering sparkle shapes. Strong low-angle camera` |

### 4.2 Poses del porter (vista lateral)

| Pose (codi) | Fotogrames | Què es veu | Prompt |
|---|---|---|---|
| `k_idle` | 2 | Posició base | `goalkeeper in ready crouch, enormous leg guards together, huge gloves open, stick on the floor in front, imposing` |
| `k_guardes` | 2 | Atura amb les guardes | `goalkeeper dropping to one knee and stopping the ball with the leg guards (not with the hands), stick down, concentrated face, impact flash` |
| `k_dive` | 2 | Estirada | `goalkeeper flying sideways in a full horizontal dive, leg guard stretched out, stick extended, speed lines, extreme wide-angle perspective` |
| `k_atrapa` | 2 | Aturada alta (xut de cullera, aixecat) | `goalkeeper stretching one arm and the stick high to knock down a lifted ball, body stretched upward, glove open but NOT holding the ball, tense face` |

> Important: al hoquei patins els porters **no agafen la bola amb la mà** (és falta tècnica); només l'**aturen** amb el
> cos i les guardes o la **desvien**. No generar mai un porter amb la bola agafada a la mà.

### 4.3 Vistes noves que ja fa servir el joc (perspectives)

El joc ja mostra aquestes vistes amb els gràfics vectorials provisionals; l'art final les ha de substituir.

| Pose (codi) | Fotogrames | Vista | Prompt |
|---|---|---|---|
| `esquena` | 2 | Defensa **d'esquena** en primer pla, braços oberts | `viewed from directly behind, defender with arms spread wide to block, huge back filling the frame, plain back of the jersey with NO number, big quad skates seen from behind, low angle` |
| `esq_xut0` | 2 | Xutador **d'esquena**, estic enrere (arma el xut) | `viewed from behind and slightly from the side, shooter with his stick low and pulled back, plain jersey back with NO number, shoulders tense, about to strike, the empty goal direction ahead of him` |
| `esq_xut1` | 2 | Xutador d'esquena, xut fet | `viewed from behind, shooter following through, stick swung forward and up, body twisted, plain jersey back with NO number` |
| `kf0` | 2 | Porter **de cara** (vist des del xutador) | `goalkeeper seen from the front, arms held wide with huge open gloves, enormous leg guards together, mask with visor and eyes glaring at the camera, chest protector in pure green #00FF00, stick across the floor, towering` |
| `kf1` | 2 | Porter de cara, braços amunt | `goalkeeper seen from the front, both arms thrown high to block a high shot, huge gloves, leg guards, glaring through the mask` |
| `idle_34` | 2 | Tres quarts davanters en contrapicat (portada, sacada) | `three-quarter front view from a very low angle, player towering over the camera, one skate enormous in the foreground, stick across the body` |
| `bully` | 2 | Cara a cara | `face-off crouch (rink hockey bully), body bent forward, stick flat on the floor 20 cm from the ball, intense stare at the opponent, feet planted wide, dramatic low angle` |

### 4.4 Poses noves recomanades (faltes)

| Pose | Fotogrames | Prompt |
|---|---|---|
| `falta_rep` | 2 | `player knocked off balance after a foul, one hand on the floor, annoyed face, stick sliding away, dust shapes` |
| `falta_fa` | 2 | `defender hooking the opponent's stick, slightly late, guilty wide-eyed look, sweat drop` |
| `rebot` | 2 | `defender clearing a loose ball with a quick short swing, scrambling pose` |

> Les targetes (blava/vermella) les ensenya l'àrbitre al **quadre-retrat** (§3), no a la pista.

## 5. Jugades: perspectiva de cada escena

El joc mostra cada jugada amb **càmeres diferents** (gir, ampliació i primers plans). L'art ha de permetre aquestes composicions: el sprite
es retalla, gira i escala per codi, així que **cal generar la pose neta i completa**, i el joc fa el primer pla.

| Jugada | Perspectiva a la pantalla | Poses utilitzades |
|---|---|---|
| **Sacada** | Cercle central amb **només sacador i company** (sense rival, sense àrbitre); passada enrere cap a la càmera | `idle`, `copeja`, `corre` |
| **Regat** | Persecució en contrapicat → el defensa creix des del fons → **primer pla extrem dels peus i la bola** → sortida o robada | `corre`, `defensa`, `driblat`, `cau` |
| **Protegir** | Avança → protegeix d'esquena | `corre`, `defensa` |
| **Passada** | Perspectiva forçada en diagonal: qui passa **enorme** a prop de la càmera, el receptor **petit** al fons; el defensa només surt si talla | `idle`, `carrega`, `copeja`, `corre`, `defensa`, `cau` |
| **Xut ràpid / forçat / amb el patí** | **Des de darrere del xutador**: ell d'esquena en primer pla, la porteria al fons que s'apropa i el porter **de cara**; una sola escena | `esq_xut0`, `esq_xut1`, `kf0`, `kf1` |
| **Xut de pala / cullera / especials** | **De costat en contrapicat**: primer pla del xutador, la pilota **surt de l'escena** i un tall diagonal porta a la **porteria en tres quarts** amb el porter | `carrega`, `copeja`, `k_idle`, `k_dive`, `k_guardes`, `celebra` |
| **Bully** | Cara a cara | `bully`, `idle`, `cau` |

### 5.1 Tècniques especials (un fotograma clau a pantalla gran, estil Tsubasa)

Cada tècnica té un fotograma clau dramàtic (vista **més propera**, línies de velocitat, fons d'impacte). Generar la imatge
amb el jugador corresponent de referència. Aquí **sí** que es pot afegir energia i efectes en un sol color pla, però l'equipació
continua en colors clau.

| Tècnica | Jugador | Prompt (després del bloc base i del jugador) |
|---|---|---|
| **Aixecada Fantasma** | Kenneth | `dramatic extreme close-up key frame from below, Kenneth lifting the ball with a ghostly after-image trail of three blurred copies of himself, blue-white energy trail along the stick, radial manga speed lines, intense determined smile, the lifted ball huge in the foreground` |
| **Fuetada de Mitja Pista** | Teo | `dramatic key frame, Teo unleashing a full-swing slap shot from midcourt, stick bending like a bow, shockwave ring around the ball, orange impact flash, speed lines toward the goal, gritted teeth, wide-angle foreshortening on the stick` |
| **Rebot de Tanca** | Arnau | `dramatic key frame, Arnau passing the ball against the wooden board, the black ball rebounding off the board with a bright flash and a curved trajectory line to a teammate, cold calculating look, dutch angle` |
| **Estirada Fulminant** | Adam | `dramatic key frame, Adam in a full horizontal dive, glove and leg guard stretched to the limit, golden energy aura, speed lines, intense focused eyes, extreme perspective with the glove huge in the foreground` |
| **Ganxo Olímpic** | Ragnar | `dramatic key frame, Ragnar in a deep hooking turn with the stick wrapped around the ball, blue-white sweep arc, sparks at the stick tip, hard tough face, camera spiraling around him` |
| **Canonada** | Dante | `dramatic key frame, Dante firing a cannon shot from far away, explosion of speed lines and a yellow-white trail behind the black ball, wind blowing his ponytail, low-angle` |

## 6. Elements i fons

| Element | Fotogrames | Prompt |
|---|---|---|
| **Bola** | 1 | `a small solid black rink hockey ball, glossy highlight, thick dark outline, transparent background` |
| **Estic** | 1 | `short curved wooden rink hockey stick, light wood, tape at the grip, side view, transparent background` |
| **Porteria de cara** | 1 | `rink hockey goal seen from the front, orange frame, white net, low and wide (1.70 m x 1.05 m), transparent background` |
| **Porteria en tres quarts** | 1 | `rink hockey goal in three-quarter oblique view, orange frame, white net with depth, transparent background` |
| **Pista (fons lateral)** | 1 | `side view of a rink hockey court, light parquet floor, wooden board with rounded corners, simple dark arena background, soft blur, very little crowd, no text` |
| **Pista des de darrere** | 1 | `rink hockey court viewed from behind the shooter, parquet lines converging toward a far goal, wooden board, dark arena wall, no text` |
| **Bàner de gol** | 1 | `bold comic-style GOL banner shape, yellow and red, manga burst, no letters (text added by the game)` |

## 7. Com treballar (ordre recomanat)

1. Generar **cada jugador en `idle`** fins que la cara, el cabell i les proporcions de manga siguin els bons, **amb l'equipació en colors clau**.
2. Fixar-lo com a **referència** i generar les altres poses amb la mateixa referència i la mateixa llavor (*seed*).
3. Per a cada acció, generar els **2 o 4 fotogrames** seguits i comprovar que els peus no «salten».
4. Treure el fons i exportar PNG transparents a `assets/art/<equip>/<jugador>/`.
5. **Provar el recolorat** (`recolorEquip`, `src/ui/Recolor.ts`) amb la paleta sencera (§2): si una peça no canvia, o canvia la pell o la fusta, el sprite no és vàlid.
6. Provar cada animació al joc alternant els fotogrames a 6–10 per segon i cada vista de la taula 5 en el seu context.
7. Registrar l'origen i la llicència de cada fitxer a `assets/provenance.yaml`.

## 8. Llista de comprovació (abans d'acceptar un sprite)

- [ ] Patins de **4 rodes** (no línia, no gel); **rodes blanques o negres** i botes fosques (mai groc, magenta, cian ni verd).
- [ ] Genolleres i guants visibles.
- [ ] Estic de **fusta corbat i curt** (marró, no groc ni taronja).
- [ ] **Bola negra.**
- [ ] **Estil manga exagerat:** cames molt llargues, mans i patins grossos, ulls enormes amb brillantor, perspectiva forta; no un dibuix «correcte» de perfil.
- [ ] **Colors clau purs i plans:** samarreta magenta, pantalons cian, mitgetes grogues (porter: samarreta verda), només base i ombra.
- [ ] **Cap altre element** magenta, cian, groc o verd.
- [ ] **Sense números, logotips ni franges** a la roba.
- [ ] Recolorat provat amb tota la paleta: només canvien la samarreta, els pantalons i les mitgetes.
- [ ] Porter **sense la bola a la mà**.
- [ ] Mateixa alçada i mateix quadre en totes les poses.
- [ ] Fons transparent, sense text ni ombra al terra.
- [ ] Estil de línia gruixuda i ombres planes, **no** pixel art ni 3D.

## 9. Estat dels assets i com es generen (AutoSprite)

Art a `assets/art/manga/`, **ja integrat al joc** (2026-12-01): `src/ui/Sprites.ts` carrega els PNG, `src/ui/Recolor.ts` els recolora amb l'equipació triada i `src/ui/VectorArt.ts` només es fa servir de reserva quan una pose no té PNG (retrats del narrador i de l'àrbitre, i la pilota). Els fons (`Fons.ts`) i les porteries (`TopCinematicView.ts`) també fan servir els PNG.

| Carpeta | Contingut |
|---|---|
| `jugador/` | 21 poses: `idle`, `patina_1/2/3`, `driblat`, `defensa`, `cau`, `celebra`, **5 variants de xut** (`pala`, `ras`, `reves`, `giro`, `lliscant`) amb `_carrega` i `_copeja`, i les vistes d'esquena `esquena`, `esq_xut0`, `esq_xut1` (el número el posa el joc per codi) |
| `porter/` | `porter_idle`, `guardes`, `dive`, `atrapa` (de perfil) i `porter_cara`, `porter_cara_amunt` (de cara), més `porter_base` |
| `porteria/` | porteria de front i en tres quarts, amb xarxa translúcida |
| `fons/` | paret del pavelló, tanca de fusta i parquet |

Cada carpeta té un `manifest.json` amb el quadre i l'àncora de cada sprite. Tots els sprites són de 512 x 512, amb fons transparent i els peus a la línia base.

**Flux de treball.** 1) `create_character` (prompt de com a màxim **600 caràcters**, `usePromptTemplate: true` per a fons blanc). 2) `generate_pose` amb el personatge base com a
referència (3 crèdits). 3) Descarregar els PNG i passar-los per `python3 tools/sprites/prepare_sprites.py <entrada> <sortida>`: treu el fons blanc (també els forats
entre braç i tors), neteja el halo, iguala l'escala i alinea els peus. Per a les porteries, `--xarxa porteria`. 4) Provar el recolorat amb `src/ui/Recolor.ts`.

**Els sprites van SENSE pilota i sense línies d'efecte.** La pilota i els efectes (línies de velocitat, flaix d'impacte, estrelles) es dibuixen per codi: així la pilota es pot moure, estirar i aixafar com a l'anime sense dependre de cap pose. Cada prompt de pose ha de dir `NO ball anywhere in the image, no speed lines, no motion blur, no impact flash, no sparkles`.

**Bones pràctiques que han funcionat.** Repetir a cada pose «same character, same outfit and colors (pure magenta jersey, pure cyan shorts, pure yellow socks, navy gloves, gray knee pads, black skate boots with 4 white wheels)».
Per a les poses de cara o d'esquena, dir-ho explícitament. El cabell ros del porter ha de ser **platí clar** (saturació baixa), si no el recolorat de mitgetes el pot confondre.

**Punta de l'estic.** Com que les poses no porten pilota, el joc la col·loca a la punta de la pala de cada pose (`PUNTA` a `src/ui/Sprites.ts`, mesurada sobre cada PNG de 512). Si es regenera una pose, cal repassar-ne la punta. La variant de xut es tria per acció (`varXut` a `TopCinematicView.ts`).

## 3 bis. Variants de cara i pentinat (desembre 2026)

La decisió de dalt (una sola cara) queda substituïda: els jugadors de pista tenen **4 aspectes** i **cap porta cabell llarg ni cua de cavall** (no és habitual a l'hoquei patins).
Cada aspecte té les 13 poses (`assets/art/manga/jugador/` = aspecte 0; `assets/art/manga/jugador_v/<pose>_v2|v3|v4.png`):

| `cara` | Aspecte | Prompt de canvi (AutoSprite `generate_pose`, sobre la pose original) |
|---|---|---|
| 0 | Base: cabell fosc, curt i punxegut | — |
| 2 | Cabell rapat, cara rodona | `ONLY change the head: very short buzz-cut dark brown hair, round friendly face, thick eyebrows` |
| 3 | Barba curta i cabell mig | `ONLY change the head: medium-length messy dark brown hair, a full short dark beard and moustache` |
| 4 | Cabell curt pentinat de costat, cara fina | `ONLY change the head: short neatly combed side-parted dark brown hair, narrow serious eyes, thin clean-shaven face` |

Procés: pujar cada pose actual (`request_upload_url` + `curl -X PUT` + `upload_character`), `generate_pose` amb «Exactly the same pose ... ONLY change the head», baixar,
**normalitzar el fons** (els resultats arriben amb fons blanc, negre o escacat; només s'elimina el negre pur `<= 10` perquè el contorn fosc no es perdi) i passar
`tools/sprites/prepare_sprites.py --size 512 --centre cau,celebra`; finalment s'alinea amb la pose original pels peus.
Cada jugador té el camp `cara` a `src/data/equips.ts` (Arnau i Dante, 0); `nomPng(pose, cara)` tria `<pose>_v<cara>` i cau al PNG base si no hi és.
El porter i el cabell de l'equip (recolorat) no canvien.
