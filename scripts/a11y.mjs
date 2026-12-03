// Testy dostępności (pa11y-ci, WCAG 2.1 AA) na zbudowanej stronie.
//
// Użycie: npm run build && npm run test:a11y
// Przeglądarka dla pa11y (jednorazowo): npx puppeteer browsers install chrome
//
// Skrypt znajduje wszystkie strony w dist/, uruchamia `astro preview`
// i przekazuje listę adresów do pa11y-ci. Panel CMS (/admin/) pomijamy:
// to gotowa aplikacja Sveltia, a nie nasza strona.
//
// Strony sesji (jeden szablon) sprawdzamy na próbce: pierwsza sesja i sesja edukacyjna z danych
// testowych. Gdy strona działa na danych z backendu i tych identyfikatorów nie ma, bierzemy
// pierwsze strony z listy.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { preview } from 'astro';
import { BASE } from '../src/config.ts';

const DIST = 'dist';
const HOST = '127.0.0.1';
const PORT = 4329;
// admin – gotowa aplikacja Sveltia; logowanie – samo przekierowanie (meta refresh) do panelu uczestnika.
const POMIJANE = ['admin', 'logowanie'];

if (!existsSync(DIST)) {
  console.error('Brak katalogu dist/. Najpierw uruchom: npm run build');
  process.exit(1);
}

/** Wszystkie pliki .html w dist/ poza pomijanymi katalogami. */
function plikiHtml(katalog) {
  return readdirSync(katalog, { withFileTypes: true }).flatMap((wpis) => {
    const sciezka = join(katalog, wpis.name);
    if (wpis.isDirectory()) {
      const wzgledna = relative(DIST, sciezka).split(sep)[0];
      return POMIJANE.includes(wzgledna) ? [] : plikiHtml(sciezka);
    }
    return wpis.name.endsWith('.html') ? [sciezka] : [];
  });
}

const PROBKI = {
  'program/sesje/': ['S01', 'S12'],
  'en/program/sesje/': ['S01'],
};
const ZAPASOWO = 3;

const sciezki = plikiHtml(DIST)
  .map((plik) => relative(DIST, plik).split(sep).join('/'))
  .map((plik) => plik.replace(/(^|\/)index\.html$/, '$1'))
  .sort();

/** Strony spoza próbkowanych katalogów w całości, z próbkowanych – tylko próbka. */
const wybrane = sciezki.filter((s) => !Object.keys(PROBKI).some((k) => s.startsWith(k) && s !== k));
for (const [katalog, id] of Object.entries(PROBKI)) {
  const podstrony = sciezki.filter((s) => s.startsWith(katalog) && s !== katalog);
  const probka = podstrony.filter((s) => id.includes(s.slice(katalog.length).replace(/\/$/, '')));
  wybrane.push(...(probka.length > 0 ? probka : podstrony.slice(0, ZAPASOWO)));
}

const baza = BASE.replace(/\/$/, '');
const adres = (sciezka) => `http://${HOST}:${PORT}${baza}/${sciezka}`;
// Tryb ciemny (?motyw=ciemny – public/tryb.js) na stronach z każdego szablonu i w każdym kolorze działu
// (nagłówek podstrony, linki i przyciski w kolorze działu).
const CIEMNE = [
  '',
  'program/',
  'program/sesje/S01/',
  'program/abstrakty/',
  'program/nagrody/',
  'rejestracja/',
  'rejestracja/formularz/',
  'panel/',
  'uczestnicy/',
  'pobyt/',
  'pobyt/miejsce/',
  'pobyt/na-miejscu/',
  'o-forum/',
  'o-forum/komitet-naukowy/',
  'polityka-prywatnosci/',
];
// Telefon 360 px (najwęższy, który obsługujemy): strona główna, strona każdego działu i strona tekstowa.
const WASKIE = ['', 'program/', 'program/abstrakty/', 'rejestracja/', 'uczestnicy/', 'pobyt/', 'o-forum/', 'polityka-prywatnosci/'];
const TELEFON = { width: 360, height: 740 };
// Karuzele (oś czasu na głównej, bloki na stronie sesji) mają slajdy poza widokiem. axe nie mierzy
// kontrastu tekstu przyciętego przez przewijany kontener i zgłasza go jako „do sprawdzenia”, a pa11y
// domyślnie liczy to jako błąd. Na tych stronach takie zgłoszenia są ostrzeżeniami: slajdy widoczne
// (te same kolory i klasy) axe sprawdza normalnie, a każde zgłoszenie o zmierzonym kontraście dalej jest błędem.
const KARUZELE = (s) => s === '' || (s.startsWith('program/sesje/') && s !== 'program/sesje/');
const wpis = (s, dopisek = '', viewport = undefined) =>
  KARUZELE(s) || viewport
    ? { url: adres(s) + dopisek, ...(KARUZELE(s) && { levelCapWhenNeedsReview: 'warning' }), ...(viewport && { viewport }) }
    : adres(s) + dopisek;
