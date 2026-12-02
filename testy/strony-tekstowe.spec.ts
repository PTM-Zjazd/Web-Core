/**
 * Strony tekstowe ze stopki (CMS: Web-Tresci/strony-tekstowe): stopka prowadzi do trzech stron,
 * spis treści prowadzi do sekcji, na komputerze jest przyklejony, na telefonie stoi nad treścią.
 */
import { expect, test } from '@playwright/test';

test('stopka: polityka prywatności, deklaracja dostępności, o stronie (PL i EN)', async ({ page }) => {
  await page.goto('');
  const stopka = page.locator('footer');
  for (const [nazwa, adres] of [
    ['Polityka prywatności', /\/polityka-prywatnosci\/$/],
    ['Deklaracja dostępności', /\/deklaracja-dostepnosci\/$/],
    ['O stronie', /\/o-stronie\/$/],
  ] as const) {
    await expect(stopka.getByRole('link', { name: nazwa })).toHaveAttribute('href', adres);
  }
  await page.goto('en/');
  await expect(page.locator('footer').getByRole('link', { name: 'About this site' })).toHaveAttribute('href', /\/en\/o-stronie\/$/);
});

test('spis treści: przyklejony na komputerze, prowadzi do sekcji', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('polityka-prywatnosci/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Polityka prywatności');
  const spis = page.getByRole('navigation', { name: 'Na tej stronie' });
  await expect(spis).toHaveCSS('position', 'sticky');
  await expect(spis).toContainText('Ostatnia zmiana:');

  await spis.getByRole('link', { name: 'Twoje prawa' }).click();
  await expect(page).toHaveURL(/#prawa$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Twoje prawa' })).toBeInViewport();
  await expect(spis).toBeInViewport();
});

test('telefon: spis treści nad treścią, wersja angielska', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('en/deklaracja-dostepnosci/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility statement');
  const spis = page.getByRole('navigation', { name: 'On this page' });
  await expect(spis).toHaveCSS('position', 'static');
  const dolSpisu = await spis.evaluate((e) => e.getBoundingClientRect().bottom);
  const pierwszaSekcja = await page.locator('.tx-sek').first().evaluate((e) => e.getBoundingClientRect().top);
  expect(dolSpisu).toBeLessThan(pierwszaSekcja);
  await expect(page.getByRole('link', { name: 'Venue', exact: true })).toHaveAttribute('href', /\/en\/pobyt\/miejsce\/$/);
});
