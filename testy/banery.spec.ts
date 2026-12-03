/**
 * Banery działów (frontend v5, część 5): gwiazdozbiór Heweliusza z obiektami matematycznymi, przy
 * obiektach ich nazwy, w rogu nazwa gwiazdozbioru; Panel uczestnika – Trójkąt Mniejszy, strony
 * tekstowe – Lutnia bez obiektów. Telefon: baner niski, bez ścieżki i podpisów, mały gwiazdozbiór.
 */
import { devices, expect, test } from '@playwright/test';

const PC = '.baner-dzialu__niebo:not(.baner-dzialu__niebo--tel)';

test.describe('komputer', () => {
  const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];
  test.use({ ...komputer, viewport: { width: 1440, height: 900 } });

  for (const [adres, gw, obiekty] of [
    ['program/', 'Jaszczurka · gwiazdozbiór Heweliusza', 4],
    ['panel/', 'Trójkąt Mniejszy · dawny gwiazdozbiór Heweliusza', 3],
    ['en/uczestnicy/', 'Ryś · constellation of Hevelius', 4],
    ['polityka-prywatnosci/', 'Lutnia', 0],
  ] as const) {
    test(`${adres}: ${gw}`, async ({ page }) => {
      await page.goto(adres);
      const niebo = page.locator(PC);
      await expect(niebo).toHaveAttribute('aria-hidden', 'true');
      await expect(niebo.locator('.ban-gw')).toHaveText(gw);
      await expect(niebo.locator('.ban-et')).toHaveCount(obiekty);
      await expect(niebo.locator('.ob')).toHaveCount(obiekty);
      await expect(page.locator('.baner-dzialu__niebo--tel')).toBeHidden();
      // Gwiazdozbiór (obiekty i podpisy) stoi pod paskiem.
      const dolPaska = await page.locator('.pasek').evaluate((el) => el.getBoundingClientRect().bottom);
      const gora = await niebo.evaluate((svg) => Math.min(...[...svg.querySelectorAll('.ob, .ban-et, .ban-gw')].map((el) => el.getBoundingClientRect().top)));
      expect(gora).toBeGreaterThan(dolPaska);
    });
  }

  test('kafelki nie zasłaniają gwiazdozbioru', async ({ page }) => {
    await page.goto('pobyt/');
    const goraKafelkow = await page.locator('.kafelki-dzialu').evaluate((el) => el.getBoundingClientRect().top);
    const dol = await page.locator(PC).evaluate((svg) => Math.max(...[...svg.querySelectorAll('.ob, .ban-et, .ban-gw')].map((el) => el.getBoundingClientRect().bottom)));
    expect(dol).toBeLessThanOrEqual(goraKafelkow);
  });
});

test('telefon: baner niski, bez ścieżki i podpisów', async ({ page }) => {
  await page.goto('rejestracja/');
  expect((await page.locator('.baner-dzialu').boundingBox())!.height).toBeLessThan(200);
  await expect(page.locator('.okruszki')).toBeHidden();
  await expect(page.locator('.baner-dzialu__niebo--tel')).toBeVisible();
  await expect(page.locator('.ban-et').first()).toBeHidden();
  // Tytuł kończy się przed pasem gwiazdozbioru (96 px przy prawej krawędzi).
  const h1 = (await page.locator('.baner-dzialu h1').boundingBox())!;
  const tel = (await page.locator('.baner-dzialu__niebo--tel').boundingBox())!;
  expect(h1.x + h1.width).toBeLessThanOrEqual(tel.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
