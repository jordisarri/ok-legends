/**
 * Aspecte «Tsubasa» (prova): càmera fixa a nivell d'ulls sense roll ni zoom, franja de grades + terra pla de parquet amb ratlles
 * horitzontals que es desplacen, jugador de cos sencer a mida mitjana, finestres negres amb vora blanca i narrador petit amb bafarada.
 * És l'aspecte per defecte; amb `?look=classic` a l'adreça es veu l'aspecte anterior.
 */
export const TSUBASA: boolean = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') !== 'classic';
