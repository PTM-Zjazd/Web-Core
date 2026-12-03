/**
 * Pasek (frontend v5, część 1): tło na całą szerokość, a loga, menu i przyciski w kontenerze 1440 px
 * z marginesem okładki – loga zaczynają się w linii z tytułem okładki, prawa krawędź jest symetryczna.
 */
import { devices, expect, test } from '@playwright/test';

test.describe('komputer', () => {
  const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];
  test.use({ ...komputer });

  for (const szerokosc of [1024, 1440, 2400]) {
    test(`${szerokosc} px: loga w linii z tytułem okładki`, async ({ page }) => {
      await page.setViewportSize({ width: szerokosc, height: 900 });
      await page.goto('');
      const pasek = (await page.locator('.pasek').boundingBox())!;
      expect(pasek.x).toBe(0);
      expect(pasek.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));
      const logo = (await page.locator('.pasek__znak--ug').boundingBox())!;
      const tytul = (await page.locator('.okl h1').boundingBox())!;
      expect(Math.abs(logo.x - tytul.x)).toBeLessThanOrEqual(1);
      // Ostatni element paska kończy się w tej samej odległości od prawej krawędzi.
      const prawy = await page.locator('.pasek__wnetrze').evaluate((el) => {
        const r = [...el.children].filter((e) => getComputedStyle(e).display !== 'none').at(-1)!.getBoundingClientRect().right;
        return document.documentElement.clientWidth - r;
      });
      expect(Math.abs(prawy - logo.x)).toBeLessThanOrEqual(1);
      if (szerokosc > 1440) expect(logo.x).toBeCloseTo((szerokosc - 1440) / 2 + 72, 0);
    });
  }
});
