/**
 * Rejestracja i panel uczestnika – sam interfejs (frontend v4, bez API): formularz → kod → panel,
 * szkic formularza w przeglądarce, logowanie kodem („nowy…” = brak zgłoszenia), Mój referat z PDF.
 * Każdy test ma własny kontekst przeglądarki (własny localStorage i sessionStorage).
 * Dane wyłącznie testowe: „Uczestnik testowy N”, @example.org.
 */
import { expect, test, type Page } from '@playwright/test';

/** Najmniejszy PDF z podaną liczbą stron (wystarczy do sprawdzenia nagłówka i liczby stron). */
function pdf(strony: number): Buffer {
  const kids = Array.from({ length: strony }, (_, i) => `${3 + i} 0 R`).join(' ');
  const obiekty = Array.from({ length: strony }, (_, i) => `${3 + i} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj`);
  return Buffer.from(
    ['%PDF-1.4', '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', `2 0 obj << /Type /Pages /Kids [${kids}] /Count ${strony} >> endobj`, ...obiekty, '%%EOF'].join('\n'),
    'latin1',
  );
}

async function wypelnijFormularz(page: Page, email = 'uczestnik1@example.org'): Promise<void> {
  await page.goto('rejestracja/formularz/');
  await page.getByLabel('Imię').fill('Uczestnik');
  await page.getByLabel('Nazwisko').fill('testowy 1');
  await page.getByLabel('Adres e-mail').fill(email);
  await page.locator('input[name="kategoria"][value="I"]').check();
}

