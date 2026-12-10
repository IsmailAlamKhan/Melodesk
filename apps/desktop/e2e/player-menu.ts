import type { Locator, Page } from '@playwright/test';

/** Opens the dock's "⋯" menu, where volume, video and the feature buttons are. */
export async function openPlayerMenu(page: Page): Promise<Locator> {
  await page.locator('footer').getByRole('button', { name: 'Player menu' }).click();
  return page.getByRole('dialog', { name: 'Player menu' });
}
