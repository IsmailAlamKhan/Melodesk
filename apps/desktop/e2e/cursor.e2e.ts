import { expect, test, type Locator } from '@playwright/test';
import { emit, installTauri, startPlayback } from './mock-tauri';
import { openPlayerMenu } from './player-menu';

const cursorOf = (el: Locator): Promise<string> =>
  el.evaluate((node) => getComputedStyle(node).cursor);

test('clickable controls show a pointer, text fields an I-beam, disabled controls the arrow', async ({
  page,
}) => {
  await installTauri(page);
  await page.goto('/');
  await emit(page, { type: 'ready', bridgeVersion: '0.1.0', protocolVersion: 1, loggedIn: true });
  await expect(page.getByRole('heading', { name: 'Indian Music' })).toBeVisible();

  expect(await cursorOf(page.getByRole('button', { name: 'Back' }))).toBe('pointer');
  expect(
    await cursorOf(
      page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Library' }),
    ),
  ).toBe('pointer');
  expect(await cursorOf(page.getByRole('combobox'))).toBe('text');
  // Nothing is playing yet, so Now playing is disabled.
  const menu = await openPlayerMenu(page);
  expect(await cursorOf(menu.getByRole('button', { name: 'Now playing', exact: true }))).toBe(
    'default',
  );

  // The menu stays open while the song starts, so its volume slider can be read next.
  await startPlayback(page);
  expect(await cursorOf(page.locator('footer').getByRole('button', { name: 'Pause' }))).toBe(
    'pointer',
  );
  expect(await cursorOf(page.locator('footer [data-slider-root]').first())).toBe('pointer');
  expect(await cursorOf(menu.getByRole('slider', { name: 'Volume' }))).toBe('pointer');
});
