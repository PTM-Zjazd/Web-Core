/**
 * Abstrakty i prelegenci na telefonie (frontend v5, część 7, plansza AbstraktyA): filtry w jednym
 * przewijanym rzędzie z liczbami, wiersz rozwija osobę w miejscu (akordeon, jedna naraz), adres
 * #os-… otwiera tę osobę. Komputer bez zmian – lista z kartą z prawej.
 */
import { devices, expect, test } from '@playwright/test';

test('telefon: filtry w jednym rzędzie, akordeon, licznik', async ({ page }) => {
  await page.goto('program/abstrakty/');
  await expect(page.locator('.b-karty')).toBeHidden();
  await expect(page.locator('.b-os').first()).toBeHidden();

  // Filtry: jeden rząd wysokości 32 px, przewijany w poziomie.
  const filtry = page.locator('.b-filtry');
  const chipy = filtry.locator('.chip:visible');
  const wys = await chipy.evaluateAll((el) => el.map((c) => [Math.round(c.getBoundingClientRect().top), Math.round(c.getBoundingClientRect().height)]));
  expect(new Set(wys.map(([g]) => g)).size).toBe(1);
  expect(wys.every(([, h]) => h === 32)).toBe(true);
  expect(await filtry.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const wszystkie = page.locator('.b-wszystkie');
  await expect(wszystkie).toHaveAttribute('aria-pressed', 'true');
  const licznik = page.locator('[data-licznik-tel]');
  await expect(licznik).toHaveText(/^\d+ prelegent(a|ów)? · \d+ wystąpie(nie|nia|ń) · dotknij osoby, by rozwinąć$/);

  // Akordeon: otwarta jedna osoba naraz.
  const wiersze = page.locator('.bm-os');
  await wiersze.nth(0).click();
  await expect(wiersze.nth(0)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.bm-szcz:visible')).toHaveCount(1);
  const id = await page.locator('.b-lista li').nth(1).getAttribute('data-os');
  await wiersze.nth(1).click();
  await expect(wiersze.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(wiersze.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.bm-szcz:visible')).toHaveCount(1);
  await expect(page).toHaveURL(new RegExp(`#os-${id}$`));
  const szcz = page.locator(`#bm-${id}`);
  await expect(szcz.getByRole('link', { name: 'W programie' }).first()).toBeVisible();
  await expect(szcz.getByRole('button', { name: /Mój plan/ }).first()).toBeVisible();
  await wiersze.nth(1).click();
  await expect(page.locator('.bm-szcz:visible')).toHaveCount(0);
  await expect(page).not.toHaveURL(/#os-/);

  // Filtr typu: licznik i „Wszystkie” odznaczone.
  await filtry.locator('[data-filtr-typ="plen"]').click();
  await expect(wszystkie).toHaveAttribute('aria-pressed', 'false');
  await expect(licznik).not.toHaveText(/^200 /);
  await wszystkie.click();
  await expect(wszystkie).toHaveAttribute('aria-pressed', 'true');
});

test('telefon: adres #os-… otwiera tę osobę', async ({ page }) => {
  await page.goto('program/abstrakty/');
  const li = page.locator('.b-lista li').nth(12);
  const id = await li.getAttribute('data-os');
  await page.goto(`program/abstrakty/#os-${id}`);
  await page.reload();
  await expect(li.locator('.bm-os')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`#bm-${id}`)).toBeVisible();
  await expect(page.locator(`#bm-${id}`)).toBeInViewport();
});

test.describe('komputer', () => {
  const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];
  test.use({ ...komputer, viewport: { width: 1440, height: 900 } });

  test('bez zmian: lista z kartą, bez wierszy akordeonu', async ({ page }) => {
    await page.goto('program/abstrakty/');
    await expect(page.locator('.b-karta.wybrany')).toBeVisible();
    await expect(page.locator('.bm-os').first()).toBeHidden();
    await expect(page.locator('.b-wszystkie')).toBeHidden();
    await expect(page.locator('[data-licznik-tel]')).toBeHidden();
    await expect(page.locator('.b-licznik')).toBeVisible();
    await expect(page.locator('.b-filtry [data-filtr-typ="plen"]')).toHaveAccessibleName('Wykłady plenarne');
  });
});
