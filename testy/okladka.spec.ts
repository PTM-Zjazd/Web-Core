/**
 * Okładka strony głównej i próg (frontend v5, src/scripts/okladka.ts; dotyk: okladka-dotyk.ts): kółko, przeciąganie myszą,
 * dotyk, klawisze, „↓ O wydarzeniu” i przewinięcie „z zewnątrz”. Przed progiem (1/3 wysokości okna)
 * widok wraca, za progiem dojeżdża do „O wydarzeniu” (góra sekcji pod paskiem) albo na okładkę –
 * nigdy nie zostaje w połowie.
 */
import { devices, expect, test, type Page } from '@playwright/test';

/** Położenie okna, w którym „O wydarzeniu” zaczyna się tuż pod paskiem. */
const gora = (page: Page) =>
  page.evaluate(() => {
    let t = 0;
    for (let n = document.querySelector<HTMLElement>('[data-za-okladka]'); n; n = n.offsetParent as HTMLElement | null) t += n.offsetTop;
    return t - document.querySelector<HTMLElement>('.pasek')!.offsetHeight;
  });
const y = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
/** Widok stoi w danym położeniu i jazda się skończyła (w ostatnich klatkach jazdy położenie jest już zaokrąglone do celu). */
const stoi = async (page: Page, cel: number) => {
  await expect.poll(() => y(page)).toBe(cel);
  await expect(page.locator('html')).not.toHaveClass(/okl-jedzie/);
};
const przewinZZewnatrz = (page: Page, top: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), top);

// Desktop Chrome bez defaultBrowserType (w grupie testów nie wolno go zmieniać; projekt i tak jest w Chromium).
const { defaultBrowserType: _, ...komputer } = devices['Desktop Chrome'];

