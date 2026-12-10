import { expect, test, type Page } from '@playwright/test';
import { TRACK, installTauri, sentCommands, startPlayback } from './mock-tauri';

test.use({ viewport: { width: 375, height: 812 } });

const ART = 'https://i.ytimg.com/vi/sample/hq720.jpg';

const types = async (page: Page): Promise<unknown[]> =>
  (await sentCommands(page)).map((c) => c['type']);

/** Drags the mini player's title sideways by `dx` pixels. */
async function swipe(page: Page, dx: number): Promise<void> {
  const title = page.locator('footer .marquee').first();
  const box = await title.boundingBox();
  if (!box) throw new Error('no title');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 10 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await installTauri(page);
  await page.goto('/');
  await startPlayback(page, { positionS: 12, track: { ...TRACK, artworkUrl: ART } });
});

test('swiping the mini player skips, without opening Now Playing', async ({ page }) => {
  await swipe(page, -150);
  await expect.poll(() => types(page)).toContain('next');
  await swipe(page, 150);
  await expect.poll(() => types(page)).toContain('previous');
  await expect(page.getByRole('region', { name: /now playing/iu })).toHaveCount(0);
});

test('Now Playing has the transport in a card of its own', async ({ page }) => {
  await page.getByRole('button', { name: 'Open now playing' }).click();
  const view = page.getByRole('region', { name: /now playing/iu });
  for (const name of ['Shuffle', 'Previous', 'Pause', 'Next', 'Repeat', 'Queue'])
    await expect(view.getByRole('button', { name, exact: true })).toBeInViewport();
  await expect(view.getByRole('slider', { name: 'Seek' })).toBeVisible();
  // The lyrics keep the same controls under them.
  await view.getByRole('tab', { name: 'Lyrics' }).click();
  await expect(view.getByRole('button', { name: 'Pause' })).toBeInViewport();
  await view.getByRole('button', { name: 'Queue', exact: true }).click();
  await expect(view.getByRole('tab', { name: 'Queue' })).toHaveAttribute('aria-selected', 'true');
});
