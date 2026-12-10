import { expect, test, type Page } from '@playwright/test';
import { installTauri, sentCommands, startPlayback } from './mock-tauri';

const seeks = async (page: Page): Promise<number[]> =>
  (await sentCommands(page)).flatMap((c) => (c['type'] === 'seek' ? [Number(c['seconds'])] : []));

/** Drags along the wave and releases; the song is 200 seconds long. */
async function dragToThreeQuarters(page: Page): Promise<void> {
  const bar = page.locator('footer [data-slider-root]').first();
  const slider = page.locator('footer').getByRole('slider', { name: 'Seek' });
  await expect(bar).toHaveAttribute('data-wave', 'moving');
  const box = await bar.boundingBox();
  if (!box) throw new Error('no seek bar');
  // A finger needs something to hit.
  expect(box.height).toBeGreaterThanOrEqual(28);
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.25, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, y, { steps: 8 });
  // Held: the wave lies flat, the time follows, and nothing has been sent yet.
  await expect(bar).toHaveAttribute('data-wave', 'flat');
  await expect(bar.getByText(/^2:(2|3)\d \/ 3:20$/u)).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuetext', /^2:(2|3)\d$/u);
  expect(await seeks(page)).toEqual([]);
  await page.mouse.up();
  const sent = await seeks(page);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toBeGreaterThan(140);
  expect(sent[0]).toBeLessThan(160);
}

test.beforeEach(async ({ page }) => {
  await installTauri(page);
  await page.goto('/');
  await startPlayback(page, { positionS: 10 });
});

test('the wave lies flat while the song is paused', async ({ page }) => {
  const bar = page.locator('footer [data-slider-root]').first();
  await expect(bar).toHaveAttribute('data-wave', 'moving');
  await startPlayback(page, { positionS: 10, playing: false });
  await expect(bar).toHaveAttribute('data-wave', 'flat');
});

test('dragging the wave in the dock seeks on release', async ({ page }) => {
  await dragToThreeQuarters(page);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('the bottom edge of the mini player seeks', async ({ page }) => {
    await dragToThreeQuarters(page);
  });
});
