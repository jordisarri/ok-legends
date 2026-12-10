// Codi de color càlid/fred dels plans (ui/CodiColor.ts): càlid si ataquem nosaltres, fred si ataca el rival, neutre a porter i àrbitre.
import { describe, expect, it } from 'vitest';
import { codiPla } from '../../src/ui/CodiColor';

describe('codi de color dels plans', () => {
  it('càlid quan ataca l\'equip 0 i fred quan ataca el rival', () => {
    expect(codiPla(0, 'cos')).toBe('calid');
    expect(codiPla(1, 'cos')).toBe('fred');
  });
  it('porter i àrbitre són neutres, ataqui qui ataqui', () => {
    for (const pla of ['porter', 'porter_cara', 'ull_porter', 'arbitre']) { expect(codiPla(0, pla)).toBe('neutre'); expect(codiPla(1, pla)).toBe('neutre'); }
  });
  it('sense atacant (duel per la pilota solta) és neutre', () => { expect(codiPla(undefined, 'pilota_busca')).toBe('neutre'); });
});
