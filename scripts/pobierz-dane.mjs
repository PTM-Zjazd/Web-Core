#!/usr/bin/env node
/**
 * Dane do builda z backendu (tryb API 'live'): akcja `build` z sekretem BUILD_SECRET (schema/api.md).
 * Zapisuje odpowiedź do dane/build/ – uczestnicy.json, sesje.json, publikacja.json, terminy.json.
 * Katalog dane/ jest w .gitignore: te pliki nigdy nie trafiają do repozytorium ani do dist/.
 * Build (src/data/dane-builda.ts) czyta je, sprawdza schematem i porównuje terminy z Ważnymi datami.
 *
 * Uruchamia go krok workflow, który jako jedyny dostaje sekret; lokalnie tylko administrator.
 * Sekret idzie wyłącznie w ciele żądania. Odpowiedź NIE trafia do logu: wypisujemy tylko liczby
 * rekordów albo kod błędu z kontraktu (np. brak_uprawnien), nigdy treść.
 *
 * Zmienne środowiska: API_URL (albo PUBLIC_API_URL) – adres wdrożenia …/exec; BUILD_SECRET.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KORZEN = join(dirname(fileURLToPath(import.meta.url)), '..');
const KATALOG = join(KORZEN, 'dane', 'build');
const PONOWIENIA_MS = [2000, 5000, 10000];
const LIMIT_CZASU_MS = 60_000;

function przerwij(komunikat) {
  console.error(`::error::pobierz-dane: ${komunikat}`);
  process.exit(1);
}

const adres = process.env.API_URL || process.env.PUBLIC_API_URL || '';
const sekret = process.env.BUILD_SECRET || '';
if (!adres) przerwij('brak API_URL (zmienna repozytorium).');
if (!sekret) przerwij('brak BUILD_SECRET (sekret repozytorium).');
let url;
try {
  url = new URL(adres);
} catch {
  przerwij('API_URL nie jest poprawnym adresem.');
}
// http tylko dla lokalnej makiety backendu w testach (127.0.0.1 / localhost).
const lokalny = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
if (url.protocol !== 'https:' && !(lokalny && url.protocol === 'http:')) przerwij('API_URL musi zaczynać się od https://.');

const { wersja } = JSON.parse(await readFile(join(KORZEN, 'schema', 'pola.json'), 'utf8'));
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));

/** Jedno żądanie: zwraca sparsowaną odpowiedź albo rzuca Error z bezpiecznym opisem (bez treści). */
async function zapytaj() {
  const r = await fetch(url, {
    method: 'POST',
    // text/plain – bez preflight CORS, tak samo jak panel; Apps Script odpowiada przekierowaniem.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ akcja: 'build', sekret, wersja }),
    redirect: 'follow',
    signal: AbortSignal.timeout(LIMIT_CZASU_MS),
  });
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { ponow: r.status >= 500 || r.status === 429 });
  try {
    return await r.json();
  } catch {
    throw Object.assign(new Error('odpowiedź nie jest JSON-em'), { ponow: true });
  }
}

let odp;
for (let proba = 0; ; proba++) {
  try {
    odp = await zapytaj();
    break;
  } catch (e) {
    const opis = e?.name === 'TimeoutError' ? 'przekroczony czas' : e?.message?.startsWith('HTTP') || e?.ponow ? e.message : 'błąd sieci';
    const przerwa = PONOWIENIA_MS[proba];
    if (przerwa === undefined || e?.ponow === false) przerwij(`backend niedostępny (${opis}).`);
    console.log(`pobierz-dane: ${opis}, ponawiam za ${przerwa / 1000} s`);
    await czekaj(przerwa);
  }
}

if (!odp || typeof odp !== 'object') przerwij('nieoczekiwana odpowiedź.');
if (odp.ok !== true) {
  // Kod błędu z kontraktu jest bezpieczny do logu; komunikat i dane – nie.
  const kod = typeof odp.blad === 'string' && /^[a-z_]{1,40}$/.test(odp.blad) ? odp.blad : 'nieznany';
  przerwij(`backend odmówił: ${kod}${kod === 'brak_uprawnien' ? ' (sprawdź BUILD_SECRET)' : ''}.`);
}

const d = odp.dane ?? {};
const zlyKlucz = ['publikacja', 'sesje', 'uczestnicy'].find((k) => !Array.isArray(d[k]));
if (zlyKlucz) przerwij(`w odpowiedzi brak listy „${zlyKlucz}”.`);
if (!d.terminy || typeof d.terminy !== 'object' || Array.isArray(d.terminy)) przerwij('w odpowiedzi brak obiektu „terminy”.');

await mkdir(KATALOG, { recursive: true });
const pliki = { uczestnicy: d.uczestnicy, sesje: d.sesje, publikacja: d.publikacja, terminy: d.terminy };
for (const [nazwa, tresc] of Object.entries(pliki)) {
  await writeFile(join(KATALOG, `${nazwa}.json`), `${JSON.stringify(tresc, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
}
console.log(
  `pobierz-dane: zapisano dane/build/ (uczestnicy: ${d.uczestnicy.length}, sesje: ${d.sesje.length}, wystąpienia: ${d.publikacja.length}).`,
);
