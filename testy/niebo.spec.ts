/**
 * Mapa nieba na stronie głównej (frontend v5): najechanie na gwiazdozbiór działu i na pozycję menu,
 * klik w gwiazdozbiór, fokus z klawiatury, zatrzymanie obrotu. Komputer (mysz, 1440 px); obrót
 * wyłączony (reducedMotion), żeby elementy mapy stały w miejscu – poza testem zatrzymania obrotu.
 */
import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

test('najechanie na pozycję menu wyróżnia gwiazdozbiór działu', async ({ page }) => {
  await page.goto('');
  const mapa = page.locator('[data-niebo]');
  await expect(page.locator('.pasek__menu a[data-dzial-niebo=""]')).toHaveCount(0); // „Strona główna” ukryta na głównej
  await page.locator('.pasek__menu a[data-dzial-niebo="program"]').hover();
  await expect(mapa).toHaveClass(/jest-wyroz/);
  await expect(page.locator('.gwz--dzial[data-dzial-niebo="program"]')).toHaveClass(/wyroz/);
  await expect(page.locator('.podpis--dzial[data-dzial-niebo="program"] .dz-cel').first()).toBeVisible();
  await expect(page.locator('.podpis--dzial[data-dzial-niebo="program"] .dz-nazwa')).toBeHidden();
  await expect(page.locator('.gwz--dzial[data-dzial-niebo="pobyt"]')).not.toHaveClass(/wyroz/);
  await page.mouse.move(5, 700);
  await expect(mapa).not.toHaveClass(/jest-wyroz/);
});

test('najechanie na gwiazdozbiór podkreśla dział w menu, klik prowadzi do działu', async ({ page }) => {
  await page.goto('');
  await page.locator('.gwz--dzial[data-dzial-niebo="rejestracja"] .gwz__traf-k circle').first().hover({ force: true });
  await expect(page.locator('.pasek__menu a[data-dzial-niebo="rejestracja"]')).toHaveClass(/wyroz/);
  await page.mouse.move(5, 700);
  await expect(page.locator('.pasek__menu a[data-dzial-niebo="rejestracja"]')).not.toHaveClass(/wyroz/);

  // Panel uczestnika: Trójkąt Mniejszy.
  await page.locator('.gwz--dzial[data-dzial-niebo="panel"] .gwz__traf-k circle').first().hover({ force: true });
  await expect(page.locator('.pasek__panel')).toHaveClass(/wyroz/);

  await page.locator('a.gwz-odn', { has: page.locator('[data-dzial-niebo="program"]') }).click({ force: true });
  await expect(page).toHaveURL(/\/program\/$/);
});

test('fokus z klawiatury na gwiazdozbiorze daje to samo co najechanie', async ({ page }) => {
  await page.goto('en/');
  const odnosnik = page.locator('a.gwz-odn', { has: page.locator('[data-dzial-niebo="o-forum"]') });
  await expect(odnosnik).toHaveAttribute('aria-label', 'About – constellation Sekstant');
  await odnosnik.focus();
  await expect(page.locator('[data-niebo]')).toHaveClass(/jest-wyroz/);
  await expect(page.locator('.podpis--dzial[data-dzial-niebo="o-forum"] .dz-cel').first()).toHaveText('About →');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/o-forum\/$/);
});

test.describe('z ruchem', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('obrót staje przy najechaniu i rusza po zjechaniu', async ({ page }) => {
    await page.goto('');
    const stan = () =>
      page.evaluate(() => [
        ...new Set(
          document
            .getAnimations()
            .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith('niebo-'))
            .map((a) => a.playState),
        ),
      ]);
    await expect.poll(stan).toEqual(['running']);
    await page.locator('.pasek__menu a[data-dzial-niebo="uczestnicy"]').hover();
    await expect.poll(stan).toEqual(['paused']);
    await page.mouse.move(5, 700);
    await expect.poll(stan).toEqual(['running']);
  });
});
