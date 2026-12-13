import { describe, expect, it } from 'vitest';
import { buildRequestBody, GeminiError, parseResponse } from '../../src/lib/gemini';
import { callCost, formatCost, summarizeUsage } from '../../src/lib/usage';
import { cleanWorkerUrl, isWorkerConfigured, missingWorkerFields, DEFAULT_SETTINGS } from '../../src/lib/settings';
import { UsageEntry } from '../../src/types/studio';

const PNG = 'data:image/png;base64,AAAA';

describe('buildRequestBody', () => {
  it('posa el text primer i després les imatges, i demana la relació d\'aspecte', () => {
    const b: any = buildRequestBody({ prompt: 'hola', images: [PNG, PNG], aspectRatio: '1:1' }, '');
    expect(b.contents[0].parts[0]).toEqual({ text: 'hola' });
    expect(b.contents[0].parts).toHaveLength(3);
    expect(b.contents[0].parts[1]).toEqual({ inlineData: { mimeType: 'image/png', data: 'AAAA' } });
    expect(b.generationConfig.imageConfig.aspectRatio).toBe('1:1');
  });
  it('fusiona els paràmetres extra sense trepitjar el que ja hi és', () => {
    const b: any = buildRequestBody({ prompt: 'x', images: [], aspectRatio: '1:1' }, '{"generationConfig":{"temperature":0.4},"foo":1}');
    expect(b.generationConfig).toEqual({ imageConfig: { aspectRatio: '1:1' }, temperature: 0.4 });
    expect(b.foo).toBe(1);
  });
  it('rebutja JSON extra invàlid i imatges que no són data URL', () => {
    expect(() => buildRequestBody({ prompt: 'x', images: [] }, '{no')).toThrow(GeminiError);
    expect(() => buildRequestBody({ prompt: 'x', images: [] }, '[1]')).toThrow(GeminiError);
    expect(() => buildRequestBody({ prompt: 'x', images: ['http://a/b.png'] }, '')).toThrow(GeminiError);
  });
});

describe('parseResponse', () => {
  it('troba la imatge amb inlineData o inline_data', () => {
    const a = parseResponse({ candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { mimeType: 'image/png', data: 'QQ==' } }] } }] });
    expect(a.dataUrl).toBe('data:image/png;base64,QQ==');
    expect(a.text).toBe('ok');
    const b = parseResponse({ candidates: [{ content: { parts: [{ inline_data: { mime_type: 'image/jpeg', data: 'QQ==' } }] } }] });
    expect(b.dataUrl).toBe('data:image/jpeg;base64,QQ==');
  });
  it('explica per què no hi ha imatge', () => {
    expect(() => parseResponse({ promptFeedback: { blockReason: 'SAFETY' } })).toThrow(/bloquejat.*SAFETY/);
    expect(() => parseResponse({ candidates: [{ finishReason: 'IMAGE_OTHER', content: { parts: [{ text: 'no puc' }] } }] })).toThrow(/IMAGE_OTHER.*no puc/);
    expect(() => parseResponse({})).toThrow(/cap imatge/);
  });
});

describe('ús i cost', () => {
  const e = (o: Partial<UsageEntry>): UsageEntry => ({ id: Math.random().toString(), ts: 0, characterId: 'c1', kind: 'frame', model: 'm', ok: true, costUsd: 0.1, ...o });
  const entries = [e({ cycleId: 'a' }), e({ cycleId: 'a', ok: false, costUsd: 0 }), e({ cycleId: 'b' }), e({ characterId: 'c2' })];
  it('suma per personatge i per cicle', () => {
    expect(summarizeUsage(entries, { characterId: 'c1' })).toEqual({ calls: 3, okCalls: 2, costUsd: 0.2 });
    expect(summarizeUsage(entries, { cycleId: 'a' })).toEqual({ calls: 2, okCalls: 1, costUsd: 0.1 });
  });
  it('no inventa un cost si no hi ha preu', () => {
    expect(callCost({ pricePerImage: null }, true)).toBe(0);
    expect(callCost({ pricePerImage: 0.05 }, false)).toBe(0);
    expect(callCost({ pricePerImage: 0.05 }, true)).toBe(0.05);
    expect(formatCost({ calls: 2, okCalls: 2, costUsd: 0 }, false)).toContain('sense preu');
  });
});

describe('ajustos', () => {
  it('neteja l\'adreça i detecta si el Worker està configurat', () => {
    expect(cleanWorkerUrl(' https://a.b.workers.dev/// ')).toBe('https://a.b.workers.dev');
    expect(cleanWorkerUrl('studio-gemini.x.workers.dev')).toBe('https://studio-gemini.x.workers.dev');
    expect(cleanWorkerUrl('   ')).toBe('');
    expect(missingWorkerFields(DEFAULT_SETTINGS)).toEqual(["l'adreça del Worker", 'la contrasenya del Worker']);
    expect(missingWorkerFields({ ...DEFAULT_SETTINGS, workerUrl: 'a.workers.dev' })).toEqual(['la contrasenya del Worker']);
    expect(isWorkerConfigured({ ...DEFAULT_SETTINGS, workerUrl: 'a.workers.dev', workerToken: 'x' })).toBe(true);
    expect(isWorkerConfigured(DEFAULT_SETTINGS)).toBe(false);
    expect(isWorkerConfigured({ ...DEFAULT_SETTINGS, workerUrl: 'https://a.b.workers.dev', workerToken: 'x' })).toBe(true);
  });
});
