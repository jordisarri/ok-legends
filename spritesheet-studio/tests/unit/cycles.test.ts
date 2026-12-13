import { describe, expect, it } from 'vitest';
import { bodySideWarnings, buildEditPrompt, CYCLE_TEMPLATES, frameFileName, getTemplate } from '../../src/lib/cycles';

describe('buildEditPrompt', () => {
  it('segueix la plantilla acordada', () => {
    const p = buildEditPrompt({
      fixedParts: ['head', 'torso', 'arms', 'stick', 'ball'],
      changeParts: ['legs'],
      newState: 'the leg on the LEFT side of the picture pushing back.',
    });
    expect(p).toBe(
      'Edit this image. Keep EVERYTHING the head, the torso, the arms, the stick and the ball pixel-identical: ' +
        'same head, face, hair, jersey, shorts with the number, arms, gloves, the stick and the ball, ' +
        'in the exact same position, size and framing. ' +
        'Change ONLY the legs to the leg on the LEFT side of the picture pushing back. ' +
        'Same art style, same line weight and colors, plain white background.',
    );
  });
  it('ordena les parts pel cos i no per l\'ordre de selecció', () => {
    const p = buildEditPrompt({ fixedParts: ['ball', 'head'], changeParts: ['stick', 'arms'], newState: 'x' });
    expect(p).toContain('Keep EVERYTHING the head and the ball pixel-identical: same head, face, hair and the ball');
    expect(p).toContain('Change ONLY the arms and the stick to x.');
  });
  it('sense parts fixes no prometeix identitat píxel a píxel', () => {
    const p = buildEditPrompt({ fixedParts: [], changeParts: ['head', 'torso', 'arms', 'legs', 'stick', 'ball'], newState: 'falling backwards' });
    expect(p).not.toContain('pixel-identical');
    expect(p).toContain("Keep the character's identity");
    expect(p).toContain('plain white background.');
  });
});

describe('bodySideWarnings', () => {
  it('avisa quan el costat és el del cos', () => {
    expect(bodySideWarnings('move the left leg forward')).toHaveLength(1);
    expect(bodySideWarnings('la cama dreta endavant')).toHaveLength(1);
    expect(bodySideWarnings('raise the right arm and the left glove')).toHaveLength(2);
  });
  it('no avisa quan el costat és el de la imatge', () => {
    expect(bodySideWarnings('the leg on the LEFT side of the picture goes back')).toEqual([]);
    expect(bodySideWarnings('the right leg of the picture')).toEqual([]);
    expect(bodySideWarnings('the glove on the RIGHT side of the image reaches')).toEqual([]);
    expect(bodySideWarnings('swing the stick toward the RIGHT side of the picture')).toEqual([]);
  });
});

describe('plantilles', () => {
  it('compleixen els fotogrames que demana el disseny', () => {
    const total = (id: string) => 1 + getTemplate(id)!.frames.length;
    expect(total('patinar')).toBe(2);
    expect(total('passar')).toBe(2);
    expect(total('xutar')).toBe(3);
    expect(total('entrar')).toBe(1);
    expect(total('caure')).toBe(1);
    expect(total('porter')).toBe(2);
    expect([1, 2]).toContain(total('celebrar'));
  });
  it('patinar: cos fix i només canvien les cames', () => {
    const f = getTemplate('patinar')!.frames[0];
    expect(f.changeParts).toEqual(['legs']);
    expect(f.fixedParts).not.toContain('legs');
  });
  it('cap plantilla fixa i canvia la mateixa part, ni usa costat del cos', () => {
    for (const t of CYCLE_TEMPLATES) {
      for (const f of t.frames) {
        expect(f.fixedParts.filter((p) => f.changeParts.includes(p))).toEqual([]);
        expect(bodySideWarnings(f.newState)).toEqual([]);
      }
    }
  });
});

describe('frameFileName', () => {
  it('[personatge]_[accio]_[A|B|C].png sense accents ni espais', () => {
    expect(frameFileName('Arnau', 'patinar', 'A')).toBe('arnau_patinar_A.png');
    expect(frameFileName('Marc Valls', 'parada', 'B')).toBe('marc_valls_parada_B.png');
    expect(frameFileName('Núria', 'xutar', 'C')).toBe('nuria_xutar_C.png');
  });
});
