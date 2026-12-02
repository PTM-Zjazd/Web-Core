/**
 * Zrzuty ekranu do raportów (1440 px i 390 px, cała strona) z gotowego builda.
 *
 *   npm run build
 *   node scripts/zrzuty.mjs <katalog> <ścieżka> [<ścieżka> …]
 *   node scripts/zrzuty.mjs ../Budowa/zrzuty-v4/czesc-1 "" program "program/?teraz=2027-09-08T10:50"
 *
 * Ścieżki względem /Web-Core/. Uruchamia własny `astro preview` (port 4329) i zamyka go na końcu.
 * Używa Chrome zainstalowanego w systemie (channel 'chrome'), więc nie pobiera przeglądarki.
 * Dopisek „#ciemny” na końcu ścieżki robi zrzut w trybie ciemnym (?motyw=ciemny).
 * „~kotwica” dodaje kotwicę do adresu (np. otwarty panel: program?teraz=…~w-sesje-2-1030) – wtedy
 * zrzut obejmuje tylko widok okna. „@nazwa” na końcu ustala nazwę pliku. „$klucz,klucz” wypełnia
 * „Mój plan” (localStorage fmp11-plan) przed wejściem na stronę, np. 'program/moj-plan$W2,R018@plan'.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [katalog, ...sciezki] = process.argv.slice(2);
if (!katalog || sciezki.length === 0) {
  console.error('Użycie: node scripts/zrzuty.mjs <katalog> <ścieżka> [<ścieżka> …]');
  process.exit(1);
}
mkdirSync(katalog, { recursive: true });

const PORT = 4329;
const podglad = spawn('npx', ['astro', 'preview', '--port', String(PORT), '--host', '127.0.0.1'], { shell: true, stdio: 'pipe' });
await new Promise((ok, blad) => {
  const zegar = setTimeout(() => blad(new Error('astro preview nie wystartował')), 30_000);
  podglad.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(zegar);
      ok();
    }
  });
});

const przegladarka = await chromium.launch({ channel: 'chrome' });
const SZEROKOSCI = [
  { nazwa: '1440', viewport: { width: 1440, height: 900 }, isMobile: false },
  { nazwa: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];

try {
  for (const wpis of sciezki) {
    const [bezNazwy = '', wlasnaNazwa] = wpis.split('@');
    const [bezPlanu = '', plan] = bezNazwy.split('$');
    const [zKotwica = '', motyw] = bezPlanu.split('#');
    const [sciezka = '', kotwica] = zKotwica.split('~');
    for (const s of SZEROKOSCI) {
      const kontekst = await przegladarka.newContext({
        viewport: s.viewport,
        isMobile: s.isMobile,
        hasTouch: s.hasTouch ?? false,
        deviceScaleFactor: 1,
        locale: 'pl-PL',
        timezoneId: 'Europe/Warsaw',
        colorScheme: motyw === 'ciemny' ? 'dark' : 'light',
        reducedMotion: 'reduce',
      });
      if (plan) await kontekst.addInitScript((klucze) => localStorage.setItem('fmp11-plan', JSON.stringify(klucze)), plan.split(','));
      const strona = await kontekst.newPage();
      // trailingSlash: 'always' – „program” i „program?x” dostają ukośnik przed zapytaniem.
      const [droga, zapytanie] = sciezka.split('?');
      const zUkosnikiem = droga === '' || droga.endsWith('/') ? droga : `${droga}/`;
      const adres = new URL(`http://127.0.0.1:${PORT}/Web-Core/${zUkosnikiem}${zapytanie ? `?${zapytanie}` : ''}`);
      if (motyw) adres.searchParams.set('motyw', motyw);
      if (kotwica) adres.hash = kotwica;
      await strona.goto(adres.href, { waitUntil: 'networkidle' });
      await strona.evaluate(() => document.fonts.ready);
      // Obrazy z loading="lazy" ładują się dopiero przy przewinięciu – przewijamy całą stronę.
      await strona.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((ok) => setTimeout(ok, 60));
        }
        window.scrollTo(0, 0);
      });
      await strona.waitForLoadState('networkidle');
      const slug = wlasnaNazwa ?? (sciezka.replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\//g, '-') || 'glowna') + (motyw ? `-${motyw}` : '');
      const plik = join(katalog, `${slug}__${s.nazwa}.png`);
      await strona.screenshot({ path: plik, fullPage: !kotwica });
      console.log(plik);
      await kontekst.close();
    }
  }
} finally {
  await przegladarka.close();
  if (process.platform === 'win32' && podglad.pid) spawnSync('taskkill', ['/pid', String(podglad.pid), '/T', '/F']);
  else podglad.kill();
}
process.exit(0);
