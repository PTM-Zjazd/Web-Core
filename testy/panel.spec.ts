/**
 * Panel uczestnika na atrapie API (src/lib/api-mock.ts): logowanie kodem, zgłoszenie, konflikt,
 * terminy, wyłączony panel, organizator, wylogowanie. Każdy test ma własny kontekst przeglądarki,
 * więc własny stan atrapy (localStorage). Dane wyłącznie testowe: „Uczestnik testowy N”, @example.org.
 *
 * Dzień „dziś” zawsze z ?teraz= (terminy testowe z Web-Tresci/wazne-daty: rejestracja od 2027-03-01,
 * abstrakty do 2027-05-15, koniec 2027-07-31).
 */
import { expect, test, type Page } from '@playwright/test';

const KOD = '123456';
const U1 = 'uczestnik.testowy.1@example.org';
const ORGANIZATOR = 'organizator.testowy.1@example.org';
const nowy = (n: number) => `uczestnik.testowy.${n}@example.org`;

const PRZED_REJESTRACJA = 'teraz=2026-12-15';
const W_REJESTRACJI = 'teraz=2027-03-15';
const PO_KONCU = 'teraz=2027-08-01';

test.beforeEach(async ({ page }) => {
  await page.goto('rejestracja/');
  const tryb = await page.locator('html').getAttribute('data-atrapa-terminy');
  test.skip(tryb === null, 'Build w trybie API live – testy panelu chodzą tylko na atrapie.');
});

async function wyslijKod(page: Page, email: string, parametry = PRZED_REJESTRACJA): Promise<void> {
  await page.goto(`rejestracja/?${parametry}#konto`);
  await page.getByLabel('Adres e-mail').fill(email);
  await page.getByRole('button', { name: 'Wyślij kod' }).click();
  await expect(page.getByLabel('Kod z e-maila')).toBeVisible();
  await expect(page.locator('#kod-info')).toContainText('wysłaliśmy 6-cyfrowy kod');
}

async function wpiszKod(page: Page, kod: string): Promise<void> {
  await page.getByLabel('Kod z e-maila').fill(kod);
  await page.getByRole('button', { name: 'Zaloguj', exact: true }).click();
}

