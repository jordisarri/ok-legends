# OK Legends — Prompts per generar els sprites i les animacions

Document de treball per a l'art final del joc (substitueix els gràfics vectorials provisionals de `src/ui/VectorArt.ts`).
Tot en català, igual que el joc. Els prompts van en anglès perquè els generadors d'imatges l'entenen millor; les notes i les
instruccions, en català.

## 0. Regles que s'han de complir SEMPRE

- **Esport:** hoquei patins (rink hockey), **NO** hoquei gel, **NO** hoquei línia.
  - **Patins de 4 rodes** en dues línies (quad roller skates), botes altes de cuir i rodes ben visibles.
  - **Genolleres** grans i **guants** gruixuts.
  - **Estic de fusta corbat** (curt a la punta, no com el de gel) i **bola SEMPRE NEGRA** (mai blanca, mai taronja).
  - Porter: mascareta, **guardes de les cames** grosses, guants de porter, peto acolchat, estic curt.
- **Estil:** anime esportiu, a la manera de *Captain Tsubasa* (proporcions llargues i estilitzades, ulls grans i expressius,
  línia de contorn fosca i gruixuda, ombres de color planes en 2 tons, cabells punxeguts amb brillantor, moviment exagerat).
  Adaptat a l'hoquei patins i amb un to modern i net (colors saturats, sense soroll de textura).
- **NO** pixel art, **NO** fotorealisme, **NO** 3D, **NO** text ni logotips dins la imatge.
- **Vista:** lateral (perfil) mirant a la **dreta**; càmera quasi a l'alçada del jugador. Els del rival es giren per codi (flip),
  no cal generar-los mirant a l'esquerra.
