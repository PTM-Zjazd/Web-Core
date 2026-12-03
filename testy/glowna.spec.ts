/**
 * Strona główna pod okładką (frontend v5, plansze GlownaPC i GlownaMobile): „Więcej o Forum”,
 * karta najbliższego terminu na osi „Ważnych dat”, prelegenci z dziedziną (komputer) i skrócony
 * link „Wszyscy” (telefon).
 */
import { devices, expect, test } from '@playwright/test';

test('telefon: najbliższy termin z przyciskiem, „Wszyscy”, bez dziedzin', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('link', { name: 'Więcej o Forum' })).toHaveAttribute('href', /\/o-forum\/$/);
  const karta = page.locator('.os-dat__t--najbl');
  await expect(karta).toHaveCount(1);
  await expect(karta.locator('.os-dat__et')).toHaveText(/^Najbliższy termin · (za \d+ dni|jutro|dziś|trwa)$/);
  await expect(page.locator('.os-dat__akcja')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Wszyscy – wykłady plenarne' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Wszystkie wykłady plenarne' })).toBeHidden();
  await expect(page.locator('.prel__dz').first()).toBeHidden();
});

test.describe('komputer', () => {
  const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];
  test.use({ ...komputer, viewport: { width: 1440, height: 900 } });

  test('dziedzina pod portretem, pełny link do wykładów plenarnych', async ({ page }) => {
    await page.goto('en/');
    await expect(page.locator('.prel__dz').first()).toHaveText('Analysis');
    await expect(page.getByRole('link', { name: 'All plenary lectures' })).toHaveAttribute('href', /\/en\/program\/plenarne\/$/);
    await expect(page.locator('.os-dat__t--najbl .os-dat__et')).toHaveText(/^Next deadline · (in \d+ days|tomorrow|today|now on)$/);
  });
});