test('formularz: błędy pod polami, faktura, szkic i przejście do kodu', async ({ page }) => {
  await page.goto('rejestracja/formularz/');
  await page.getByRole('button', { name: 'Wyślij kod potwierdzający' }).click();
  await expect(page.locator('[data-podsumowanie]')).toBeVisible();
  await expect(page.getByLabel('Imię')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Imię')).toBeFocused();
  await expect(page.locator('#rf-kat-blad')).toHaveText('To pole jest wymagane.');

  // Faktura: pola nabywcy po zaznaczeniu i wymagane.
  await expect(page.getByLabel('Nabywca')).toBeHidden();
  await page.getByLabel('Potrzebuję faktury').check();
  await expect(page.getByLabel('Nabywca')).toBeVisible();

  await page.getByLabel('Imię').fill('Uczestnik');
  await page.getByLabel('Nazwisko').fill('testowy 1');
  await page.getByLabel('Adres e-mail').fill('zly-adres');
  await page.locator('input[name="kategoria"][value="II"]').check();
  await page.getByRole('button', { name: 'Wyślij kod potwierdzający' }).click();
  await expect(page.locator('#rf-em-blad')).toHaveText('Niepoprawny adres e-mail.');
  await expect(page.locator('#rf-fn-blad')).toHaveText('To pole jest wymagane.');

  // Szkic czeka w przeglądarce po przeładowaniu.
  await page.reload();
  await expect(page.getByLabel('Imię')).toHaveValue('Uczestnik');
  await expect(page.locator('input[name="kategoria"][value="II"]')).toBeChecked();
  await expect(page.getByLabel('Nabywca')).toBeVisible();

  await page.getByLabel('Potrzebuję faktury').uncheck();
  await page.getByLabel('Adres e-mail').fill('uczestnik1@example.org');
  await page.getByLabel('Data wyjazdu').fill('2027-08-01');
  await page.getByRole('button', { name: 'Wyślij kod potwierdzający' }).click();
  await expect(page.locator('#rf-wyj-blad')).toContainText('Wybierz dzień od');

  await page.getByLabel('Data wyjazdu').fill('2027-09-10');
  await page.getByRole('button', { name: 'Wyślij kod potwierdzający' }).click();
  await expect(page).toHaveURL(/rejestracja\/kod\/$/);
  await expect(page.locator('[data-kod-lead]')).toContainText('uczestnik1@example.org');
});

test('kod z e-maila: 6 cyfr, potem panel z komunikatem i bez szkicu', async ({ page }) => {
  await wypelnijFormularz(page);
  await page.getByRole('button', { name: 'Wyślij kod potwierdzający' }).click();
  await expect(page).toHaveURL(/rejestracja\/kod\/$/);
  await expect(page.locator('[data-ponownie-za]')).toContainText('Wyślij ponownie za 1:00');

  await page.getByLabel('Kod z e-maila').fill('12');
  await page.getByRole('button', { name: 'Zakończ rejestrację' }).click();
  await expect(page.locator('#rf-kod-blad')).toHaveText('Kod ma 6 cyfr.');

  await page.getByLabel('Kod z e-maila').fill('123 456');
  await page.getByRole('button', { name: 'Zakończ rejestrację' }).click();
  await expect(page).toHaveURL(/panel\/$/);
  await expect(page.getByText('Rejestracja zakończona.')).toBeVisible();

  // Komunikat tylko raz; szkic formularza usunięty.
  await page.reload();
  await expect(page.getByText('Rejestracja zakończona.')).toBeHidden();
  await page.goto('rejestracja/formularz/');
  await expect(page.getByLabel('Imię')).toHaveValue('');
});

test('logowanie: „nowy…” bez zgłoszenia, inny adres – kod i panel', async ({ page }) => {
  await page.goto('panel/logowanie/');
  await page.getByLabel('Adres e-mail').fill('nowy.testowy@example.org');
  await page.getByRole('button', { name: 'Wyślij kod' }).click();
  await expect(page.locator('[data-brak]')).toBeVisible();

  await page.getByLabel('Adres e-mail').fill('uczestnik2@example.org');
  await page.getByRole('button', { name: 'Wyślij kod' }).click();
  await expect(page.locator('[data-wyslano]')).toContainText('uczestnik2@example.org');
  await expect(page.getByLabel('Kod z e-maila')).toBeFocused();

  await page.getByRole('button', { name: 'Użyj innego adresu' }).click();
  await expect(page.getByLabel('Adres e-mail')).toBeFocused();
  await page.getByRole('button', { name: 'Wyślij kod' }).click();
  await page.getByLabel('Kod z e-maila').fill('654321');
  await page.getByRole('button', { name: 'Otwórz panel' }).click();
  await expect(page).toHaveURL(/panel\/$/);
  await expect(page.getByRole('heading', { name: 'Stan zgłoszenia' })).toBeVisible();
});

test('panel: podgląd pozycji bez strony i Wyloguj', async ({ page }) => {
  await page.goto('panel/');
  await page.getByRole('button', { name: /Zgody/ }).click();
  await expect(page.locator('[data-podglad-status]').first()).toContainText('Podgląd: „Zgody”');
  await page.getByRole('link', { name: 'Wyloguj' }).click();
  await expect(page).toHaveURL(/panel\/logowanie\/$/);
});

test('Mój referat: PDF (sprawdzenie, Usuń), zapis i stan w panelu', async ({ page }) => {
  await page.goto('panel/referat/');
  await page.getByRole('button', { name: 'Zapisz referat' }).click();
  await expect(page.locator('#rf-rt-blad')).toHaveText('To pole jest wymagane.');
  await expect(page.locator('#rf-rs-blad')).toHaveText('To pole jest wymagane.');

  const pole = page.locator('#rf-pdf');
  await pole.setInputFiles({ name: 'abstrakt.txt', mimeType: 'text/plain', buffer: Buffer.from('to nie PDF') });
  await expect(page.locator('#rf-pdf-blad')).toHaveText('To nie jest plik PDF.');
  await pole.setInputFiles({ name: 'dwie-strony.pdf', mimeType: 'application/pdf', buffer: pdf(2) });
  await expect(page.locator('#rf-pdf-blad')).toContainText('więcej niż jedną stronę');
  await pole.setInputFiles({ name: 'abstrakt-uczestnik-testowy-1.pdf', mimeType: 'application/pdf', buffer: pdf(1) });
  await expect(page.locator('[data-pdf-nazwa]')).toHaveText('abstrakt-uczestnik-testowy-1.pdf');
  await expect(page.locator('[data-pdf-opis]')).toContainText('1 strona');
  await expect(page.getByRole('link', { name: 'Podgląd' })).toHaveAttribute('href', /^blob:/);

  await page.getByRole('button', { name: 'Usuń' }).click();
  await expect(page.locator('[data-pdf-ok]')).toBeHidden();
  await pole.setInputFiles({ name: 'abstrakt-uczestnik-testowy-1.pdf', mimeType: 'application/pdf', buffer: pdf(1) });

  await page.getByLabel('Tytuł').fill('Referat testowy 1');
  await page.getByLabel('Sesja tematyczna').selectOption({ label: 'Sesja testowa 3' });
  await page.getByLabel('Kody MSC 2020').fill('35K57, 35B36');
  await page.getByRole('button', { name: 'Zapisz referat' }).click();
  await expect(page).toHaveURL(/panel\/$/);
  await expect(page.locator('[data-stan-referatu] dd')).toHaveText('zgłoszony · czeka na decyzję');
  await expect(page.locator('[data-menu-referat]')).toContainText('Referat testowy 1 · abstrakt w PDF wgrany');
});