- **Fons:** transparent (o un sol color pla per treure'l després). Cap pista, cap públic, cap ombra al terra.
- **Llum:** des de dalt a l'esquerra; ombra de color pla per sota.
- **Mida de treball:** 512 × 512 px, cos sencer dins del quadre, peus a 8% del límit de baix i la mateixa escala en totes
  les poses (el jugador ha de fer la mateixa alçada en cada imatge). Exportar també a 256 × 256.

## 1. Bloc base (enganxar al principi de TOTS els prompts)

```
Full-body anime sports character sprite, in the style of Captain Tsubasa (90s anime football manga) adapted to ROLLER HOCKEY (rink hockey): quad roller skates with four wheels in two rows, big knee pads, thick gloves, short curved wooden hockey stick, a BLACK ball. Side view facing right, clean thick dark outline, flat two-tone cel shading, saturated colors, long stylized proportions, large expressive eyes, spiky glossy hair. Plain transparent background, no shadow on the floor, no text, no logo. Not pixel art, not realistic, not 3D, not ice hockey.
```

## 2. Equipacions (colors)

| Equip | Samarreta | Pantaló | Mitjons | Detalls | Porter |
|---|---|---|---|---|---|
| **HC Alpicat** (titular) | vermell `#d7263d` | negre `#15151c` | **negres** `#15151c` | blanc `#ffffff` | groc `#f2c200` |
| **HC Alpicat** (suplent) | blanc `#f4f1ea` | negre `#15151c` | **negres** `#15151c` | negre `#15151c` | groc `#f2c200` |
| **Rival Olímpic** | blau `#2d6cdf` | blanc `#f4f1ea` | blaus `#2d6cdf` | blau fosc `#0d2a66` | verd `#24b070` |

> Els mitjons de l'Alpicat són **sempre negres**. La bola és **sempre negra**.

Notes de color als prompts: «red jersey (#d7263d), black shorts, black socks, white trim» (Alpicat titular), etc.

## 3. Els jugadors (un prompt base per jugador)

Cada jugador es genera **una sola vegada** en pose neutra (`idle`) i després es fa servir com a referència (imatge de
referència / *character reference*) per a la resta de poses. Així es manté la cara i el pentinat.

### HC Alpicat

| Jugador | Rol | Aspecte | Prompt (després del bloc base) |
|---|---|---|---|
| **Oriol** (1) | Porter | Fred i calculador | `goalkeeper, calm and calculating look, white-and-yellow face mask with dark visor pushed up, yellow (#f2c200) padded chest protector, large leg guards, big keeper gloves, short stick, black hair, tanned skin, standing guard stance` |
| **Pau** (4) | Tanca | Contundent | `defender, strong broad build, determined scowl, short black hair with a headband, red jersey number 4, black shorts, black socks, carbon stick, ready stance` |
| **Marc** (7) | Ala esquerra | Elèctric | `left winger, electric energetic look, brown spiky hair tied in a ponytail, big confident grin, red jersey number 7, black shorts, black socks, light ash stick, leaning forward` |
| **Biel** (10) | Ala dreta | Tècnic | `right winger, technical clever look, black hair with a white headband, sharp eyes, red jersey number 10, black shorts, black socks, fiber stick` |
| **Jordi** (9) | Pivot | Fred i calculador | `pivot, cold and calculating look, bald or very short buzzed hair, light stubble, red jersey number 9, black shorts, black socks, carbon stick, wide stance` |
| **Nil** (14) | Ala dreta (suplent) | Incansable | `right winger substitute, tireless cheerful look, black hair with a white headband, red jersey number 14, black shorts, black socks` |

### Rival Olímpic

| Jugador | Rol | Aspecte | Prompt |
|---|---|---|---|
| **Toni** (1) | Porter | Un mur | `goalkeeper, wall-like imposing look, green (#24b070) padded chest protector, mask, large leg guards, big gloves, blue socks` |
| **Ramon** (5) | Tanca | Dur | `defender, hard tough look, scar on the cheek, black hair, blue jersey number 5, white shorts, blue socks, carbon stick` |
| **Xavi** (8) | Ala esquerra | Canonada | `left winger, powerful shooter look, black ponytail, blue jersey number 8, white shorts, blue socks` |
| **Quim** (11) | Ala dreta | Ràpid | `right winger, fast and slim look, black spiky hair with a blue headband, blue jersey number 11, white shorts, blue socks` |
| **Dani** (6) | Pivot | Físic | `pivot, strong physical broad build, short buzzed hair, blue jersey number 6, white shorts, blue socks` |
| **Eloi** (13) | Ala dreta (suplent) | Suplent | `right winger substitute, neutral look, black short hair, blue jersey number 13, white shorts, blue socks` |

### Narrador

```
Anime sports announcer, bust shot behind a desk microphone, short dark hair, round glasses, red blazer, white shirt, wide excited eyes, mouth open as if shouting a play-by-play, thick dark outline, flat cel shading, transparent background, no text.
```
Dues versions: **boca tancada** i **boca oberta** (2 frames per fer-lo «parlar»).

## 4. Poses i animacions (2 a 4 fotogrames, sense *spritesheets*)

No cal generar fulls d'animació. Per simular moviment n'hi ha prou amb **2 o 4 imatges soltes** per acció, que el joc
alterna a 6–10 fotogrames per segon. Cada fotograma es genera amb el **mateix personatge de referència** i el **mateix
quadre** (peus a la mateixa altura) perquè no «salti» en alternar-los.

Format de fitxer: `jugador_pose_N.png` (p. ex. `marc_corre_1.png`, `marc_corre_2.png`).

### 4.1 Poses del jugador de pista (les que fa servir el joc)

| Pose (codi) | Fotogrames | Què es veu | Frase del prompt (afegir al jugador) |
|---|---|---|---|
| `idle` | 2 | Esperant, balanceig suau | `standing ready on quad skates, knees bent, stick low in front. Frame 2: same pose with the body 1px higher and the stick tip slightly moved` |
| `corre` (patina) | **4** | Patinant amb la bola | `skating fast with the ball on the stick, body leaning forward, one leg pushing back, the other gliding. Frame 1: right leg pushing back. Frame 2: legs together gliding. Frame 3: left leg pushing back. Frame 4: legs together gliding` |
| `carrega` | 2 | Prepara el xut | `winding up for a shot, stick pulled back behind the body, torso rotated, eyes locked on the target` |
| `copeja` | 2 | Cop de xut | `follow-through of a powerful shot, stick swung forward and down, speed lines, body stretched` |
| `driblat` | 2 | Fa un regat | `dribbling pose, ball close to the stick, hips twisted to one side, quick feint, sly smile` |
| `defensa` | 2 | Defensa/aguanta | `defensive stance, low crouch, stick flat on the floor blocking the lane, arms wide, focused scowl` |
| `cau` | 2 | Cau o perd la bola | `falling backwards after losing the ball, skates in the air, surprised face, stick flying` |
| `celebra` | 2 | Celebra un gol | `celebrating a goal, one fist raised high, mouth open shouting, other arm with the stick pointing up, huge smile` |

### 4.2 Poses del porter

| Pose (codi) | Fotogrames | Què es veu | Prompt |
|---|---|---|---|
| `k_idle` | 2 | Posició base | `goalkeeper in ready crouch, leg guards together, big gloves open, stick on the floor in front` |
| `k_guardes` | 2 | Atura amb les guardes | `goalkeeper dropping to one knee and stopping the ball with the leg guards (not with the hands), stick down, concentrated face` |
| `k_dive` | 2 | Estirada | `goalkeeper flying sideways in a full dive, leg guard stretched out, stick extended, speed lines` |
| `k_atrapa` | 2 | Aturada alta (xut de cullera, aixecat) | `goalkeeper stretching one arm and the stick high to knock down a lifted ball, body stretched upward, glove open but NOT holding the ball, tense face` |

> Important: al hoquei patins els porters **no agafen la bola amb la mà** (és falta tècnica); només l'**aturen** amb el
> cos i les guardes o la **desvien**. No generar mai un porter amb la bola agafada a la mà.

### 4.3 Poses noves recomanades (per al bully i les faltes)

| Pose | Fotogrames | Prompt |
|---|---|---|
| `bully` | 2 | `face-off crouch (rink hockey bully), body bent forward, stick flat on the floor 20 cm from the ball, intense stare at the opponent, feet planted wide` |
| `falta_rep` | 2 | `player knocked off balance after a foul, one hand on the floor, annoyed face, stick sliding away` |
| `falta_fa` | 2 | `defender hooking the opponent's stick, slightly late, guilty wide-eyed look` |
| `targeta` | 1 | `referee raising a blue card, whistle in mouth, black-and-white striped outfit, anime style` (vermella en una altra versió) |
| `rebot` | 2 | `defender clearing a loose ball with a quick short swing, scrambling pose` |

## 5. Jugades (una escena per jugada — les que veu el jugador)

Cada jugada té de 4 a 5 beats (un per frase del narrador). Per a cada beat, composar **dues poses** del catàleg anterior
al motor; només cal generar **un fotograma clau extra** per a les tècniques especials, que es mostren a pantalla gran.

### 5.1 Jugades normals (se serveixen amb les poses de la taula 4)

| Jugada | Beats | Poses utilitzades |
|---|---|---|
| **Regat** | avança → el defensa surt → regat → el deixa enrere / li roba | `corre`, `defensa`, `driblat`, `cau` |
| **Protegir** | avança → protegeix d'esquena | `corre`, `defensa` |
| **Passada** | busca el company → passa → la bola viatja → la recull o la tallen | `idle`, `copeja`, `corre`, `defensa`, `cau` |
| **Xut** | enfila → xut → la bola va → porter respon → resultat | `carrega`, `copeja`, `k_idle`, `k_dive`, `k_guardes`, `celebra` |
| **Bully** | bàner → cara a cara → qui guanya | `bully`, `idle`, `cau` |

### 5.2 Tècniques especials (un fotograma clau a pantalla gran, estil Tsubasa)

Cada tècnica té un fotograma clau dramàtic (vista **més propera**, línies de velocitat, fons d'impacte). Generar la imatge
amb el jugador corresponent de referència.

| Tècnica | Jugador | Prompt (després del bloc base i del jugador) |
|---|---|---|
| **Aixecada Fantasma** | Marc | `dramatic close-up key frame, Marc lifting the ball with a ghostly after-image trail of three blurred copies of himself, blue-white energy trail along the stick, manga speed lines, intense determined smile` |
| **Fuetada de Mitja Pista** | Pau | `dramatic key frame, Pau unleashing a full-swing slap shot from midcourt, stick bending, shockwave ring around the ball, orange impact flash, speed lines toward the goal, gritted teeth` |
| **Rebot de Tanca** | Jordi | `dramatic key frame, Jordi passing the ball against the wooden board, the black ball rebounding off the board with a bright flash and a curved trajectory line to a teammate, cold calculating look` |
| **Estirada Fulminant** | Oriol | `dramatic key frame, Oriol in a full horizontal dive, glove and leg guard stretched to the limit, golden energy aura, speed lines, intense focused eyes` |
| **Ganxo Olímpic** | Ramon | `dramatic key frame, Ramon in a deep hooking turn with the stick wrapped around the ball, blue-white sweep arc, sparks at the stick tip, hard tough face` |
| **Canonada** | Xavi | `dramatic key frame, Xavi firing a cannon shot from far away, explosion of speed lines and a yellow-white trail behind the black ball, wind blowing his ponytail` |

## 6. Elements i fons

| Element | Fotogrames | Prompt |
|---|---|---|
| **Bola** | 1 | `a small solid black rink hockey ball, glossy highlight, thick dark outline, transparent background` |
| **Estic** | 1 | `short curved wooden rink hockey stick, light wood, tape at the grip, side view, transparent background` |
| **Porteria** | 1 | `rink hockey goal, red frame, white net, low and wide (1.70 m x 1.05 m), front three-quarter view, transparent background` |
| **Pista (fons lateral)** | 1 | `side view of a rink hockey court, light parquet floor, wooden board with rounded corners, simple dark arena background, soft blur, very little crowd, no text` |
| **Bàner de gol** | 1 | `bold comic-style GOL banner shape, yellow and red, manga burst, no letters (text added by the game)` |

## 7. Com treballar (ordre recomanat)

1. Generar **cada jugador en `idle`** fins que la cara, el cabell i l'equipament siguin els bons.
2. Fixar-lo com a **referència** i generar les altres poses amb la mateixa referència i la mateixa llavor (*seed*).
3. Per a cada acció, generar els **2 o 4 fotogrames** seguits i comprovar que els peus no «salten».
4. Treure el fons i exportar PNG transparents a `assets/art/<equip>/<jugador>/`.
5. Provar cada animació al joc alternant els fotogrames a 6–10 per segon.
6. Registrar l'origen i la llicència de cada fitxer a `assets/provenance.yaml`.

## 8. Llista de comprovació (abans d'acceptar un sprite)

- [ ] Patins de **4 rodes** (no línia, no gel).
- [ ] Genolleres i guants visibles.
- [ ] Estic de **fusta corbat i curt**.
- [ ] **Bola negra.**
- [ ] Mitjons de l'Alpicat **negres**.
- [ ] Porter **sense la bola a la mà**.
- [ ] Mateixa alçada i mateix quadre en totes les poses.
- [ ] Fons transparent, sense text ni ombra al terra.
- [ ] Estil anime (contorn gruixut, ombres planes), **no** pixel art.
