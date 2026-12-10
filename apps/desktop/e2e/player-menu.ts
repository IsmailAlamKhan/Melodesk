import type { Locator, Page } from '@playwright/test';

/** Opens the dock's "⋯" menu, where volume, video and the feature buttons are. */
export async function openPlayerMenu(page: Page): Promise<Locator> {
  await page.locator('footer').getByRole('button', { name: 'Player menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Player menu' });
  // It grows into place; measuring a control before it has stopped would miss.
  await menu.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return menu;
}
