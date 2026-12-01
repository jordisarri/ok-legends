// PROTOTYPE - NOT FOR PRODUCTION
// Question: ¿Es divertido leer el duelo y elegir bien la acción en un partido corto?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // --- partit ---
  half_seconds: { value: 180, min: 30, max: 300, step: 10 },      // s de joc per part (el rellotge s'atura als duels)
  golden_cap: { value: 120, min: 30, max: 300, step: 10 },        // s maxims de gol d'or abans de donar empat
  // --- moviment (m/s) ---
  speed_base: { value: 4.0, min: 2, max: 8, step: 0.1 },          // m/s base d'un patinador
  speed_stat: { value: 3.0, min: 0, max: 6, step: 0.1 },          // m/s extra amb patinatge 100
  carry_penalty: { value: 0.92, min: 0.6, max: 1, step: 0.01 },   // factor de velocitat amb la bola
  stamina_regen: { value: 2.2, min: 0, max: 8, step: 0.1 },       // energia per segon fora de duel
  // --- duel ---
  duel_radius: { value: 2.2, min: 1, max: 4, step: 0.1 },         // m: distancia que obre el duel
  duel_cooldown: { value: 1.0, min: 0, max: 4, step: 0.1 },       // s entre duels
  variance: { value: 0.12, min: 0, max: 0.3, step: 0.01 },        // variancia de l'atac i la defensa
  rebound_margin: { value: 15, min: 0, max: 40, step: 1 },        // marge estret que dona rebot viu
  // --- bola (m, m/s) ---
  ball_friction: { value: 0.35, min: 0, max: 1.5, step: 0.05 },   // frenada per segon
  ball_bounce: { value: 0.82, min: 0.3, max: 1, step: 0.02 },     // elasticitat contra la tanca
  pass_speed: { value: 13, min: 6, max: 24, step: 0.5 },          // m/s d'una passada
  corner_radius: { value: 2, min: 1, max: 3, step: 0.1 },         // m: radi de les cantonades
  // --- faltes i targetes ---
  free_hit_from: { value: 5, min: 2, max: 10, step: 1 },          // falta d'equip que dona lliure directe (GDD: 10)
  free_hit_every: { value: 3, min: 1, max: 10, step: 1 },         // faltes addicionals per al seguent lliure
  blue_chance: { value: 0.14, min: 0, max: 1, step: 0.01 },       // prob. de targeta blava en entrada agressiva amb falta
  blue_seconds: { value: 60, min: 10, max: 120, step: 5 },        // s de suspensio d'una blava (GDD: 2 min)
  red_seconds: { value: 90, min: 20, max: 240, step: 5 },         // s d'inferioritat d'una vermella (GDD: 4 min)
  // --- rival (suau) ---
  ai_ramp_start: { value: 45, min: 0, max: 120, step: 5 },        // s de joc abans que el rival comenci a apretar
  ai_ramp_len: { value: 60, min: 10, max: 180, step: 5 },         // s fins a la pressio plena
  ai_speed_min: { value: 0.72, min: 0.4, max: 1.2, step: 0.01 },  // velocitat rival a l'inici
  ai_speed_max: { value: 0.90, min: 0.4, max: 1.3, step: 0.01 },  // velocitat rival a plena pressio
  ai_atk_min: { value: 0.82, min: 0.5, max: 1.2, step: 0.01 },    // forca d'atac rival a l'inici
  ai_atk_max: { value: 0.95, min: 0.5, max: 1.3, step: 0.01 },    // forca d'atac rival a plena pressio
  ai_read_min: { value: 0.10, min: 0, max: 1, step: 0.01 },       // prob. que el rival triï la contra correcta, inici
  ai_read_max: { value: 0.35, min: 0, max: 1, step: 0.01 },       // prob. que el rival triï la contra correcta, final
  ai_shot_dist: { value: 12, min: 6, max: 22, step: 0.5 },        // m: el rival xuta a menys d'aixo de la porteria
  ai_act_interval: { value: 3.2, min: 1, max: 8, step: 0.1 },     // s entre jugades del rival sense defensor a prop
  ai_press_radius: { value: 9, min: 3, max: 20, step: 0.5 },      // m: fins on el rival pressiona la bola
};
