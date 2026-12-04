# OK Legends — Prompts per refer tots els jugadors CALBS (Nano Banana + AutoSprite)

> **Objectiu.** Refer tots els gràfics i animacions dels jugadors de pista amb el **cap calb** (cabells i barba s'enganxaran després per codi) i amb **peces personalitzables**: samarreta, pantalons, mitgetes, **genolleres, patins i guants**.
> **Qui ho fa.** L'usuari, amb **Nano Banana** (poses fixes) i **AutoSprite** (animacions/spritesheets), per no gastar quota. Quan hi hagi els PNG, jo els passo pel pipeline (`prepare_sprites.py`) i els integro.
> **Fitxa mestra.** La imatge verda (frontal, perfil, esquena, cara i pose d'acció) és la **referència de personatge** que s'ha d'adjuntar a TOTS els prompts.

---

## 0. Regles d'or (llegeix-ho abans de generar)

1. **Sempre adjunta la fitxa mestra** com a imatge de referència i escriu «same character as the reference sheet».
2. **Una pose = una imatge** (un sol personatge, cos sencer, de peus a cap, res tallat, amb marge).
3. **Fons blanc pla** (`pure white #FFFFFF background`). Si Nano Banana et torna el fons verd de la fitxa, demana: «replace the background with pure white». *(El pipeline treu el blanc; el verd xoca amb el porter verd.)*
4. **Sense pilota, sense línies de velocitat, sense desenfocat, sense ombra al terra, sense text, sense números, sense suor/estrelles/efectes.** La pilota i els efectes es posen per codi.
5. **Cap calb net:** crani llis color pell, **sense cabell, sense celles de cabell llarg, sense barba, sense patilles, sense cinta, sense casc, sense gorra.** Orelles visibles. La **mateixa cara** a totes les poses (celles gruixudes baixes, ulls marrons grans, expressió seriosa). Cap cosa tapant el cap (mans, estic, braços): el cap ha de quedar **net i ben visible** perquè després s'hi enganxen cabells.
6. **Exactament 2 mans, 2 braços, 2 cames, 1 estic sencer** (un sol tros de fusta amb la pala corbada al final, sempre agafat amb les DUES mans enguantades, excepte indicació). Revisa mans i estic a cada imatge: és l'error més freqüent.
7. **Mateixa escala i mateixa alçada de personatge a totes les poses** (el cos sencer ocupa ~80 % de l'alçada de la imatge). Els patins toquen la línia base (excepte a `cau`/`celebra` en l'aire).
8. **Mira cap a la DRETA** de la imatge (l'atac de l'usuari va cap a la dreta), tret de les poses de front i d'esquena.
9. **Quadrat 1:1** (1024×1024 o 2048×2048) per a poses fixes.
10. **Guarda cada fitxer amb el nom exacte de la taula** (secció 3). Això evita errors al pipeline.

---

## 1. Colors clau (per poder recolorar per codi)

La fitxa actual ja porta colors plans. Per recolorar sense màscares, **cada peça personalitzable ha de ser UN SOL color pla (amb ombres del mateix to, més fosc)** i **no es pot repetir aquell color en cap altra part del cos**:

| Peça | Color clau | Notes |
|---|---|---|
| Samarreta | **magenta pur `#FF00FF`** | ombres magenta fosc |
| Pantalons | **cian pur `#00FFFF`** | ombres cian fosc |
| Mitgetes | **groc pur `#FFFF00`** | ombres groc fosc |
| **Genolleres** | **vermell pur `#FF0000`** | ombres vermell fosc; plaques sense dibuixos ni logos |
| **Botes dels patins** | **taronja pur `#FF8000`** | només la bota (cordons beix clar) |
| **Guants** | **blau pur `#0000FF`** *(decidit)* | plaques i puny del guant; ombres blau fosc; **cap altre blau al cos** |
| Rodes dels patins | **beix/crema** (no blanc pur) i eixos grisos | **No** s'han de recolorar |
| Pell | to taronja-pell mitjà (`≈#F8B068`) | és el to base; es pot tintar per màscara |
| Estic | fusta clara (`≈#E8B070`) | no es recolora |
| Contorns | negre-marró fosc | |

> **Guants: decisió presa = BLAU PUR `#0000FF`.** El recolor funciona igual que la resta de peces, i serveixen també de base per als guants llampants dels porters. La fitxa mestra actual té guants blancs: **en cada prompt cal dir que són blau pur** (el bloc base ja ho porta); si Nano Banana els torna blancs, afegeix «fix: gloves must be pure blue #0000FF».

**Afegit al prompt base (secció 2):** els colors clau ja hi són.

---

## 2. Bloc de prompt base (copia'l a l'inici de cada prompt)

```
Use the attached character reference sheet. Same character, same face, same
proportions, same kit. Full-body anime sports character in the style of 90s
manga (Captain Tsubasa / Slam Dunk), adapted to ROLLER HOCKEY (rink hockey).
Exaggerated manga proportions (about 8.5 heads tall, very long legs, big
gloves, big quad roller skates). Thick dark outline with varying line weight,
flat two-tone cel shading plus a light rim light, saturated flat colors.

CHARACTER: completely BALD smooth skin-colored scalp (NO hair, NO beard, NO
stubble, NO sideburns, NO headband, NO helmet), ears visible, thick low
eyebrows, big brown eyes, serious face. Head always clean and fully visible.

KIT IN FLAT KEY COLORS (each color used only for its part): jersey pure
magenta #FF00FF, shorts pure cyan #00FFFF, socks pure yellow #FFFF00, knee
pads pure red #FF0000, skate boots pure orange #FF8000 with beige laces and
cream wheels, gloves PURE BLUE #0000FF (flat blue with darker blue shading, not white), wooden hockey stick (one
single piece with a curved blade) held with BOTH hands. Flat darker shades of
the same hue for shading, no stripes, no logos, no numbers, no text.

STRICT: exactly 2 arms, 2 hands, 2 legs, 2 skates, ONE stick. NO ball, NO speed
lines, NO motion blur, NO sparkles, NO sweat drops, NO floor shadow.
Plain pure white #FFFFFF background, nothing else in the image. Single
character, entire body visible with margin on all sides, square 1:1 image.

POSE: <aquí la pose de la taula>
```

---

## 3. Poses fixes (Nano Banana) — nom del fitxer + línia de POSE

> La línia `POSE:` va al final del bloc base. Escriu-la en anglès tal qual. Posa el nom exacte al fitxer.

### 3.1 Poses de joc (de costat / tres quarts)

| Fitxer | POSE |
|---|---|
| `idle.png` | Neutral ready stance in three-quarter view facing right: knees bent, torso leaning slightly forward, both hands holding the stick low in front, stick blade near the floor on the right, face turned toward the viewer, serious expression. |
| `patina_1.png` | Skating stride in three-quarter view facing right, **left leg pushing back, right leg gliding forward**, torso leaning forward, both hands on the stick held low and to the right side. |
| `patina_2.png` | Skating glide in three-quarter view facing right, **both skates on the floor, legs wide apart**, knees bent, torso leaning forward, both hands on the stick low in front. |
| `patina_3.png` | Skating stride in three-quarter view facing right, **right leg pushing back, left leg gliding forward** (mirror phase of patina_1), both hands on the stick. |
| `driblat.png` | Dribbling pose facing right: low crouch, wide stance, stick held out to the right side with the blade near the floor (as if guiding a ball that is NOT drawn), head turned toward the viewer. |
| `defensa.png` | Defensive pose facing the viewer's left: low wide stance, knees bent, stick held across the body horizontally to block, eyes on the opponent. |
| `entrada.png` | Sliding tackle: body low and stretched forward to the right, one leg extended with the skate forward, the other knee bent, stick extended forward along the floor, torso leaning forward. |
| `intercepta.png` | Intercepting a pass facing right: one leg lunging to the right, body low, stick extended to the right with the blade near the floor, free glove reaching forward. |
| `passada.png` | Passing pose facing right: weight on the front leg, torso rotated, stick swept to the right with the blade low and forward as if pushing a ball (ball NOT drawn). |
| `regat.png` | Dribbling spin: body turning, stick close to the body, legs crossed in a skating stride, shoulders rotated toward the viewer. |
| `cau.png` | Falling down: body thrown backwards in mid-air, arms flailing, one leg up, stick flying out of one hand (still one piece), shocked expression. |
| `celebra.png` | Goal celebration: jumping in the air, both fists raised high (one hand holding the stick up), mouth wide open shouting with joy, legs bent in the air with skates off the floor. |

### 3.2 Xuts (cada xut són DUES imatges: càrrega i copeja; mateix personatge, mateix angle)

| Fitxer | POSE |
|---|---|
| `xut_pala_carrega.png` | Side view facing right. **Wind-up for a powerful slap shot:** stick raised back and high behind the shoulder with both hands, torso twisted, weight on the back leg, head turned toward the target on the right. |
| `xut_pala_copeja.png` | Same view. **Moment of impact:** stick swung down and forward, the blade near the floor at the right, torso rotated forward, front leg braced, head up looking right. |
| `xut_ras_carrega.png` | Side view facing right. Low shot wind-up: stick pulled back low behind the back skate, body crouched, eyes on the target. |
| `xut_ras_copeja.png` | Side view facing right. Low shot impact: stick sweeping forward along the floor, body low, front arm extended. |
| `xut_giro_carrega.png` | Three-quarter view. Spinning shot wind-up: body half turned away from the target, stick behind the hip, shoulders rotated, head looking back over the shoulder. |
| `xut_giro_copeja.png` | Three-quarter view. Spinning shot impact: full body rotation, stick sweeping forward at hip height, one leg lifted. |
| `xut_reves_carrega.png` | Side view. Backhand wind-up: stick behind on the opposite side, shoulders turned, low crouch. |
| `xut_reves_copeja.png` | Side view. Backhand impact: stick swinging across the body from the opposite side, blade low. |
| `xut_lliscant_carrega.png` | Side view. Sliding shot wind-up: sliding on one skate with the other leg extended, stick pulled back. |
| `xut_lliscant_copeja.png` | Side view. Sliding shot impact: low slide, stick sweeping forward at ground level. |
| `xut_front_carrega.png` | **Front view (facing the viewer), close, aggressive** shooter: stick raised high behind the head with both hands, torso twisted, face looking at the viewer with a fierce expression. Both hands on the stick, exactly two hands. |
| `xut_front_copeja.png` | Front view: stick swung down toward the viewer's left, body leaning, fierce expression. |

### 3.3 Vistes d'esquena (el número de la samarreta es posa per codi: **sense número**)

| Fitxer | POSE |
|---|---|
| `esquena.png` | Back view (we see the player from behind), skating forward in a stride, both hands on the stick, stick extended to the right side, head turned slightly to the right showing the back of the bald head. |
| `def_esquena.png` | Back view, wide defensive crouch, knees bent, stick held low at the left side, head looking forward at the opponent (back of the bald head visible). |
| `esq_xut0.png` | Back view, shooter ready: stick raised back at the left of the body, shoulders rotated, back of the bald head visible. |
| `esq_xut1.png` | Back view, shooter at impact: stick swung forward low to the right, back leg lifted, back of the bald head visible. |

### 3.4 Poses de front per al radar i primers plans

| Fitxer | POSE |
|---|---|
| `patina_cam_00.png` | Front view (facing the viewer), skating toward the camera in a low stance, knees bent, both hands on the stick held low in front, looking at the viewer. |
| `front_alt.png` | Front view, upright ready stance, both hands on the stick held in front, calm serious expression. |

---

## 4. Animacions (AutoSprite) — cicles de moviment

**Com fer-ho amb AutoSprite:** puja la **pose base** corresponent (la millor imatge de la secció 3) com a personatge i genera l'spritesheet amb el prompt de la taula. 8 quadres (cicles curts) o 12 (patinar). Descarrega'l i digue'm el nom.

> **Prompt d'animació (afegir sempre al final):** `Keep the character exactly identical in every frame: same bald head, same face, same kit key colors (magenta jersey, cyan shorts, yellow socks, red knee pads, orange skate boots, pure blue #0000FF gloves), same scale. NO ball, NO speed lines, NO motion blur, white background.`

| Spritesheet | Pose base | Prompt d'animació | Quadres |
|---|---|---|---|
| `anim_patinac` | `patina_2.png` | Smooth roller-hockey skating cycle in three-quarter view facing right: alternating push strides with arms and stick swinging naturally, torso leaning forward, loops seamlessly. | 12 |
| `anim_patina_cam` | `patina_cam_00.png` | Skating cycle seen from the FRONT, skating toward the camera: alternating pushes, stick held low in front, loops seamlessly. | 12 |
| `anim_corre_cam` | `patina_cam_00.png` | Fast sprint toward the camera on roller skates, aggressive strides, body leaning forward, loops seamlessly. | 8 |
| `anim_passa` | `passada.png` | Pass: stands ready, steps forward, sweeps the stick to the right to push the ball (ball not drawn), follow-through, back to ready. | 8 |
| `anim_xut_lat` | `xut_pala_carrega.png` | Slap shot in side view facing right: wind-up, swing, impact, follow-through (ball not drawn). | 8 |
| `anim_xut_front` | `xut_front_carrega.png` | Slap shot seen from the front: raises the stick behind the head, swings down toward the viewer, follow-through (ball not drawn). | 8 |
| `anim_intercepta` | `intercepta.png` | Interception: quick lunge to the right with the stick extended, recovers (ball not drawn). | 8 |
| `anim_driblat` *(opcional)* | `driblat.png` | Dribble: body weaves left-right while the stick guides an unseen ball, rhythmic. | 8 |
| `anim_celebra` *(opcional)* | `celebra.png` | Goal celebration: jumps with both fists up, lands, jumps again, shouting. | 8 |

---

## 5. Portes i checklist de qualitat (per a cada imatge)

Revisa cada resultat abans de seguir:

- [ ] El cap és **calb net** (sense cabell, barba, patilles, cinta); orelles visibles.
- [ ] **2 mans i 2 braços**, **1 estic sencer** (no partit ni doble).
- [ ] Colors clau **purs i plans**: samarreta magenta, pantalons cian, mitgetes grogues, genolleres vermelles, botes taronja, guants blau pur. **Cap altre color repeteix aquests.**
- [ ] **Sense pilota**, línies de velocitat, ombra ni text.
- [ ] Personatge **sencer dins la imatge** amb marge; fons **blanc pla**.
- [ ] La **cara és la mateixa** que a la fitxa (celles, ulls, expressió).
- [ ] Mateixa **escala** que `idle.png` (compara-les una al costat de l'altra).
- [ ] Sense forats entre el braç i el tors ni taques a la samarreta.

> Si una imatge falla, **torna a generar-la amb el mateix prompt** afegint «fix: <el problema>, keep everything else identical» abans de canviar de prompt.

---

## 6. Ordre de feina recomanat

1. **Kit bloquejat** (secció 1): samarreta magenta, pantalons cian, mitgetes grogues, genolleres vermelles, botes taronja, **guants blau pur**.
2. Genera `idle`, `patina_1..3`, `driblat`, `defensa`, `cau`, `celebra` (**prova de consistència**: poseu-les en fila i revisa-les amb mi).
3. Genera xuts (24) i esquenes (4).
4. Genera les animacions (secció 4).
5. M'envies els PNG i jo faig: treure fons, igualar escala/peus, màscares de pell i genolleres/patins/guants, integrar al joc i fer les capes de cabell i barba (per codi, sobre els calbs).

---

## 7. Porters (més endavant, per separat)

No es fan calbs: porten **casc/màscara de porter d'hoquei (gàbia + protecció de barbeta)** i **guants llampants (taronja neó)**. Es fan amb un altre bloc de prompt un cop tancats els jugadors de pista. Poses: `porter_idle`, `porter_guardes`, `porter_atrapa`, `porter_cara`, `porter_cara_amunt`, `porter_dive` (aquest últim no es fa servir). Sempre **ajupits**, mai saltant.