const jest = (s) => sciezki.includes(s);
// Rejestracja i panel (frontend v4 – sam interfejs): stany, które pokazuje dopiero skrypt –
// błędy pod polami, krok z kodem, brak zgłoszenia, pola faktury.
const PANEL = [
  {
    url: `${adres('rejestracja/formularz/')}?stan=bledy`,
    actions: ['click element #rf-fa', 'click element form[data-formularz-rejestracji] button[type="submit"]', 'wait for element #rf-im[aria-invalid="true"] to be visible'],
  },
  {
    url: `${adres('panel/logowanie/')}?stan=kod`,
    actions: ['set field #rf-lm to uczestnik1@example.org', 'click element form[data-logowanie-email] button[type="submit"]', 'wait for element #rf-lk to be visible'],
  },
  {
    url: `${adres('panel/logowanie/')}?stan=brak`,
    actions: ['set field #rf-lm to nowy@example.org', 'click element form[data-logowanie-email] button[type="submit"]', 'wait for element [data-brak] to be visible'],
  },
  {
    url: `${adres('panel/referat/')}?stan=bledy`,
    actions: ['click element form[data-referat] button[type="submit"]', 'wait for element #rf-rt[aria-invalid="true"] to be visible'],
    viewport: TELEFON,
  },
  // Abstrakty na telefonie (frontend v5, część 7): osoba rozwinięta w miejscu, jasny i ciemny motyw.
  ...['#rozwinieta', '?motyw=ciemny#rozwinieta'].map((dopisek) => ({
    url: `${adres('program/abstrakty/')}${dopisek}`,
    actions: ['click element .b-lista li:nth-child(2) .bm-os', 'wait for element .bm-otwarty .bm-szcz to be visible'],
    viewport: TELEFON,
  })),
];

// A11Y_TYLKO=panel npm run test:a11y – tylko adresy pasujące do wyrażenia (szybkie sprawdzenie).
const filtr = process.env.A11Y_TYLKO ? new RegExp(process.env.A11Y_TYLKO) : null;
const wszystkie = [
  ...wybrane.sort().map((s) => wpis(s)),
  ...CIEMNE.filter(jest).map((s) => wpis(s, '?motyw=ciemny')),
  ...WASKIE.filter(jest).map((s) => wpis(s, '#360', TELEFON)),
  ...WASKIE.filter(jest).map((s) => wpis(s, '?motyw=ciemny#360', TELEFON)),
  ...PANEL,
];
const adresy = filtr ? wszystkie.filter((a) => filtr.test(typeof a === 'string' ? a : a.url)) : wszystkie;

const konfiguracja = {
  defaults: {
    standard: 'WCAG2AA',
    runners: ['axe', 'htmlcs'],
    // Wyniki axe „do sprawdzenia” (incomplete) – np. kontrast tekstu na zdjęciu lub gradiencie banera,
    // którego axe nie umie policzyć – jako ostrzeżenia, nie błędy (pa11y 9 domyślnie liczy je jako błędy).
    // Naruszenia, które axe stwierdził, nadal są błędami.
    levelCapWhenNeedsReview: 'warning',
    timeout: 60000,
    // Pomijamy zgłoszenia z elementów czysto wizualnych: svg[aria-hidden] to rysunki-motywy
    // (dekoracja, WCAG 1.4.3 jej nie obejmuje).
    hideElements: 'svg[aria-hidden="true"]',
    // Na runnerach Ubuntu 24.04 sandbox Chrome blokuje AppArmor. Testujemy tylko własne strony z localhost.
    // Animacje wyłączone (prefers-reduced-motion): pa11y mierzy zaraz po załadowaniu, więc pojawiający się
    // tekst na pierwszym ekranie łapałby w połowie przejścia. Stan końcowy jest ten sam co bez animacji.
    chromeLaunchConfig: { args: ['--force-prefers-reduced-motion', ...(process.env.CI ? ['--no-sandbox'] : [])] },
  },
  urls: adresy,
};

const katalogTymczasowy = mkdtempSync(join(tmpdir(), 'pa11y-'));
const plikKonfiguracji = join(katalogTymczasowy, 'pa11yci.json');
writeFileSync(plikKonfiguracji, JSON.stringify(konfiguracja, null, 2));

const require = createRequire(import.meta.url);
const pakiet = require.resolve('pa11y-ci/package.json');
const bin = join(dirname(pakiet), JSON.parse(readFileSync(pakiet, 'utf8')).bin['pa11y-ci']);

console.log(
  `pa11y-ci: ${adresy.length} adresów (z ${sciezki.length} stron; sesje na próbce, wybrane także w trybie ciemnym` +
    `; stany formularzy rejestracji i panelu: ${PANEL.length})`,
);
// Serwer działa w tym procesie, więc pa11y-ci uruchamiamy asynchronicznie
// (spawnSync zablokowałby serwer i test by się zawiesił).
const serwer = await preview({ logLevel: 'warn', server: { host: HOST, port: PORT } });
let kod = 1;
try {
  kod = await new Promise((gotowe, blad) => {
    const proces = spawn(process.execPath, [bin, '--config', plikKonfiguracji], { stdio: 'inherit' });
    proces.on('error', blad);
    proces.on('exit', (status) => gotowe(status ?? 1));
  });
} finally {
  await serwer.stop();
}
process.exit(kod);
