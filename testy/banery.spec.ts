/**
 * Banery działów (frontend v5, część 5): gwiazdozbiór Heweliusza z obiektami matematycznymi, przy
 * obiektach ich nazwy, w rogu nazwa gwiazdozbioru; Panel uczestnika – Trójkąt Mniejszy, strony
 * tekstowe – Lutnia bez obiektów. Zdjęcie na 64 % szerokości, gwiazdozbiór w kontenerze 1440 px
 * bez powiększania. Telefon: baner niski, bez ścieżki i podpisów, mały gwiazdozbiór.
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

  // Zdjęcie na 64 % szerokości, gwiazdozbiór w kontenerze 1440 px i bez powiększania: podpisy w banerze,
  // na ekranie 14 px (obiekty) i 13 px (nazwa gwiazdozbioru), bez nachodzenia na siebie i na tytuł.
  for (const szerokosc of [1440, 1920, 2560]) {
    test(`${szerokosc} px: zdjęcie od 36 %, podpisy w banerze, 14 i 13 px, bez nachodzenia`, async ({ page }) => {
      await page.setViewportSize({ width: szerokosc, height: 900 });
      for (const adres of ['program/abstrakty/', 'uczestnicy/', 'rejestracja/formularz/', 'pobyt/', 'o-forum/', 'panel/', 'en/program/abstrakty/', 'en/uczestnicy/', 'en/rejestracja/formularz/', 'en/pobyt/', 'en/o-forum/', 'en/panel/']) {
        await page.goto(adres);
        const r = await page.evaluate((PC) => {
          const ban = document.querySelector('.baner-dzialu')!.getBoundingClientRect();
          const foto = document.querySelector('.baner-dzialu__foto')!.getBoundingClientRect();
          const svg = document.querySelector<SVGSVGElement>(PC)!;
          const skala = svg.getScreenCTM()!.a;
          const zakres = document.createRange();
          zakres.selectNodeContents(document.querySelector('.baner-dzialu h1')!);
          const h1 = zakres.getBoundingClientRect();
          const et = [...svg.querySelectorAll('.ban-et')].map((e) => e.getBoundingClientRect());
          const gw = svg.querySelector('.ban-gw')!.getBoundingClientRect();
          const zachodzi = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          return {
            foto: (foto.left - ban.left) / ban.width,
            prawaSvg: Math.round(innerWidth - svg.getBoundingClientRect().right),
            skala,
            poza: [...et, gw].filter((e) => e.left < ban.left || e.right > ban.right || e.top < ban.top || e.bottom > ban.bottom).length,
            odstepGw: ban.right - gw.right,
            pxEt: [...new Set([...svg.querySelectorAll('.ban-et')].map((e) => parseFloat(getComputedStyle(e).fontSize) * skala))],
            pxGw: parseFloat(getComputedStyle(svg.querySelector('.ban-gw')!).fontSize) * skala,
            naSiebie: et.filter((a, i) => et.some((b, j) => j > i && zachodzi(a, b))).length,
            naTytul: [...et, gw].filter((e) => zachodzi(e, h1)).length,
          };
        }, PC);
        expect(r.foto, adres).toBeGreaterThanOrEqual(0.35);
        expect(r.foto, adres).toBeLessThanOrEqual(0.55);
        expect(r.prawaSvg, adres).toBe(Math.max(0, (szerokosc - 1440) / 2));
        expect(r.skala, adres).toBeLessThanOrEqual(1);
        expect(r.poza, adres).toBe(0);
        expect(r.odstepGw, adres).toBeGreaterThanOrEqual(16);
        expect(r.pxEt, adres).toEqual([14]);
        expect(r.pxGw, adres).toBe(13);
        expect(r.naSiebie, adres).toBe(0);
        expect(r.naTytul, adres).toBe(0);
      }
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
