import { expect, type Page } from '@playwright/test';

/** Open Settings, and one of its pages ("Features & plugins", "Appearance"…) if given. */
export async function openSettings(page: Page, category?: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Settings' })
    .click();
  if (!category) return;
  const link = page
    .getByRole('navigation', { name: 'Settings pages' })
    .getByRole('link', { name: category });
  await link.click();
  // Until the page has changed, the previous one is still there, and may have a field of the same name.
  await expect(link).toHaveAttribute('aria-current', 'page');
}
