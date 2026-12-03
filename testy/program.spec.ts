/**
 * Program ramowy (frontend v5, część 6): ramka kalendarza bez przewijania na komputerze, telefon
 * (plansza ProgramWybrany: dni ze strzałkami i przesunięciem palcem, wysokość wydarzeń z czasu trwania,
 * przerwy i posiłki bez pasków, legenda w okienku, arkusz z dołu z miejscami, pełny ekran
 * z „← Program”) i cofanie – „wstecz” zamyka panel i zostaje w programie.
 */
import { devices, expect, test, type Page } from '@playwright/test';

/** Adres programu z czasem podglądu: dzień Forum (0–4) i godzina albo dzień spoza Forum. */
async function wejdz(page: Page, dzien: number | null, godzina = '11:15') {
  await page.goto('program/');
  const poczatek = await page.locator('[data-kalendarz]').getAttribute('data-poczatek');
  const data = dzien === null ? '2020-01-01' : new Date(Date.parse(`${poczatek}T12:00:00Z`) + dzien * 86_400_000).toISOString().slice(0, 10);
  await page.goto(`program/?teraz=${data}T${godzina}`);
}

const bezKotwicy = /\/program\/\?teraz=[^#]+$/;

test.describe('komputer', () => {
  const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];
  test.use({ ...komputer });

  for (const szerokosc of [1024, 1280, 1440, 1920]) {
    test(`${szerokosc} px: ramka kalendarza bez przewijania`, async ({ page }) => {
      await page.setViewportSize({ width: szerokosc, height: 900 });
      await wejdz(page, 1);
      const ramka = page.locator('.kal-ramka');
      await expect(ramka).toBeVisible();
      const r = await ramka.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight }));
      expect(r.sw).toBe(r.cw);
      expect(r.sh).toBe(r.ch);
      await expect(page.locator('.kal-kol')).toHaveCount(5);
      for (const kol of await page.locator('.kal-kol').all()) await expect(kol).toBeVisible();
    });
  }

  test('panel: wpis w historii, „wstecz” zamyka i zostaje w programie; miejsca przerwy', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await wejdz(page, 1);
    const kafelek = page.locator('.kal-kol[data-dzien="1"] .ev[data-typ="przerwa"]').first();
    await kafelek.click();
    const panel = page.locator('.kp.otwarty');
    await expect(panel).toBeVisible();
    await expect(page).toHaveURL(/#w-przerwa-/);
    await expect(panel.locator('.kp-miejsca li')).toHaveCount(4);
    await expect(panel.locator('.kp-zamknij')).toBeFocused();

    await page.goBack();
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(bezKotwicy);
    await expect(kafelek).toBeFocused();

    // × cofa dodany wpis (adres bez kotwicy, bez nowego wpisu).
    await kafelek.click();
    await expect(page.locator('.kp.otwarty')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.kp.otwarty')).toHaveCount(0);
    await expect(page).toHaveURL(bezKotwicy);
  });

  test('wejście wprost z #w-… otwiera panel, zamknięcie usuwa kotwicę', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await wejdz(page, 1);
    const id = await page.locator('.ev[data-typ="plen"]').first().getAttribute('data-panel');
    await page.goto(`${page.url()}#${id}`);
    await page.reload();
    await expect(page.locator(`#${id}`)).toHaveClass(/otwarty/);
    await page.locator(`#${id} .kp-zamknij`).click();
    await expect(page.locator('.kp.otwarty')).toHaveCount(0);
    await expect(page).toHaveURL(bezKotwicy);
  });
});

