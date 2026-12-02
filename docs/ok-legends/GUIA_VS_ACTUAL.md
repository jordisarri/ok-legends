# Guia de disseny (Captain Tsubasa III → hoquei patins) vs. joc actual

Llegenda: ✅ fet · 🟡 parcial / diferent · ❌ falta · ⛔ descartat per l'usuari.
Decisió de l'usuari: **no s'implementen targetes blaves ni vermelles** (⛔). Vegeu la nota final: el motor ja en conté.

## 1. Pantalla i interfície
| Guia | Estat | Actual |
|---|---|---|
| Zona de dalt = escenari cinematogràfic (60 %) | 🟡 | 352 de 640 px (55 %) només per a l'acció; marcador a una franja petita a sota (352–388); textos/menú/mapa 388–634 |
| Càmera baixa, parquet mel, tanques de fusta, graderies | ✅ | Parquet en perspectiva (encara punteat), tanca de fusta, grada |
| Públic animat amb paral·laxi | ✅ | 4 fotogrames cada 0,5 s, desplaçament lent |
| Primers plans anime, cel-shading, línies cinètiques | ✅ | Roll/zoom de càmera, ratlles de velocitat, estirada/aixafada de la pilota |
| Espurnes a les rodes | ❌ | — |
| Estela de foc / aire a la pilota en xuts forts | ❌ | Només estirada |
| Flaix blanc d'1 fotograma al cop | ✅ | `flaix()` en xuts especials |
| Radar zenital 2:1 amb línia central, cercle, àrees | ✅ | Fitxes numerades |
| Con direccional a les fitxes | ❌ | Només marcador del jugador actiu |
| Marcador, rellotge, faltes d'equip (vermell a la 9a) | 🟡 | Marcador i rellotge a la franja; faltes `0/10` al panell, sense vermell a la 9a |
| Indicador de targeta blava amb temporitzador | ⛔ | — |
| Comentarista: retrat + caixa de màx. 2 línies | 🟡 | Retrat + quadre gran amb text ancorat a baix (fins a ~4 línies) |
| Expressions del locutor (4) | ✅ | Neutre, sorprès, tens i eufòric (`Narrator.emocio`, `VectorArt.narrador`); retrat encara vectorial |
| Barra d'energia (FRZ) | ✅ | Número + barra del jugador actiu |
| Durada: 2 parts de 25 min, 1 s real = 10 s | ✅ | `minuts_part` 25, `tick_s` 1,0: el rellotge només corre patinant (~150 s reals per part) |

## 2. Bucle de joc
| Guia | Estat | Actual |
|---|---|---|
| Estats MOVEMENT / TACTICAL_MENU / CINEMATIC | ✅ | PATINATGE / DUEL / CINEMATICA |
| Creuar la pista en 4–5 s | 🟡 | Molt pausat a propòsit (`vel_global` 0,45: ~15 s amb pilota d’una porteria a l’altra); per mesurar |
| Cost d'energia patinant | ✅ | `frz_patinar` per segon |
| Gràcia d'intercepció 1,2 s amb flaix als patins | 🟡 | `duel_cooldown` i `pickup_cool` = 2,0 s; sense flaix |
| Pausa tàctica pel botó o quan un defensa entra al radi | ✅ | `duel_radius` 1,7 m; temps congelat; a més, duel per la pilota solta (`pilota_solta_radi` 3 m) |
| Música baixa / bucle de tensió en pausa | ❌ | No hi ha música |
| Cinemàtica de 1,8–3,5 s | 🟡 | Beats automàtics d'~1,5 s; la jugada sencera dura més (ritme lent demanat per l'usuari); només l'últim beat espera clic |