test.describe('komputer', () => {
  test.use({ ...komputer, viewport: { width: 1440, height: 900 } });

  test('kółko: przed progiem wraca, za progiem dojeżdża – w obie strony', async ({ page }) => {
    await page.goto('');
    const html = page.locator('html');
    await expect(html).toHaveClass(/na-okladce/);
    const t0 = await gora(page);
    expect(t0).toBeGreaterThan(700);

    await page.mouse.move(400, 500);
    await page.mouse.wheel(0, 150); // 150 < 300 px progu
    await expect.poll(() => y(page)).toBeGreaterThan(0); // przesunięcie z oporem
    await stoi(page, 0);

    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 100);
    await stoi(page, t0);
    await expect(html).not.toHaveClass(/na-okladce/);

    await page.waitForTimeout(300); // po dojeździe ogon rozpędu jest wyciszony
    await page.mouse.wheel(0, -150);
    await expect.poll(() => y(page)).toBeLessThan(t0);
    await stoi(page, t0);

    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
    await stoi(page, 0);
    await expect(html).toHaveClass(/na-okladce/);
  });

  test('kółko w górę w treści zatrzymuje się na górze treści', async ({ page }) => {
    await page.goto('');
    const t0 = await gora(page);
    await page.keyboard.press('PageDown');
    await stoi(page, t0);
    await przewinZZewnatrz(page, t0 + 120);
    await page.waitForTimeout(300);
    await page.mouse.move(400, 500);
    await page.mouse.wheel(0, -400);
    await stoi(page, t0);
    await page.waitForTimeout(400);
    expect(await y(page)).toBe(t0);
  });

  test('przeciąganie myszą: przed progiem wraca, za progiem jedzie', async ({ page }) => {
    await page.goto('');
    const t0 = await gora(page);
    await page.mouse.move(300, 820);
    await page.mouse.down();
    await page.mouse.move(300, 700, { steps: 6 });
    expect(await y(page)).toBeGreaterThan(0);
    await page.mouse.up();
    await stoi(page, 0);

    await page.mouse.move(300, 820);
    await page.mouse.down();
    await page.mouse.move(300, 420, { steps: 10 });
    await page.mouse.up();
    await stoi(page, t0);
  });

  test('klawisze i „↓ O wydarzeniu”', async ({ page }) => {
    await page.goto('');
    const t0 = await gora(page);
    await page.keyboard.press('PageDown');
    await stoi(page, t0);
    await page.keyboard.press('ArrowUp');
    await stoi(page, 0);
    await page.keyboard.press(' ');
    await stoi(page, t0);
    await page.keyboard.press('Home');
    await stoi(page, 0);

    await page.locator('[data-dalej]').click();
    await stoi(page, t0);
    await expect(page.locator('#o-wydarzeniu')).toBeFocused();
    await expect(page).toHaveURL(/\/Web-Core\/$/); // bez kotwicy w adresie
  });

  test('Tab z okładki do treści i z powrotem – skok', async ({ page }) => {
    await page.goto('');
    const t0 = await gora(page);
    const html = page.locator('html');
    await page.locator('[data-dalej]').focus();
    await page.keyboard.press('Tab');
    await expect(html).not.toHaveClass(/na-okladce/);
    expect(await y(page)).toBeGreaterThanOrEqual(t0);
    expect(await page.evaluate(() => document.activeElement!.getBoundingClientRect().bottom <= window.innerHeight)).toBe(true);
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-dalej]')).toBeFocused();
    await stoi(page, 0);
    await expect(html).toHaveClass(/na-okladce/);
  });

  test('przewinięcie „z zewnątrz” nigdy nie zostaje w połowie', async ({ page }) => {
    await page.goto('');
    const t0 = await gora(page);
    await przewinZZewnatrz(page, 200); // przed progiem
    await stoi(page, 0);
    await przewinZZewnatrz(page, 450); // za progiem
    await stoi(page, t0);
    await przewinZZewnatrz(page, t0 - 150); // z treści, przed progiem
    await stoi(page, t0);
    await przewinZZewnatrz(page, t0 - 450); // z treści, za progiem
    await stoi(page, 0);
  });

  test.describe('ogranicz ruch', () => {
    test.use({ reducedMotion: 'reduce' });

    test('skok bez animacji', async ({ page }) => {
      await page.goto('');
      const t0 = await gora(page);
      await page.locator('[data-dalej]').click();
      expect(await y(page)).toBe(t0);
      await page.keyboard.press('PageUp');
      expect(await y(page)).toBe(0);
    });
  });
});

