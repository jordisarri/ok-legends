/**
 * Aspecte «Tsubasa» (prova): càmera fixa a nivell d'ulls sense roll ni zoom, franja de grades + terra pla de parquet amb ratlles
 * horitzontals que es desplacen, jugador de cos sencer a mida mitjana, finestres negres amb vora blanca i narrador petit amb bafarada.
 * S'activa amb `?look=tsubasa` a l'adreça; sense el paràmetre el joc es veu com fins ara.
 */
export const TSUBASA: boolean = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'tsubasa';
