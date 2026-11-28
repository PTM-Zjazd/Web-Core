// Testy dostępności (pa11y-ci, WCAG 2.1 AA) na zbudowanej stronie.
//
// Użycie: npm run build && npm run test:a11y
// Przeglądarka dla pa11y (jednorazowo): npx puppeteer browsers install chrome
//
// Skrypt znajduje wszystkie strony w dist/, uruchamia `astro preview`
// i przekazuje listę adresów do pa11y-ci. Panel CMS (/admin/) pomijamy:
// to gotowa aplikacja Sveltia, a nie nasza strona.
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

const baza = BASE.replace(/\/$/, '');
const adresy = plikiHtml(DIST)
  .map((plik) => relative(DIST, plik).split(sep).join('/'))
  .map((plik) => plik.replace(/(^|\/)index\.html$/, '$1'))
  .map((sciezka) => `http://${HOST}:${PORT}${baza}/${sciezka}`)
  .sort();

const konfiguracja = {
  defaults: {
    standard: 'WCAG2AA',
    runners: ['axe', 'htmlcs'],
    timeout: 60000,
    // Na runnerach Ubuntu 24.04 sandbox Chrome blokuje AppArmor. Testujemy tylko własne strony z localhost.
    chromeLaunchConfig: { args: process.env.CI ? ['--no-sandbox'] : [] },
  },
  urls: adresy,
};

const katalogTymczasowy = mkdtempSync(join(tmpdir(), 'pa11y-'));
const plikKonfiguracji = join(katalogTymczasowy, 'pa11yci.json');
writeFileSync(plikKonfiguracji, JSON.stringify(konfiguracja, null, 2));

const require = createRequire(import.meta.url);
const pakiet = require.resolve('pa11y-ci/package.json');
const bin = join(dirname(pakiet), JSON.parse(readFileSync(pakiet, 'utf8')).bin['pa11y-ci']);

console.log(`pa11y-ci: ${adresy.length} stron`);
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