## 3. Mecàniques d'hoquei
| Guia | Estat | Actual |
|---|---|---|
| Avançar | ✅ | Opció «Avançar» (manual) |
| Protegir bola | ❌ | — |
| Regat: canvi de ritme / finta | ✅ | `regat` |
| Regat de canell (tècnica) | 🟡 | `ganxo` existeix però només el fa la IA; signatura d'Arnau |
| Passada rasa | ✅ | `p_rasa`, interceptable |
| Passada per la tanca (rebot) | 🟡 | `p_tanca` només per a la IA; signatura de Kenneth |
| Passada elevada (cullera) | 🟡 | `p_aixecada` només per a la IA |
| Rematada a l'aire (volea) | ❌ | — |
| Xut de pala (snap) | ✅ | `x_slap` |
| Xut de ganxo / arrossegat | 🟡 | `x_ras`, `xut_forcat`; `x_cullera` només IA |
| Xuts especials de signatura amb cinemàtica | ✅ | 6 signatures |
| Defensa: bloqueig de pala | ✅ | `d_bloqueig` |
| Defensa: robatori net (stick check) | 🟡 | Hi ha `d_marcatge`; no és un robatori explícit |
| Defensa: pressió / trava amb risc de falta | ✅ | `d_entrada` |
| Joc per darrere la porteria | 🟡 | Hi ha 3 m de pista darrere la línia, xarxa sòlida; sense passada de la mort ni IA que l'usi |
| Gol amb el patí anul·lat | ✅ | `skate` → «gol anul·lat»; `x_pati`/`p_pati` però no són accessibles |
| Energia pròpia del porter | ❌ | Mateix sistema FRZ; sense barra separada |
| Porter: blocar o desviar (rebot viu) | ✅ | `k_bloca` / `k_desvia` |

## 4. Arbitratge
| Guia | Estat | Actual |
|---|---|---|
| Àrbitre com a vinyeta amb xiulet | ✅ | Retrat al quadre del narrador (sacada i faltes) |
| Faltes d'equip i sacada ràpida | 🟡 | Comptador i `stop`; el joc continua amb l'atacant, sense menú directe a 3 m |
| 10a falta i cada 5: lliure directe 1 contra porter | ✅ | `free_hit_from` 10, `free_hit_every` 5 |
| Penal per falta dins l'àrea | ✅ | Duel de penal |
| Targeta blava / power play de 2 min, +35 % energia | ⛔ | Vegeu la nota |
| Bola fora de pista → engatellament 1v1 | ❌ | La bola surt a la tanca i continua; no hi ha parada del rellotge ni engatellament |
| Regla de l'última jugada a 00:00 | ❌ | A 00:00 acaba la part de seguida (`acabaPart`) |
| Gol d'or | ✅ | Extra: gol d'or amb topall de 120 s |

## 5. Comentarista
| Guia | Estat | Actual |
|---|---|---|
| Frases curtes i telegràfiques per beat | 🟡 | Hi ha una frase per beat (`Guio.ts`); falten les de la 9a falta, rebot a la tanca, etc. |
| Estats facials (neutre, sorprès, tens, eufòric) | ✅ | Vegeu 1 |

## 6. Art i so
| Guia | Estat | Actual |
|---|---|---|
| Cel-shading amb contorns foscos, parquet mel | ✅ | Art manga en PNG |
| Cicle de patinatge de 4–6 fotogrames | 🟡 | Sprite fix amb petit balanceig (decisió de l'usuari contra el parpelleig) |
| Fons abstracte de ratlles en xuts especials | ✅ | `fons('linies')` |
| Banda sonora dual (jo / rival) | ❌ | — |
| SFX: rodes, cop de pala, xoc amb tanca, xiulet | 🟡 | Hi ha efectes sintetitzats (`Sfx.ts`); per revisar quins de la llista |

## Decisions de l'usuari (actualitzat)
- **Cap targeta**: s'han tret del motor (`decideixFalta` ja no en dona). Queden només faltes d'equip, lliure directe i penal.
- **Dinàmica**: moure el jugador pel radar → en trobar un rival, o amb un toc a l'acció (part de dalt) o al botó, s'obre el menú i el temps es congela → s'executa i es continua jugant fins a una nova interrupció (voluntària o del rival).

## Nota sobre les targetes (històric)
Resolt: abans el motor tenia blava i vermella: `d_entrada` pot donar blava (`blue_chance` 0,14), suspensió de 60 s, vermella amb suplent als 90 s (`DISSENY_JOC.md` §2.5). Si es vol que desapareguin del joc, el més segur és posar `blue_chance` a 0 i comprovar que no hi ha cap camí que doni vermella; no s'ha tocat res encara.

## Resum
- **Falta (sense targetes):** protegir bola, rematada a l'aire, engatellament, última jugada, expressions del locutor, música, cons de direcció, espurnes i estela, passada per darrere la porteria, flaix d'immunitat.
- **Parcial:** accions que només té la IA (`ganxo`, `p_tanca`, `p_aixecada`, `x_cullera`), durada del partit, sacada ràpida després de falta, text del narrador de 2 línies.