test.describe('telefon', () => {
  test('poza Forum: poniedziałek, strzałka wstecz wyszarzona; strzałki i kropki zmieniają dzień', async ({ page }) => {
    await wejdz(page, null);
    const nazwa = page.locator('[data-kt-nazwa]');
    await expect(nazwa).toHaveText('Poniedziałek');
    await expect(page.locator('[data-kt-krok="-1"]')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('[data-kt-trwa]')).toBeHidden();
    await expect(page.locator('.kal-ramka')).toBeHidden();

    await page.locator('[data-kt-krok="1"]').click();
    await expect(nazwa).toHaveText('Wtorek');
    await expect(page.locator('[data-kt-kropka="1"]')).toHaveAttribute('aria-current', 'true');
    await page.locator('[data-kt-kropka="4"]').click();
    await expect(nazwa).toHaveText('Piątek');
    await expect(page.locator('[data-kt-krok="1"]')).toHaveAttribute('aria-disabled', 'true');
    const dni = page.locator('[data-kt-dni]');
    await expect.poll(() => dni.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth))).toBe(4);
  });

  test('w czasie Forum: dziś, „Dziś · trwa”, linia teraz; przesunięcie palcem zmienia dzień', async ({ page }) => {
    await wejdz(page, 1);
    const nazwa = page.locator('[data-kt-nazwa]');
    await expect(nazwa).toHaveText('Wtorek');
    await expect(page.locator('[data-kt-trwa]')).toHaveText(/^Dziś · trwa: .+ \(do \d{1,2}:\d{2}\)$/);
    await expect(page.locator('.kt-kol[data-dzien="1"] .kt-teraz')).toHaveCount(1);
    await expect(page.locator('[data-kt-kropka="1"]')).toHaveClass(/dzis/);

    const dni = page.locator('[data-kt-dni]');
    await dni.scrollIntoViewIfNeeded();
    const box = (await dni.boundingBox())!;
    const y = box.y + 120;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width - 30, y }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + box.width - 30 - (box.width * 0.7 * i) / 8, y }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(nazwa).toHaveText('Środa');
    await expect(page.locator('[data-kt-trwa]')).toBeHidden();
  });

  test('wysokość z czasu trwania; krótkie w jednej linijce 11 px; przerwy i posiłki bez pasków', async ({ page }) => {
    await wejdz(page, null);
    const kafelki = page.locator('.kt-kol[data-dzien="1"] .kt-ev');
    for (const k of await kafelki.all()) {
      const r = await k.evaluate((el) => ({
        h: el.getBoundingClientRect().height,
        min: Number((el as HTMLElement).dataset.do) - Number((el as HTMLElement).dataset.od),
        niski: el.classList.contains('kt-ev--niski'),
        linijka: el.querySelector('.kt-ev-l')?.getBoundingClientRect().height ?? null,
        px: getComputedStyle(el.querySelector('.kt-ev-l') ?? el).fontSize,
        typ: (el as HTMLElement).dataset.typ,
        tlo: getComputedStyle(el).backgroundImage,
        ramka: getComputedStyle(el).borderTopWidth,
      }));
      expect(Math.abs(r.h - ((r.min * 46) / 60 - 2))).toBeLessThanOrEqual(1);
      if (r.min <= 30) {
        expect(r.niski).toBe(true);
        expect(r.px).toBe('11px');
        expect(r.linijka!).toBeLessThan(r.h);
      }
      if (r.typ === 'przerwa' || r.typ === 'posilek') {
        expect(r.tlo).toBe('none');
        expect(r.ramka).toBe('1px');
      }
    }
  });

  test('legenda w okienku filtruje typy', async ({ page }) => {
    await wejdz(page, null);
    const okienko = page.locator('#kal-leg');
    await expect(okienko).toBeHidden();
    await page.locator('.kt-leg-przycisk').click();
    await expect(okienko).toBeVisible();
    await okienko.locator('[data-filtr-typ="sesje"]').click();
    await expect(page.locator('[data-kalendarz]')).toHaveAttribute('data-filtr', 'sesje');
  });

  test('przerwa: arkusz z miejscami; „wstecz” i „Zamknij” zamykają, program zostaje', async ({ page }) => {
    await wejdz(page, 1);
    const kafelek = page.locator('.kt-kol[data-dzien="1"] .kt-ev[data-typ="przerwa"]').first();
    await kafelek.click();
    const arkusz = page.locator('dialog.arkusz');
    await expect(arkusz).toBeVisible();
    await expect(arkusz.locator('[data-arkusz-nad]')).toHaveText('Przerwy kawowe');
    await expect(arkusz.locator('[data-arkusz-meta]')).toHaveText(/ · 4 miejsca$/);
    await expect(arkusz.locator('.ark-miejsca li')).toHaveCount(4);
    await expect(page).toHaveURL(/#w-przerwa-/);
    await expect(page.locator('.kp.otwarty')).toHaveCount(0);

    await page.goBack();
    await expect(arkusz).toBeHidden();
    await expect(page).toHaveURL(bezKotwicy);
    await expect(page.locator('[data-kt]')).toBeVisible();

    await kafelek.click();
    await expect(arkusz).toBeVisible();
    await arkusz.getByRole('button', { name: 'Zamknij' }).last().click();
    await expect(arkusz).toBeHidden();
    await expect(page).toHaveURL(bezKotwicy);
    await expect(kafelek).toBeFocused();
  });

  test('wykład plenarny: pełny ekran z „← Program”; „wstecz” zamyka', async ({ page }) => {
    await wejdz(page, 1);
    const kafelek = page.locator('.kt-kol[data-dzien="1"] .kt-ev[data-typ="plen"]').first();
    await kafelek.click();
    const panel = page.locator('.kp.otwarty');
    await expect(panel).toBeVisible();
    const wroc = panel.locator('.kp-wroc');
    await expect(wroc).toBeVisible();
    await expect(wroc).toBeFocused();
    await expect(panel.locator('.kp-zamknij')).toBeHidden();
    const szer = await panel.evaluate((el) => el.getBoundingClientRect().width);
    expect(szer).toBe(await page.evaluate(() => document.documentElement.clientWidth));

    await page.goBack();
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(bezKotwicy);

    await kafelek.click();
    await page.locator('.kp.otwarty .kp-wroc').click();
    await expect(page.locator('.kp.otwarty')).toHaveCount(0);
    await expect(page).toHaveURL(bezKotwicy);
  });
});
