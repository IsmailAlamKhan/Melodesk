import { expect, test } from '@playwright/test';
import { TRACK, emit, installTauri, sentCommands, startPlayback } from './mock-tauri';

/*
 * The logged-out home fixture has only playlists. The artist fixture has the kinds a signed-in home
 * has (songs, albums, artists), so it stands in for one here.
 */
test.beforeEach(async ({ page }) => {
  await installTauri(page, { home: 'browse-artist' });
  await page.goto('/');
  await emit(page, { type: 'ready', bridgeVersion: '0.1.0', protocolVersion: 1, loggedIn: true });
});

test('home greets you and puts songs, albums and artists in tiles at the top', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Good /u);
  const picks = page.getByRole('region', { name: 'Top songs' });
  await expect(picks).toBeVisible();
  for (const name of ['Albums', 'Fans might also like'])
    await expect(page.getByRole('region', { name })).toBeVisible();
  // Each shelf appears once: in its tile, not again in the feed under it.
  await expect(page.getByRole('region', { name: 'Albums' })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Singles & EPs' })).toBeVisible();
});

test('a quick pick plays, and lights up while it is the current song', async ({ page }) => {
  const first = page.getByRole('region', { name: 'Top songs' }).getByRole('button').first();
  await first.click();
  await expect
    .poll(async () => (await sentCommands(page)).some((c) => c['type'] === 'endpoint'))
    .toBe(true);
  const sent = (await sentCommands(page)).find((c) => c['type'] === 'endpoint');
  const videoId = (sent?.['endpoint'] as { watchEndpoint: { videoId: string } }).watchEndpoint
    .videoId;
  await startPlayback(page, { track: { ...TRACK, videoId } });
  await expect(first.locator('span[style*="--b0"]').first()).toBeVisible();
});
