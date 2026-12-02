/**
 * Wersja angielska: /en/… to lustro polskich adresów, przełącznik w pasku prowadzi na tę samą stronę
 * w drugim języku, <html lang> i <link hreflang> ustawione, komunikaty formularza po angielsku
 * (formularz wysyła jezyk = data-jezyk; zapisu zgłoszeń front jeszcze nie ma).
 */
import { expect, test } from '@playwright/test';

test('przełącznik PL ↔ EN prowadzi na tę samą stronę', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('program/sesje/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en\/program\/sesje\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', /\/program\/sesje\/$/);

  const przelacznik = page.locator('.pasek__en');
  await expect(przelacznik).toHaveAccessibleName('English version');
  await przelacznik.click();
  await expect(page).toHaveURL(/\/en\/program\/sesje\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveAttribute('href', /\/program\/sesje\/$/);
  await expect(page.getByRole('link', { name: 'Programme', exact: true }).first()).toHaveAttribute('href', /\/en\/program\/$/);

  await expect(przelacznik).toHaveAccessibleName('Wersja polska');
  await przelacznik.click();
  await expect(page).toHaveURL(/\/program\/sesje\/$/);
  await expect(page).not.toHaveURL(/\/en\//);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
});

test('formularz po angielsku: komunikaty EN, dalej strona kodu po angielsku', async ({ page }) => {
  await page.goto('en/rejestracja/formularz/');
  await page.getByRole('button', { name: 'Send confirmation code' }).click();
  await expect(page.getByLabel('First name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#rf-kat-blad')).toHaveText('This field is required.');

  await page.getByLabel('First name').fill('Uczestnik');
  await page.getByLabel('Last name').fill('testowy 1');
  await page.getByLabel('E-mail address').fill('zly-adres');
  await page.getByRole('button', { name: 'Send confirmation code' }).click();
  await expect(page.locator('#rf-em-blad')).toHaveText('Invalid e-mail address.');

  await page.getByLabel('E-mail address').fill('uczestnik1@example.org');
  await page.locator('input[name="kategoria"][value="I"]').check();
  await page.getByRole('button', { name: 'Send confirmation code' }).click();
  await expect(page).toHaveURL(/\/en\/rejestracja\/kod\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
