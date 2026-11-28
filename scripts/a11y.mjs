// Testy dostępności (pa11y-ci, WCAG 2.1 AA) na zbudowanej stronie.
//
// Użycie: npm run build && npm run test:a11y
// Przeglądarka dla pa11y (jednorazowo): npx puppeteer browsers install chrome
//
// Skrypt znajduje wszystkie strony w dist/, uruchamia `astro preview`
// i przekazuje listę adresów do pa11y-ci. Panel CMS (/admin/) pomijamy:
// to gotowa aplikacja Sveltia, a nie nasza strona.
//
// Strony wystąpień i sesji (ponad 130, z dwóch szablonów) sprawdzamy na próbce:
// przypadki brzegowe z danych testowych (błąd LaTeX, długi tytuł, 6 autorów, odwołane,
// sesja z jednym wystąpieniem) i pierwszy wykład plenarny. Gdy strona działa na danych
// z backendu i tych identyfikatorów nie ma, bierzemy pierwsze strony z listy.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { preview } from 'astro';
import { BASE, TERMIN_FORUM, ZIARNO_DANYCH_TESTOWYCH } from '../src/config.ts';
import { generujPublikacje, przypadkiBrzegowe } from './dane-testowe/generator.ts';

const DIST = 'dist';
const HOST = '127.0.0.1';
const PORT = 4329;
const POMIJANE = ['admin'];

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

const brzegowe = przypadkiBrzegowe(
  generujPublikacje({ ziarno: ZIARNO_DANYCH_TESTOWYCH, od: TERMIN_FORUM.od, do: TERMIN_FORUM.do }),
);
const PROBKI = {
  'program/wystapienia/': [
    brzegowe.bladLatex,
    brzegowe.dlugiTytul,
    brzegowe.szesciuAutorow,
    brzegowe.dlugieNazwisko,
    brzegowe.odwolane,
    brzegowe.przeniesione,
    'p1',
  ],
  'program/sesje/': [brzegowe.sesjaEdukacyjna, 'sesja-testowa-1'],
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
// Tryb ciemny (?tryb=dark – public/tryb.js) na stronach z każdego szablonu i w każdym kolorze działu
// (nagłówek podstrony, linki i przyciski w kolorze działu).
const CIEMNE = [
  '',
  'program/',
  'program/sesje/sesja-testowa-1/',
  'program/wystapienia/p1/',
  'program/ksiega/',
  'program/nagrody/',
  'rejestracja/',
  'uczestnicy/',
  'uczestnicy/prelegenci/',
  'pobyt/',
  'pobyt/miejsce/',
  'pobyt/na-miejscu/',
  'o-forum/',
  'o-forum/komitet-naukowy/',
];
// Telefon 360 px (najwęższy, który obsługujemy): strona główna i strona każdego działu.
const WASKIE = ['', 'program/', 'rejestracja/', 'uczestnicy/', 'pobyt/', 'o-forum/'];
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
const adresy = [
  ...wybrane.sort().map((s) => wpis(s)),
  ...CIEMNE.filter(jest).map((s) => wpis(s, '?tryb=dark')),
  ...WASKIE.filter(jest).map((s) => wpis(s, '#360', TELEFON)),
  ...WASKIE.filter(jest).map((s) => wpis(s, '?tryb=dark#360', TELEFON)),
];

const konfiguracja = {
  defaults: {
    standard: 'WCAG2AA',
    runners: ['axe', 'htmlcs'],
    timeout: 60000,
    // Pomijamy zgłoszenia z elementów ukrytych przed czytnikami ekranu i czysto wizualnych:
    // - .katex-html: wzór złożony z pojedynczych znaków (axe nie umie ocenić kontrastu tak krótkich
    //   tekstów); czytniki dostają wersję MathML (.katex-mathml), którą testujemy. Kolor wzoru = kolor tekstu.
    // - svg[aria-hidden]: rysunki-motywy (dekoracja, WCAG 1.4.3 jej nie obejmuje).
    // - akapit abstraktu z SVG KaTeX-a (np. \sqrt): kreska pierwiastka to ścieżka szeroka na 400em,
    //   przycięta przez .hide-tail; siatka axe bierze jej nieprzycięty prostokąt i uznaje, że zasłania
    //   tekst za wzorem („bgOverlap”, do sprawdzenia). Kolory akapitu są te same co w innych akapitach.
    hideElements: '.katex-html, svg[aria-hidden="true"], .abstrakt p:has(.katex svg)',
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

console.log(`pa11y-ci: ${adresy.length} adresów (z ${sciezki.length} stron; wystąpienia i sesje na próbce, wybrane także w trybie ciemnym)`);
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
