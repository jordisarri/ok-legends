// Playwright: la compilació d'un sol fitxer oberta des del disc, dirigida pel ganxo window.game
// (src/hook.ts). `npm run smoke` només executa la prova @boot.
import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const build = (query: string): string => `${pathToFileURL(resolve('dist-single/index.html')).href}?${query}`;

/** Obre el joc i recull tots els errors de la pàgina i de la consola. */
async function obre(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(build(query));
  // Fins que el joc instal·la el ganxo, window.game és el llenç: esperem el ganxo de debò.
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  return errors;
}

test('arrenca al títol sense errors @boot', async ({ page }) => {
  const errors = await obre(page, 'manual=1');
  await page.evaluate(() => window.game!.step(30));
  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  expect(errors).toEqual([]);
});

test('Enter comença el partit i el mateix partit amb la mateixa llavor es repeteix', async ({ page }) => {
  async function joc(): Promise<{ escena: string; punts: number[] }> {
    await obre(page, 'manual=1&seed=7');
    return page.evaluate(() => {
      const g = window.game!;
      g.step(30); g.press('Enter'); g.step(2); g.step(240);
      return { escena: g.scene, punts: (g.state as { score: number[] }).score };
    });
  }
  const a = await joc(), b = await joc();
  expect(a.escena).toBe('play');
  expect(b).toEqual(a);
});
