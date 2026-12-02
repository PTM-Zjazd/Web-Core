/**
 * Tryb ciemny „Granat nocny”: domyślnie według prefers-color-scheme, przełącznik w pasku nadpisuje
 * ustawienie systemu i zapamiętuje wybór (localStorage), motyw ustawia public/tryb.js przed malowaniem.
 */
import { expect, test, type Page } from '@playwright/test';

const tloStrony = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const CIEMNE = 'rgb(11, 22, 40)'; // #0B1628
const JASNE = 'rgb(255, 255, 255)';

test('system ciemny: ciemna strona, przełącznik zapisuje jasny', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('program/');
  await expect(page.locator('html')).not.toHaveAttribute('data-motyw', /./);
  expect(await tloStrony(page)).toBe(CIEMNE);
  const przelacznik = page.locator('[data-tryb]');
  await expect(przelacznik).toHaveAttribute('aria-pressed', 'true');

  await przelacznik.click();
  await expect(page.locator('html')).toHaveAttribute('data-motyw', 'jasny');
  await expect(przelacznik).toHaveAttribute('aria-pressed', 'false');
  expect(await tloStrony(page)).toBe(JASNE);

  // Wybór zostaje po przeładowaniu i na innych stronach.
  await page.goto('rejestracja/');
  await expect(page.locator('html')).toHaveAttribute('data-motyw', 'jasny');
  expect(await tloStrony(page)).toBe(JASNE);
});

test('system jasny: przełącznik włącza ciemny, akcent działu w menu', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1280, height: 800 }); // menu działów widoczne w pasku
  await page.goto('program/');
  expect(await tloStrony(page)).toBe(JASNE);
  await page.locator('[data-tryb]').click();
  await expect(page.locator('html')).toHaveAttribute('data-motyw', 'ciemny');
  expect(await tloStrony(page)).toBe(CIEMNE);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motyw', 'ciemny');
  // Bieżący dział w menu: napis w akcencie Programu (#7FD3DD).
  await expect(page.locator('.pasek__menu a[aria-current="page"]')).toHaveCSS('color', 'rgb(127, 211, 221)');
});