async function zaloguj(page: Page, email = U1, parametry = PRZED_REJESTRACJA): Promise<void> {
  await wyslijKod(page, email, parametry);
  await wpiszKod(page, KOD);
  await page.waitForURL(/\/panel\//);
  await expect(page.locator('[data-tresc]')).toBeVisible();
  await expect(page.locator('[data-email]')).toHaveText(email);
}

/** Zmiana stanu atrapy „po stronie serwera” (localStorage fmp-atrapa), np. inne urządzenie. */
async function zmienSwiat(page: Page, fn: string, arg?: unknown): Promise<void> {
  await page.evaluate(
    ([kod, a]) => {
      const s = JSON.parse(localStorage.getItem('fmp-atrapa') ?? '{}');
      new Function('s', 'a', kod as string)(s, a);
      localStorage.setItem('fmp-atrapa', JSON.stringify(s));
    },
    [fn, arg] as const,
  );
}

const formularzZgloszenia = (page: Page) => page.locator('[data-formularz="zgloszenie"]');

test.describe('logowanie kodem', () => {
  test('dobry kod: panel, token poza adresem strony', async ({ page }) => {
    await zaloguj(page);
    expect(page.url()).not.toMatch(/sesja|token/i);
    const token = await page.evaluate(() => localStorage.getItem('fmp-sesja'));
    expect(token).toBeTruthy();
    expect(page.url()).not.toContain(token!);
  });

  // Menu z makiety v4 nie ma stanu zalogowania („Mój panel” i adres e-mail w szufladzie) – wróci
  // albo zniknie razem z nowym panelem uczestnika (zlecenie frontend v4, część 7).
  test.fixme('menu po zalogowaniu: „Mój panel” i adres', async ({ page }) => {
    await zaloguj(page);
    await page.getByRole('link', { name: 'Otwórz menu' }).click();
    const szuflada = page.locator('.szuflada__stopka');
    await expect(szuflada.getByRole('link', { name: 'Mój panel' })).toBeVisible();
    await expect(szuflada.locator('[data-konto-email]')).toHaveText(U1);
  });

  test('ten sam komunikat dla każdego adresu, nowe konto z powitaniem', async ({ page }) => {
    await zaloguj(page, nowy(31));
    await expect(page.locator('[data-nowe-konto]')).toBeVisible();
    await expect(page.locator('[data-krok="zgloszenie"]')).toHaveAttribute('data-poziom', 'brak');
  });

  test('zły kod pokazuje liczbę prób', async ({ page }) => {
    await wyslijKod(page, U1);
    await wpiszKod(page, '111111');
    await expect(page.locator('#kod-blad')).toHaveText('Zły kod. Pozostało prób: 4.');
    await expect(page.getByLabel('Kod z e-maila')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Kod z e-maila')).toBeFocused();
  });

  test('po 5 złych próbach kod wygasa, trzeba wysłać nowy', async ({ page }) => {
    await wyslijKod(page, U1);
    for (let i = 1; i <= 4; i++) {
      await wpiszKod(page, '111111');
      await expect(page.locator('#kod-blad')).toHaveText(`Zły kod. Pozostało prób: ${5 - i}.`);
    }
    await wpiszKod(page, '111111');
    await expect(page.locator('#kod-blad')).toHaveText('Kod wygasł, wyślij nowy.');
    // Nawet dobry kod nie działa – ten kod jest już martwy.
    await wpiszKod(page, KOD);
    await expect(page.locator('#kod-blad')).toHaveText('Kod wygasł, wyślij nowy.');
    await expect(page.getByRole('button', { name: 'Wyślij kod ponownie' })).toBeEnabled();
  });

  test('wygasły kod (po 20 minutach)', async ({ page }) => {
    await wyslijKod(page, U1);
    await zmienSwiat(page, 'for (const k of Object.values(s.kody)) k.wygasa = 0;');
    await wpiszKod(page, KOD);
    await expect(page.locator('#kod-blad')).toHaveText('Kod wygasł, wyślij nowy.');
  });

  test('stary adres /logowanie/ prowadzi do Rejestracji', async ({ page }) => {
    await page.goto('logowanie/');
    await page.waitForURL(/\/rejestracja\/#konto$/);
    await expect(page.getByLabel('Adres e-mail')).toBeVisible();
  });

  test('panel bez sesji odsyła do logowania', async ({ page }) => {
    await page.goto(`panel/?${PRZED_REJESTRACJA}`);
    await page.waitForURL(/\/rejestracja\/\?teraz=2026-12-15#konto$/);
    await expect(page.locator('[data-konto] [data-status]')).toHaveText('Zaloguj się, żeby wejść do panelu.');
  });
});

test.describe('zgłoszenie udziału', () => {
  test('zapis szkicu przed otwarciem rejestracji; wysłanie zablokowane z datą', async ({ page }) => {
    await zaloguj(page, nowy(32));
    const f = formularzZgloszenia(page);
    await f.getByLabel('Imię', { exact: false }).first().fill('Uczestnik');
    await page.getByRole('button', { name: 'Zapisz szkic' }).first().click();
    await expect(page.locator('[data-zgloszenie-info]')).toHaveText('Szkic zapisany.');
    await expect(page.locator('[data-krok="zgloszenie"]')).toHaveAttribute('data-poziom', 'w-toku');
    const wyslij = page.getByRole('button', { name: 'Wyślij zgłoszenie' });
    await expect(wyslij).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('[data-blokada]')).toContainText('Zgłoszenia przyjmujemy od 1 marca 2027');
    // Po przeładowaniu dane są z „serwera”.
    await page.reload();
    await expect(f.locator('#z-imie')).toHaveValue('Uczestnik');
  });

  test('pełna walidacja: fokus na pierwszym błędzie, podsumowanie, aria-describedby', async ({ page }) => {
    await zaloguj(page, nowy(33), W_REJESTRACJI);
    await page.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
    const f = formularzZgloszenia(page);
    await expect(f.locator('[data-podsumowanie-bledow]')).toContainText('Popraw zaznaczone pola');
    await expect(f.locator('#z-imie')).toBeFocused();
    await expect(f.locator('#z-imie')).toHaveAttribute('aria-invalid', 'true');
    const opis = await f.locator('#z-imie').getAttribute('aria-describedby');
    expect(opis).toContain('z-imie-blad');
    await expect(f.locator('#z-imie-blad')).not.toBeEmpty();
  });

  test('wysłanie zgłoszenia: kroki, blankiet z pełnym numerem i tytułem', async ({ page }) => {
    await zaloguj(page, nowy(34), W_REJESTRACJI);
    const f = formularzZgloszenia(page);
    await f.locator('#z-imie').fill('Uczestnik');
    await f.locator('#z-nazwisko').fill('testowy 34');
    await f.locator('#z-afiliacja').fill('Uczelnia testowa 3');
    await f.getByLabel('Kategoria I', { exact: true }).check();
    await f.getByLabel(/Oświadczam, że spełniam warunek/).check();
    await f.getByLabel('Ja', { exact: true }).check();
    await f.getByLabel('Nie potrzebuję faktury').check();
    // Dane do faktury pokazują się dopiero, gdy faktura jest potrzebna.
    await expect(f.locator('[data-pole="nabywca_nazwa"]')).toBeHidden();
    await f.getByLabel('Tak – osoba prywatna').check();
    await expect(f.locator('[data-pole="nabywca_nazwa"]')).toBeVisible();
    await f.getByLabel('Nie potrzebuję faktury').check();
    await f.getByLabel(/Akceptuję regulamin/).check();
    await page.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
    await expect(page.locator('[data-zgloszenie-info]')).toContainText('Zgłoszenie wysłane – to jest rejestracja');
    await expect(page.locator('[data-krok="zgloszenie"]')).toHaveAttribute('data-poziom', 'gotowe');
    await expect(page.locator('[data-krok="oplata"]')).toHaveAttribute('data-poziom', 'w-toku');
    const oplata = page.locator('#oplata');
    await expect(oplata.locator('[data-o="rachunek"]')).toHaveText(/^\d{2}( \d{4}){6}$/);
    await expect(oplata.locator('[data-o="tytul"]')).toHaveText(/FMP2027 · Uczestnik testowy 34 · U\d{4}/);
    await expect(oplata.getByRole('button', { name: /Kopiuj/ })).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Wyślij zgłoszenie' })).toBeHidden();
  });

  test('konflikt: zmiana z innego urządzenia, panel wczytuje świeże dane i mówi, co się stało', async ({ page }) => {
    await zaloguj(page, U1, W_REJESTRACJI);
    const f = formularzZgloszenia(page);
    // Ktoś zmienił dane w międzyczasie (inne urządzenie): nowa wartość i nowy znacznik zmiany.
    await zmienSwiat(page, `const k = s.konta.find((x) => x.email === a); k.dane.stopien = 'prof.'; k.zmieniono = new Date(Date.now() + 1000).toISOString();`, U1);
    await f.locator('#z-stopien').fill('dr hab.');
    await page.getByRole('button', { name: 'Zapisz zmiany' }).click();
    await expect(page.locator('[data-zgloszenie-info]')).toContainText('Dane zmieniły się w międzyczasie');
    await expect(f.locator('#z-stopien')).toHaveValue('prof.');
  });

  test('po końcu rejestracji formularz jest tylko do odczytu', async ({ page }) => {
    await zaloguj(page, U1, PO_KONCU);
    const f = formularzZgloszenia(page);
    await expect(page.locator('[data-zgloszenie-info]')).toHaveText('Rejestracja zakończona – dane są tylko do odczytu.');
    await expect(f.locator('#z-imie')).toBeDisabled();
    await expect(f.locator('[data-przyciski]')).toBeHidden();
  });
});

test.describe('referaty', () => {
  test('podgląd LaTeX-a na żywo, błąd we wzorze jako tekst, licznik znaków', async ({ page }) => {
    await zaloguj(page, U1);
    await page.getByRole('button', { name: 'Dodaj referat' }).click();
    const f = page.locator('[data-formularz="referat"]');
    await expect(f.getByRole('heading', { name: 'Nowy referat' })).toBeFocused();
    const tex = f.locator('#w-abstrakt_tex');
    await tex.fill('Niech $f(x) = \\frac{1}{x}$.\n\n$$\\int_0^1 x\\,dx = \\tfrac12$$');
    const podglad = f.locator('[data-podglad-tresc]');
    await expect(podglad.locator('.katex').first()).toBeVisible();
    await expect(podglad.locator('.katex-display, .podglad__blok')).not.toHaveCount(0);
    await tex.fill('Zły wzór: $\\frac{1}{$ i $x');
    await expect(f.locator('[data-podglad-bledy]')).toBeVisible();
    await expect(f.locator('[data-podglad-bledy] li')).not.toHaveCount(0);
    await expect(f.locator('[data-licznik]')).toContainText('z 3000 znaków');
    // Zgoda na e-mail w abstrakcie domyślnie wyłączona; autor 1 to ja.
    await expect(f.getByLabel(/e-mail/i).and(f.locator('input[type="checkbox"]'))).not.toBeChecked();
    await expect(f.locator('[data-pole="autorzy"] input').first()).toHaveValue('Uczestnik');
  });

  test('tytuł z HTML-em pokazuje się jako tekst (bez innerHTML)', async ({ page }) => {
    await zaloguj(page, U1);
    await page.getByRole('button', { name: 'Dodaj referat' }).click();
    const f = page.locator('[data-formularz="referat"]');
    await f.locator('#w-tytul').fill('<img src=x onerror=alert(1)> Referat testowy');
    await f.getByRole('button', { name: 'Zapisz szkic' }).click();
    const lista = page.locator('[data-lista-referatow]');
    await expect(lista).toContainText('<img src=x onerror=alert(1)> Referat testowy');
    await expect(lista.locator('img')).toHaveCount(0);
  });
});

test.describe('zgody, wyłączony panel, organizator, wylogowanie', () => {
  test('zgody domyślnie wyłączone, zmiana działa od razu i zostaje', async ({ page }) => {
    await zaloguj(page, nowy(35));
    const lista = page.getByRole('switch', { name: /Pokaż mnie na liście/ });
    await expect(lista).not.toBeChecked();
    await expect(page.getByRole('switch', { name: /komunikaty komitetu/ })).not.toBeChecked();
    await lista.check();
    await expect(page.locator('[data-zgody-status]')).toContainText('Włączono');
    await page.reload();
    await expect(page.getByRole('switch', { name: /Pokaż mnie na liście/ })).toBeChecked();
  });

  test('panel wyłączony (tryb tally): formularz zapasowy i kontakt zamiast panelu', async ({ page }) => {
    await zaloguj(page, U1);
    await zmienSwiat(page, `s.tryb = 'tally';`);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Panel jest chwilowo wyłączony' })).toBeVisible();
    await expect(page.locator('[data-tresc]')).toBeHidden();
    await expect(page.locator('[data-wylaczony]')).toContainText('Kontakt z komitetem');
  });

  test('organizator: Moja sesja, kolejność przyciskami, zmiana statusu', async ({ page }) => {
    await zaloguj(page, ORGANIZATOR);
    const sesja = page.locator('#moja-sesja');
    await expect(sesja).toBeVisible();
    const pozycje = sesja.locator('.sesja-wystapienie');
    await expect(pozycje).not.toHaveCount(0);
    const pierwszy = (await pozycje.first().locator('.referat__tytul').textContent()) ?? '';
    await pozycje.first().getByRole('button', { name: /^Niżej/ }).click();
    await expect(sesja.locator('[data-sesja-status]')).toContainText('Kolejność zapisana.');
    await expect(pozycje.nth(1).locator('.referat__tytul')).toHaveText(pierwszy);
    // Fokus zostaje na przycisku przeniesionego wystąpienia (obsługa klawiaturą).
    await expect(pozycje.nth(1).getByRole('button', { name: /^Niżej/ })).toBeFocused();
    const status = pozycje.first().getByLabel('Status');
    await status.selectOption('przyjete');
    await expect(sesja.locator('[data-sesja-status]')).toContainText('Status zapisany');
  });

  test('wylogowanie czyści sesję i stan, menu wraca do „Zaloguj się”', async ({ page }) => {
    await zaloguj(page, U1);
    await page.getByRole('button', { name: 'Wyloguj', exact: true }).click();
    await page.waitForURL(/\/rejestracja\/.*#konto$/);
    await expect(page.locator('[data-konto] [data-status]')).toHaveText('Wylogowano.');
    const klucze = await page.evaluate(() => [localStorage.getItem('fmp-sesja'), localStorage.getItem('fmp-stan')]);
    expect(klucze).toEqual([null, null]);
    await expect(page.locator('html')).not.toHaveClass(/zalogowany/);
  });

  // Strona główna z makiety v4 nie ma „Twojego następnego kroku” – do decyzji przy nowym panelu (część 7).
  test.fixme('strona główna po zalogowaniu: „Twój następny krok” zamiast najbliższego terminu', async ({ page }) => {
    await zaloguj(page, U1);
    await page.goto(`./?${PRZED_REJESTRACJA}`);
    await expect(page.locator('[data-nastepny-krok]')).toBeVisible();
    await expect(page.locator('[data-nastepny-krok-link]')).toHaveAttribute('href', /\/panel\/#/);
    await expect(page.locator('[data-najblizszy-termin]')).toBeHidden();
  });
});

test('strony bez skryptów inline (CSP script-src self)', async ({ page }) => {
  for (const s of ['rejestracja/', 'panel/', './']) {
    await page.goto(s);
    const inline = await page.locator('script:not([src])').count();
    expect(inline, `inline <script> na ${s}`).toBe(0);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /script-src 'self'/);
  }
});
