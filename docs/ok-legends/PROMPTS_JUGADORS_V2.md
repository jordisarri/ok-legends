# Prompts de jugadors v2 (Nano Banana / Gemini) — postures dinàmiques i una sola cara

Objectiu: refer TOTS els gràfics de jugador amb postures **dinàmiques** (anime esportiu: cos inclinat, braços oberts, perspectiva forçada) i **la mateixa cara per a tots** (de moment també l'estrella). La pilota i els efectes es posen per codi: **mai al sprite**.

## 0. Com treballar perquè siguin consistents
1. **Pas 1 — full de personatge (una sola vegada):** genera el «ROSTRE I CAMBRA» (secció 1). Tria'l i **guarda'l**.
2. **Pas 2 — cada pose:** adjunta SEMPRE el full del pas 1 com a imatge de referència i enganxa el «PREFIX» + la línia de la pose. Genera 3 opcions i tria la més dinàmica.
3. Mateixa conversa o mateix full de referència sempre. Si una pose et canvia la cara, torna a adjuntar el full i digues: *«same face, hair and body as the reference sheet»*.
4. Fitxer final: PNG, fons sòlid blanc pur (el pipeline `tools/sprites/prepare_sprites.py` el treu). Nom del fitxer = nom de la pose (taula de la secció 3).

## 1. Full de personatge (pas 1)
```
Character turnaround sheet of a young male roller hockey player, anime sports manga style (90s Captain Tsubasa / Slam Dunk inspired), clean ink outlines, cel shading with hard shadows. Same character in 5 views on one pure white background: front, 3/4 front, side profile facing right, 3/4 back, back. Athletic build, 8 heads tall, short black spiky hair, strong jaw, determined sharp eyes with thin eyebrows, light tan skin. Wearing a plain short-sleeve jersey in flat PURE MAGENTA (#FF00FF), black-ink-outlined shorts in flat PURE CYAN (#00FFFF), knee-high socks in flat PURE YELLOW (#FFFF00), black knee pads, black elbow pads, dark navy gloves, black quad roller skates with white wheels. Holding a wooden hockey stick (light wood, curved blade) in the side and 3/4 views. NO number, NO logo, NO text, NO ball.
Avoid: realistic photo look, 3D render, gradients on the jersey, patterns, stripes, text, numbers, logos, extra people, ball, speed lines, shadows on the floor, colored background.
```

## 2. PREFIX (el primer que enganxes a cada pose)
```
Using the attached character sheet: SAME face, hair, body proportions and outfit colors (pure magenta jersey, pure cyan shorts, pure yellow socks, black pads, navy gloves, black quad roller skates with white wheels). Anime sports manga style, clean ink outlines, cel shading, hard shadows, dynamic hand-drawn animation key pose with exaggerated forced perspective and a strong line of action. Full body fully inside the frame with margin, feet visible, wheels visible. Pure white background, square 1:1. A single hockey stick in his hands (light wood, curved blade). 
Avoid: ball, puck, speed lines, motion blur, floor shadow, text, numbers, logos, extra players, cropped limbs, stiff standing pose, symmetrical front-facing pose, background elements, different face.
POSE:
```

## 3. Poses del jugador (afegeix la línia darrere de POSE:)
Mirant cap a la **dreta** de la imatge, tret que s'indiqui.

| Fitxer | POSE |
|---|---|
| `idle` | ready stance, knees deeply bent, torso leaning forward 30°, weight on the front skate, stick held low across the body with both hands, head up looking forward, slightly twisted shoulders |
| `patina_1` | skating stride, PUSH-OFF: back leg fully extended behind with the skate wheels on the floor edge, front knee deeply bent, torso leaning 40° forward, arms swinging opposite to the legs, stick in one hand trailing |
| `patina_2` | skating stride, GLIDE: body low and long, one leg extended back off the floor, the other knee bent, upper body inclined 35° forward, stick held in front with both hands, hair flowing back |
| `patina_3` | skating stride, CROSSOVER: legs crossing, strong lean into the turn (45°), outer arm thrown back, stick in the inner hand, face determined |
| `patina_cam_1/2/3` (3 fitxers) | skating TOWARD THE VIEWER in 3/4 front view with forced perspective: closer skate and knee large in the foreground, torso leaning forward, head looking at the camera, stride frames 1 push-left / 2 glide / 3 push-right |
| `driblat` | carrying-the-ball dribble: very low crouch, stick extended far forward-right with the blade near the floor, body twisting away from an opponent, free arm out for balance, strong diagonal line of action |
| `defensa` | defensive block: very low wide stance, stick flat on the floor in front with both hands, knees outward, head up, eyes locked forward, body slightly turned sideways |
| `cau` | falling hard after a tackle, body almost horizontal in the air, one arm thrown up, legs lifting off the floor, stick flying from one hand, grimacing face |
| `celebra` | goal celebration: both arms raised high with fists clenched, head back shouting, one leg kicked up, stick dropped low in one hand |
| `esquena` | seen from BEHIND (back view), crouched skating forward, stick held low to the right, jersey back fully visible and empty (no number), knees bent |
| `esq_xut0` | seen from BEHIND, winding up for a shot: stick raised back over the right shoulder, torso twisted, weight on the back leg, jersey back empty |
| `esq_xut1` | seen from BEHIND, follow-through of the shot: stick swinging forward and across, body rotating, back foot lifting off the floor, jersey back empty |
| `xut_pala_carrega` | wind-up of a snap shot: stick lifted back behind the hip, torso rotated 60°, eyes locked on the target, front knee bent |
| `xut_pala_copeja` | impact frame of a snap shot: arms fully extended forward, stick blade at the floor level at the instant of contact, body stretched forward, back leg trailing high |
| `xut_ras_carrega` | wind-up of a low drag shot: deep lunge, stick dragged back along the floor behind the hip, weight on the back skate |
| `xut_ras_copeja` | impact of a low drag shot: lunging forward-low, stick blade sweeping the floor, body almost parallel to the floor |
| `xut_reves_carrega` | wind-up of a backhand shot: body turned away with the back to the target, stick behind the heel, head turned over the shoulder |
| `xut_reves_copeja` | impact of a backhand shot: spinning, stick whipping across behind the legs, face over the shoulder, one skate off the floor |
| `xut_giro_carrega` | wind-up of a spinning shot: body coiled, stick wide behind, one arm pointing forward for balance |
| `xut_giro_copeja` | impact of a spinning shot: mid-spin with arms and stick fully extended in a circle, one leg in the air, dramatic twisted body |
| `xut_lliscant_carrega` | wind-up of a sliding shot: dropping into a low slide, one leg extended forward, stick drawn back |
| `xut_lliscant_copeja` | impact of a sliding shot: lying low sliding on the hip, one leg forward, stick extended forward at floor level, torso leaning back |

## 4. Porter (el mateix rostre; roba verda `#00FF00` = color clau del porter)
PREFIX porter: igual que el de dalt però: *«goalkeeper in a bulky goalkeeper outfit: pure green (#00FF00) jersey and pants, big WHITE leg guards (pads) on both legs, big white chest/arm protectors, big white blocker glove and catching glove, white full-face goalkeeper mask helmet with a cage, quad roller skates, a short goalkeeper stick. Same face as the reference (visible through the cage).»* Avoid: a keeper diving sideways, flying, jumping (roller hockey goalkeepers stay low and compact).

| Fitxer | POSE |
|---|---|
| `porter_idle` | crouched ready stance seen from the front-left 3/4, knees deeply bent and apart, pads together near the floor, both gloves open at hip height, stick on the floor in front, very low and wide |
| `porter_guardes` | low block: both leg pads pushed together to the floor like a wall, torso upright, gloves down covering the sides, stick flat on the floor |
| `porter_atrapa` | high save: one arm shot up and out to the side with the catching glove open, the other glove protecting, body still low with knees bent, slightly leaning toward the glove side (NOT jumping) |
| `porter_peu` | foot save: one leg stretched out sideways with the big pad flat on the floor (the leg save), torso leaning over it, gloves ready |
| `porter_cara` | seen from the FRONT, crouched and compact, pads together, both gloves open at chest height, stick between the legs |
| `porter_cara_amunt` | seen from the FRONT, crouched, both arms raised up with open gloves, ready for a high shot |
| `porter_base` | neutral standing pose with all the equipment, 3/4 view, used to recolor |

## 5. Si una pose falla
- **Cara diferent:** torna a adjuntar el full i afegeix *«exactly the same face as the sheet»*.
- **Pilota apareix:** afegeix *«the hands and stick are empty of any ball; no sphere in the image»*.
- **Pose estàndard:** afegeix *«exaggerate the pose 30% more, extreme dynamic angle, anime key frame»*.
- **Colors clau desplaçats:** repeteix *«jersey flat pure magenta #FF00FF, shorts flat pure cyan #00FFFF, socks flat pure yellow #FFFF00»*.

## 6. Entrega
Els PNG poden anar a `images/` (o on vulguis) amb el nom de la columna «Fitxer». Jo els passo pel pipeline (fons, ancoratge de peus, recolor) i els integro. Les poses noves `patina_cam_*` i `porter_peu` requereixen codi nou: les enllaço jo.
