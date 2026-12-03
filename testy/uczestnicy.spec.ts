/**
 * Uczestnicy (frontend v5, część 8): kafelki z okrągłymi jasnymi inicjałami – koło 36 px, tło
 * --pole-1 działu (#d5dff5), litery #192541; kafelek zwarty (padding 10/12, ramka 1 px).
 */
import { expect, test } from '@playwright/test';

test('okrągłe jasne inicjały w zwartym kafelku', async ({ page }) => {
  await page.goto('uczestnicy/');
  const inic = page.locator('.k-kafel .inic').first();
  await expect(inic).toHaveText(/^\p{Lu}{2}$/u);
  await expect(inic).toHaveCSS('width', '36px');
  await expect(inic).toHaveCSS('height', '36px');
  await expect(inic).toHaveCSS('border-radius', '50%');
  await expect(inic).toHaveCSS('background-color', 'rgb(213, 223, 245)');
  await expect(inic).toHaveCSS('color', 'rgb(25, 37, 65)');
  await expect(inic).toHaveCSS('font-size', '13px');
  const kafel = page.locator('.k-kafel').first();
  await expect(kafel).toHaveCSS('padding', '10px 12px');
  await expect(kafel).toHaveCSS('border-top-width', '1px');
});