test.describe('telefon', () => {
  // Dotyk (src/scripts/okladka-dotyk.ts): okno się nie przewija; palec przewija samą okładkę (jej wnętrze,
  // pod spodem ciemne przedłużenie), „O wydarzeniu” stoi; za progiem okładka i „O wydarzeniu” dojeżdżają
  // transformem, okładka znika z układu (html.bez-okladki), a „O wydarzeniu” zostaje dokładnie pod paskiem.
  const celTop = (page: Page) =>
    page.evaluate(() => Math.round(document.querySelector<HTMLElement>('[data-za-okladka]')!.getBoundingClientRect().top));
  const pasek = (page: Page) => page.evaluate(() => document.querySelector<HTMLElement>('.pasek')!.offsetHeight);
  /** Położenia „O wydarzeniu” w kolejnych klatkach, aż do końca jazdy. */
  const nagrywaj = (page: Page) =>
    page.evaluate(() => {
      const w = window as unknown as { __probki: number[] };
      w.__probki = [];
      const cel = document.querySelector<HTMLElement>('[data-za-okladka]')!;
      const klatka = () => {
        w.__probki.push(Math.round(cel.getBoundingClientRect().top));
        if (w.__probki.length < 120) requestAnimationFrame(klatka);
      };
      requestAnimationFrame(klatka);
    });
  const probki = (page: Page) => page.evaluate(() => (window as unknown as { __probki: number[] }).__probki);
  const stoiDotyk = async (page: Page) => {
    await expect(page.locator('html')).not.toHaveClass(/okl-jedzie|okl-ruch/);
    await expect.poll(() => page.evaluate(() => document.querySelector<HTMLElement>('[data-okladka]')!.scrollTop)).toBe(0);
    await expect
      .poll(() =>
        page.evaluate(
          () => document.querySelectorAll('.okl-ruchome, .okl-przyciete').length + (document.getElementById('tresc')!.style.transform ? 1 : 0),
        ),
      )
      .toBe(0);
    await expect
      .poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#tresc > *')].some((e) => e.style.transform || e.style.height)))
      .toBe(false);
  };

  test('dotyk: przed progiem wraca, za progiem jedzie, z treści przewijaniem na okładkę się nie wraca', async ({ page }) => {
    await page.goto('');
    const cdp = await page.context().newCDPSession(page);
    const ciagnij = async (od: number, doY: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: od }] });
      for (let i = 1; i <= 10; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: od + ((doY - od) * i) / 10 }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const html = page.locator('html');
    await expect(html).toHaveClass(/okl-dotyk/);
    const prog = await page.evaluate(() => window.innerHeight / 3);
    const p = await pasek(page);

    // mapa nieba na telefonie: płótno (zastępuje gotowy obraz, gdy jest gotowe) bez mieszania kolorów i maski
    // CSS; w spoczynku się obraca
    await expect(page.locator('.okl__niebo-plotno')).toBeVisible();
    await expect(page.locator('.okl__niebo-obraz')).toBeHidden();
    expect(
      await page.evaluate(() => {
        const fig = getComputedStyle(document.querySelector('.okl__niebo')!);
        return {
          zywa: getComputedStyle(document.querySelector('.okl__niebo .niebo')!).display,
          mieszanie: fig.mixBlendMode,
          maska: fig.maskImage,
        };
      }),
    ).toEqual({ zywa: 'none', mieszanie: 'normal', maska: 'none' });
    const klatkaNieba = () =>
      page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('.okl__niebo-plotno')!;
        const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
        let h = 0;
        for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]!) | 0;
        return h;
      });
    const nieboPrzed = await klatkaNieba();
    await expect.poll(klatkaNieba).not.toBe(nieboPrzed);

    // w ruchu palca przewija się tylko wnętrze okładki (nic nie jest przesuwane transformem), „O wydarzeniu”
    // stoi poza ekranem; okładka i „O wydarzeniu” mają już warstwy na dojazd („O wydarzeniu” przycięte do
    // wysokości okna), pasek bez rozmycia
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 640 }] });
    const wRuchu = await page.evaluate(() => ({
      przesuniete: [...document.querySelectorAll<HTMLElement>('#tresc > *')].filter((e) => e.style.transform).length,
      przewiniecie: Math.round(document.querySelector<HTMLElement>('[data-okladka]')!.scrollTop),
      warstwy: [...document.querySelectorAll<HTMLElement>('.okl-ruchome')].map((e) =>
        e.matches('[data-okladka]') ? 'okladka' : e.matches('[data-za-okladka]') ? 'o-wydarzeniu' : e.className,
      ),
      rozmycie: getComputedStyle(document.querySelector('.pasek')!).backdropFilter,
      przycieta: document.querySelector<HTMLElement>('[data-za-okladka]')!.offsetHeight <= window.innerHeight,
    }));
    expect(wRuchu).toEqual({ przesuniete: 0, przewiniecie: 33, warstwy: ['okladka', 'o-wydarzeniu'], rozmycie: 'none', przycieta: true });
    // „O wydarzeniu” poza ekranem (na górze strony sekcja może jeszcze kończyć wejście – przesunięcie o 12 px)
    expect(await celTop(page)).toBeGreaterThanOrEqual(await page.evaluate(() => window.innerHeight));
    // pod palcem płótno nieba stoi (okładka przesuwa gotowy obraz), po puszczeniu znowu się obraca
    const nieboPodPalcem = await klatkaNieba();
    await page.waitForTimeout(600);
    expect(await klatkaNieba()).toBe(nieboPodPalcem);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await stoiDotyk(page);
    await expect.poll(klatkaNieba).not.toBe(nieboPodPalcem);

    // przed progiem – powrót, okno stoi
    await ciagnij(760, 760 - prog / 2);
    await stoiDotyk(page);
    expect(await y(page)).toBe(0);
    await expect(html).not.toHaveClass(/bez-okladki/);

    // za progiem – dojazd; „O wydarzeniu” jedzie tylko w górę i staje pod paskiem
    await nagrywaj(page);
    await ciagnij(800, 800 - prog * 1.4);
    await expect(html).toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    expect(await celTop(page)).toBe(p);
    const jazda = await probki(page);
    for (let i = 1; i < jazda.length; i++) expect(jazda[i]!).toBeLessThanOrEqual(jazda[i - 1]! + 1);
    await expect(html).not.toHaveClass(/na-okladce/);

    // z góry treści palcem w dół, nawet daleko za próg – okładka nie wraca, nic się nie przesuwa
    await ciagnij(250, 250 + prog * 1.4);
    await page.waitForTimeout(500);
    await stoiDotyk(page);
    await expect(html).toHaveClass(/bez-okladki/);
    expect(await y(page)).toBe(0);
    expect(await celTop(page)).toBe(p);
  });

  test('dotyk: logo przywraca okładkę w tym samym dokumencie, a drugi przejazd działa jak pierwszy', async ({ page }) => {
    await page.goto('');
    const cdp = await page.context().newCDPSession(page);
    const html = page.locator('html');
    await expect(html).toHaveClass(/okl-dotyk/);
    const p = await pasek(page);
    const wysokosc = await page.evaluate(() => window.innerHeight);
    await page.evaluate(() => ((window as unknown as { __tenSam: boolean }).__tenSam = true));
    const tenSam = () => page.evaluate(() => (window as unknown as { __tenSam?: boolean }).__tenSam === true);

    await page.locator('[data-dalej]').click();
    await expect(html).toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    await przewinZZewnatrz(page, 500);

    // logo w pasku: okładka zjeżdża z góry razem z „O wydarzeniu” (tylko w dół), strona się nie wczytuje
    await nagrywaj(page);
    await page.locator('.pasek .pasek__logo').click();
    await expect(html).not.toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    expect(await tenSam()).toBe(true);
    expect(await y(page)).toBe(0);
    await expect(html).toHaveClass(/na-okladce/);
    expect(await celTop(page)).toBeGreaterThanOrEqual(wysokosc);
    const zjazd = await probki(page);
    expect(zjazd[0]!).toBeLessThan(wysokosc);
    for (let i = 1; i < zjazd.length; i++) expect(zjazd[i]!).toBeGreaterThanOrEqual(zjazd[i - 1]! - 1);
    // tekst okładki nie wjeżdża drugi raz
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.okl__tekst > *')!).animationName)).toBe('none');

    // drugi przejazd palcem – jak pierwszy
    const prog = wysokosc / 3;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 800 }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 800 - (prog * 1.4 * i) / 10 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(html).toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    expect(await celTop(page)).toBe(p);

    // logo w menu: menu się zamyka, okładka wraca
    await page.locator('[data-menu-otworz]').click();
    await expect(page.locator('[data-menu]')).toHaveClass(/otwarta/);
    await page.locator('[data-menu] .pasek__logo').click();
    await expect(page.locator('[data-menu]')).not.toHaveClass(/otwarta/);
    await expect(html).not.toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    expect(await tenSam()).toBe(true);
    expect(await y(page)).toBe(0);
  });

  test('dotyk: zmiana wysokości okna (pasek adresu) niczego nie przesuwa', async ({ page }) => {
    await page.goto('');
    await page.locator('[data-dalej]').click();
    await expect(page.locator('html')).toHaveClass(/bez-okladki/);
    await stoiDotyk(page);
    await przewinZZewnatrz(page, 500);
    const przed = await celTop(page);
    const { width, height } = page.viewportSize()!;
    await page.setViewportSize({ width, height: height - 56 });
    await page.waitForTimeout(400);
    expect(await y(page)).toBe(500);
    expect(await celTop(page)).toBe(przed);
  });
});
