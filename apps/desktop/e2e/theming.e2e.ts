import { expect, test, type Page } from '@playwright/test';
import { emit, installTauri, TRACK, type MockOptions } from './mock-tauri';
import { openSettings } from './settings-nav';

const primary = (page: Page): Promise<string> =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim(),
  );

async function openAppearance(page: Page, options: MockOptions = {}): Promise<void> {
  await installTauri(page, options);
  await page.goto('/');
  await emit(page, { type: 'ready', bridgeVersion: '0.1.0', protocolVersion: 1, loggedIn: true });
  await emit(page, {
    type: 'track',
    track: { ...TRACK, artworkUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hq720.jpg' },
  });
  await openSettings(page, 'Appearance');
  await expect(page.getByRole('heading', { name: 'Appearance' })).toBeVisible();
}

/** Clicking a choice must change the app's primary colour. */
async function expectColourChange(page: Page, action: () => Promise<void>): Promise<void> {
  const before = await primary(page);
  await action();
  await expect.poll(() => primary(page)).not.toBe(before);
}

test('colours come from the playing cover, and another of its colours can be chosen', async ({
  page,
}) => {
  await openAppearance(page);
  const covers = page.getByRole('radiogroup', { name: 'Cover colors' }).getByRole('radio');
  await expect(covers.first()).toBeChecked();
  expect(await covers.count()).toBeGreaterThan(1);
  await expectColourChange(page, () => covers.nth(1).click());
  await expect(covers.nth(1)).toBeChecked();
});

test('a picked colour, a style and a mode each change the scheme', async ({ page }) => {
  await openAppearance(page);
  await expectColourChange(page, () => page.getByRole('radio', { name: 'Pick' }).click());
  await expectColourChange(page, () => page.getByRole('radio', { name: 'Green' }).click());
  await expectColourChange(page, () => page.getByRole('radio', { name: 'Tonal spot' }).click());
  await expectColourChange(page, () =>
    page.getByRole('radio', { name: 'Light', exact: true }).click(),
  );
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('the system colour is offered when there is one, and used', async ({ page }) => {
  await openAppearance(page, { systemAccent: '#f7821b' });
  await expectColourChange(page, () => page.getByRole('radio', { name: 'System' }).click());
  // The wording names where the colour is set, which differs by system.
  await expect(page.getByText(/^The accent color (chosen in|of your desktop)/u)).toBeVisible();
});

test('without a system colour the choice is not offered, and it says why', async ({ page }) => {
  await openAppearance(page);
  await expect(page.getByRole('radio', { name: 'System' })).toHaveCount(0);
  await expect(page.getByText('does not report an accent color')).toBeVisible();
});

test('reduce effects is remembered on the page', async ({ page }) => {
  await openAppearance(page);
  const reduce = page.getByRole('switch', { name: 'Reduce effects' });
  const was = await reduce.isChecked();
  await reduce.setChecked(!was);
  await expect(page.locator('html')).toHaveAttribute('data-effects', was ? 'full' : 'reduced');
});
