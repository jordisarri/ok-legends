// Superfícies de pista i pavellons. Es defineix PER DADES perquè n'hi haurà de diferents
// (parquet, rajola, plàstic...) i pavellons diferents. A la primera prova només hi ha parquet;
// afegir una superfície nova és afegir una entrada aquí (el generador de fons llegeix aquests colors).

export interface Superficie {
  id: string;
  nom: string;
  /** Dues tonalitats alternades del terra i el color de les juntes. */
  terra: { a: string; b: string; junta: string };
  /** Tanca de fusta: color, vora superior i placa inferior. */
  tanca: { fusta: string; vora: string; placa: string; color: string; panells: string[] };
  /** Línies de pista (centre, àrees). */
  linia: string;
}

export interface Pavello {
  id: string;
  nom: string;
  /** Color de la paret del fons i rètols (poca importància visual: sense grades detallades). */
  paret: string;
  retols: string[];
}

export const SUPERFICIES: Record<string, Superficie> = {
  parquet: {
    id: 'parquet', nom: 'Parquet',
    terra: { a: '#e0a862', b: '#d29a55', junta: '#8a5a2a' },
    tanca: { fusta: '#7d4a22', vora: '#f0e2b8', placa: '#2a1608', color: '#9aa0a8', panells: ['#a9c4e0', '#bfe0cf', '#f1d3d6', '#f3e6b8'] },
    linia: '#ffffff',
  },
  // Obertes per a més endavant (rajola, plàstic): només cal definir-les i triar-les.
};

export const PAVELLONS: Record<string, Pavello> = {
  municipal: { id: 'municipal', nom: 'Pavelló municipal', paret: '#1c2a58', retols: ['#d7263d', '#2d6cdf', '#f2c200', '#24b070', '#ff8a3d', '#8a4bff'] },
};

/** Superfície i pavelló en ús. Se'n podrà triar per partit, per equip local o per competició. */
export const PISTA_ACTUAL = { superficie: 'parquet', pavello: 'municipal' };
