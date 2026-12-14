# OK Legends — Pla de millores (desembre 2026)

> Sortit de la revisió amb agents (disseny de joc, narrativa, direcció d'art i UX) del 14-12-2026 i de les decisions de
> l'usuari. **Ordre: bloc 1 → 2 → 3 → 4.** Estat: `[ ]` pendent · `[x]` fet.
> **Atenció:** la revisió es va fer primer sobre una còpia antiga (anterior a l'art nou i al mode història). Aquest pla ja
> està adaptat a la versió actual (`docs/DOCUMENTACIO-COMPLETA.md`); cada punt dels blocs 2–4 s'ha de tornar a comprovar
> contra el codi abans de fer-lo, perquè part del que es proposava ja existeix (pistes del rival, pronòstic en %,
> narrador amb context, mode història).

## Restriccions generals
- **Gastar el mínim en imatges noves:** queda poc saldo de Gemini (Nano Banana). Tot el que es pugui fer per codi
  (filtres, colors, text, reaprofitar art existent) es fa per codi. Abans de generar cap imatge, preguntar.
- Les **cinemàtiques llargues es mantenen**, perquè són la gràcia del joc (estil RPG). **No es treuen els clics.**
- Totes les jugades, també les menors (passades i regats), tenen **menú d'acció i cinemàtica**.

---

## Bloc 1 — Ritme
- [x] **Menú immediat amb un rival a tocar.** Si un rival és a menys de `duel_toc_radi` (2,0 m), el menú d'acció salta
  encara que duri la gràcia o el cooldown. Només s'espera un marge mínim, `duel_toc_cool` (0,6 s patinant des de
  l'última jugada), perquè no es reobri al mateix instant. Val per atacar i per defensar.
- [x] **No es treu el menú automàtic prop de la porteria rival:** hi hem de decidir què fem. Es manté tal com era.
- [x] **Botó «▶▶» (discret, sense text)** a la cantonada inferior dreta del visor (teclat: S o Esc). Porta al resultat, que es continua
  veient i es continua fent clic. Un toc normal ja no salta plans: només completa la frase del narrador.
- [ ] **Cadència objectiu:** un moment decisiu cada 8–12 s reals i una cinemàtica llarga (xut, gol o especial) cada
  30–40 s. Cal cronometrar un partit real per validar-ho.
- [x] **Neteja:**
  - `minuts_part` = 25 (regla R7).
  - Fora les targetes: paràmetres `blue_*`/`red_seconds`, `expulsa`, `T.cartes` i la targeta que queia al pla de
    l'àrbitre.
  - Encara queda codi de suspensions i suplents que no fa res (`temporitzadorsTargetes`, `equipPowerPlay`, el suplent
    de banqueta).
- Evidència: `production/qa/evidence/2026-12-14_boto-salta.jpg` i `2026-12-14_menu-rival-a-tocar.jpg`, `2026-12-14_boto-salta-discret.png`.

## Bloc 2 — Estratègia (pedra-paper-tisora)
- [x] **Menys opcions per menú** (decisió de l'usuari):
  - Amb un rival a prop: Regat · Paret (si hi ha un company a prop) · Passar · Xutar >.
  - Sense rival: Passar · Xutar > · Avançar. Sense rival no cal ni regat ni paret.
  - El **Ganxo** surt del menú de l'usuari (la IA encara l'usa).
  - **Xutar >** és un submenú: Xut ràpid · Xut potent · Xut de cullera · Xut especial · Enrere (per canviar d'opció). Es fa
    servir igual al cara a cara i al lliure directe o penal.
  - Evidència: `2026-12-14_menu-atac-marcat.jpg`, `2026-12-14_submenu-xutar.jpg`.
- [x] **Equilibrar la taula COUNTER** (`data/accions.json`) com a cicle sense opcions dominants. Cal mesurar-ho amb FET: cicle ±10 (regat/paret/passada forçada i ràpid/potent/cullera), proves de cicle. De lluny (>12 m) només xut potent i molt difícil.
  simulació: la revisió antiga apuntava el regat, la fuetada, `k_bloca` i l'entrada com a dominants. Al joc, des de mitja
  pista el pronòstic marca: Xut normal 1 %, Xut fort 48 %, Xut col·locat 5 %. El fort és clarament dominant.
- [x] **L'especial és una opció més** (dins de «Xutar»). Es pot triar quan hi ha prou energia.
- [x] **Pistes del rival:** ja existeixen (`llegeixRival`, `tell_*`, «Orion prepara: Aguantar?»). Cal revisar-ne la FET: la pista diu l'arquetip («Orion (ombra) prepara: Aguantar?»).
  fiabilitat per personalitat (Zeno no enganya, Dante sí) i com es veuen al visor.
- [x] **Decisió tàctica** a l'inici del partit, a la mitja part i després d'encaixar un gol: Pressió alta, Bloc baix o FET: core/Plantejament.ts + data/plantejaments.json.
  Contraatac.
- [x] **L'energia (FRZ) compta:** les accions bàsiques també en gasten i la FRZ del rival es veu. L'energia es gasta i FET: l'energia del rival es veu al panell del duel.
  també es recupera durant el partit: aturat o sense pilota, a cada sacada, i s'omple al descans.
- [x] IA amb patrons llegibles: tendències per jugador i adaptació si repeteixes. Al capítol 6 ja hi ha «el rival FET: a tots els partits, si repeteixes jugada (3 de les 4 darreres) el rival es prepara la contra i la pista diu «t'ha llegit». Contra ±20 i variància 0,25: el cicle es compleix contra tots els defensors.
  llegeix les jugades repetides».

## Bloc 3 — Cinemàtiques estil anime dels 80
- [x] **Primers plans a tots els xuts** (petició de l'usuari, «com un joc d'anime de futbol dels 90»): el xut normal també
  comença amb la cara del xutador i, abans de l'aturada, la cara del porter. Sense imatges noves (plans `cara` i
  `porter_cara` existents). L'ull del porter surt del xut normal. Xut normal: ~5,9 s sense gol, ~7,1 s amb gol.
  Evidència: `2026-12-14_xut-normal-cara-xutador.jpg`, `2026-12-14_xut-normal-cara-porter.jpg`.
- [x] **Pressupost d'efectes:** màxim 1 efecte fort per jugada. FET (al cop): sacsejada, vibració i parada llarga només a l'especial; el xut normal, una parada curta; passades, regats, bloqueig i pilota disputada sense sacsejada ni flaix.
  - Flaix només al gol i a l'especial.
  - Sacsejada i vibració només al gol, al pal i a l'especial.
  - Fora el paquet d'aturada, sacsejada, flaix i vibració de passades i regats.
  - Cal tornar a fer l'inventari d'efectes sobre el codi nou (`TopCinematicView`, `Cam*`, `Plans*`, `Juice`).
- [ ] Gol sense efectes duplicats, xarxa amb *hold* en lloc de tremolor perpetu, halo i fantasmes de la pilota només a
  l'especial, i línies de concentració només als plans clau.
- [x] **Silenci abans del xut:** 0,4–0,6 s quiet i lleugerament enfosquit. FET: pla `silenci` (0,5 s, postura carregada, enfosquit `silenci_fosc`, sense so) abans del cop a tots els xuts. Evidència: `2026-12-14_silenci-abans-xut.png`.
- [x] **Filtre cel·lulosa** a tota la cinemàtica: saturació al 70–80 %, negres trencats, blancs crema, gra i vinyeta FET (capa): to crema, negres trencats, vinyeta i gra a 12 fps (`cellula`). La dessaturació real queda pendent.
  suaus.
- [x] **Congelat final d'episodi** al gol, i animació limitada amb *holds* a les postures clau. FET (congelat): al gol la imatge queda quieta `gol_congela_s` (0,9 s) amb to càlid i marc clar. Evidència: `2026-12-14_gol-congelat.png`. Animació limitada: pendent.

## Bloc 4 — Història
- [x] **Narrador amb context:** ja hi ha `ui/Frases.ts` amb variants condicionals. Cal revisar la varietat i afegir una FET (frase per tècnica): les 38 tècniques amb nom tenen `frase` a data/accions.json; obre la jugada (atacant) o surt al pla del defensor/porter.
  frase pròpia per a cada tècnica especial.
- [x] **Moments clau** (màxim 2–3 per partit, només text i retrat): remuntada, últim minut, estrella cansada, ratxa del
  porter, el rival que llegeix la teva jugada. **Flashback** d'1 s en sèpia abans d'una tècnica especial, reaprofitant
  art existent.
  FET: `core/MomentsClau.ts` — remuntada, últim minut i porter imbatible (3 aturades seguides), com a molt `moments_max` (3) per partit
  i `moments_interval_s` entre ells; bàner amb el jugador i frase del narrador. L'estrella cansada ja era el tall de cansament
  (core/EsdevenimentsGuio.ts) i el rival que et llegeix ja surt a la pista («X t'ha llegit»). Flashback: pla `record` (1 s) al primer
  xut especial de l'usuari de cada partit, pista buida en sèpia amb el jugador i un record del narrador (`flashback` = 0 el treu).
  Evidència: `2026-12-14_moment-remuntada.jpg`, `2026-12-14_moment-ultim-minut.jpg`, `2026-12-14_flashback-sepia.jpg`.
- Mode història «El Torneig de l'Estic de Foc»: ja existeix (8 capítols, novel·la visual, desat a `okl_historia`).
  - S'han de guanyar tots els partits; si en perds un, el repeteixes (ja és així).
  - FET: escenes de derrota connectades («Un altre cop», ampliades amb text): en perdre surt l'escena i es torna a jugar el mateix partit, sense tocar el desat. Evidència: `2026-12-14_escena-derrota.jpg`.
  - Pendent: playtest humà de la dificultat.
  - L'arc «Copa del Segrià» que es va proposar queda **descartat**.
