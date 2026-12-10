import { expect, test } from '@playwright/test';
import { TRACK, installTauri, startPlayback } from './mock-tauri';
import { openSettings } from './settings-nav';

test('lyrics and song info are fetched as a song starts, before anything is opened', async ({
  page,
}) => {
  const asked: string[] = [];
  await installTauri(page, {
    http: (url) => {
      asked.push(url);
      return url.includes('lrclib.net') ? { status: 404, body: {} } : { status: 200, body: {} };
    },
  });
  await page.goto('/');
  await openSettings(page, 'Plugins');
  for (const name of ['LRCLIB lyrics', 'MusicBrainz'])
    await page.getByRole('switch', { name: `Enable ${name}` }).check();
  await page.getByRole('link', { name: 'Home' }).first().click();
  await startPlayback(page, { positionS: 2, track: TRACK });

  for (const host of ['lrclib.net', 'musicbrainz.org'])
    await expect.poll(() => asked.some((u) => u.includes(host)), { timeout: 15_000 }).toBe(true);
  await expect(page.getByRole('region', { name: /now playing/iu })).toHaveCount(0);
});
