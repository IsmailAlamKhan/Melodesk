import { expect, test, type Page } from '@playwright/test';
import { TRACK, installTauri, startPlayback } from './mock-tauri';

const ART = 'https://i.ytimg.com/vi/sample/hq720.jpg';

async function openNowPlaying(page: Page, appearance?: Record<string, unknown>): Promise<void> {
  if (appearance)
    await page.addInitScript((value) => {
      localStorage.setItem('melodesk.appearance', JSON.stringify(value));
    }, appearance);
  await installTauri(page);
  await page.goto('/');
  await startPlayback(page, { positionS: 30, track: { ...TRACK, artworkUrl: ART } });
  await page.getByRole('button', { name: 'Open now playing' }).click();
  await expect(page.getByRole('region', { name: /now playing/iu })).toBeVisible();
}

/** How many elements blur what is behind them, and which of the moving things have an animation. */
const effects = (page: Page): Promise<{ blurred: number; animated: string[] }> =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll('*')];
    return {
      blurred: all.filter((el) => getComputedStyle(el).backdropFilter !== 'none').length,
      animated: ['.app-backdrop > span', '.np-spin', '.wave-run'].filter((selector) =>
        [...document.querySelectorAll(selector)].some(
          (el) =>
            getComputedStyle(el).animationName !== 'none' &&
            (el as HTMLElement).offsetParent !== null,
        ),
      ),
    };
  });

test('the glass blurs, and the cover and the wave move while a song plays', async ({ page }) => {
  await openNowPlaying(page, { reduceEffects: false });
  const { blurred } = await effects(page);
  expect(blurred).toBeGreaterThan(0);
  await expect(page.locator('footer .wave-run')).toHaveCSS('animation-play-state', 'running');
});

test('Reduce effects leaves no blur anywhere', async ({ page }) => {
  await openNowPlaying(page, { reduceEffects: true });
  expect((await effects(page)).blurred).toBe(0);
});

test('Reduce motion stops the backdrop, the cover and the wave', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openNowPlaying(page);
  expect((await effects(page)).animated).toEqual([]);
  await expect(page.locator('footer .wave-amp')).toBeHidden();
});

test('headings use the bundled Roboto Flex', async ({ page }) => {
  const fontRequests: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'font') fontRequests.push(new URL(r.url()).host);
  });
  await openNowPlaying(page);
  const heading = page.getByRole('region', { name: /now playing/iu }).getByRole('heading');
  await expect(heading).toHaveCSS('font-family', /^"?Roboto Flex/u);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check("800 24px 'Roboto Flex'")))
    .toBe(true);
  // It comes from the app itself, not from a font server.
  expect(fontRequests.length).toBeGreaterThan(0);
  expect([...new Set(fontRequests)]).toEqual(['melodesk.test']);
});
