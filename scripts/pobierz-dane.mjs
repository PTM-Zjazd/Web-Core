#!/usr/bin/env node
/**
 * Dane do builda z backendu (kontrakt API v3, pkt 4): akcja `build` z sekretem BUILD_SECRET,
 * potem `build_pdf` dla każdego przyjętego referatu z plikiem abstraktu.
 * Zapisuje dane/build/dane.json (kształt src/data/test/dane-testowe.json, tylko pola publiczne)
 * i public/abstrakty/*.pdf. Oba katalogi są w .gitignore: nic z tego nie trafia do repozytorium,
 * a PDF-y lądują w dist/abstrakty/ przy buildzie. Build czyta dane przez src/lib/dane.ts.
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
const KATALOG_PDF = join(KORZEN, 'public', 'abstrakty');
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
async function zapytaj(cialo) {
  const r = await fetch(url, {
    method: 'POST',
    // text/plain – bez preflight CORS, tak samo jak panel; Apps Script odpowiada przekierowaniem.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...cialo, sekret, wersja }),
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

/** Żądanie z ponowieniami przy błędach sieci i serwera. */
async function zPonowieniami(cialo) {
  for (let proba = 0; ; proba++) {
    try {
      return await zapytaj(cialo);
    } catch (e) {
      const opis = e?.name === 'TimeoutError' ? 'przekroczony czas' : e?.message?.startsWith('HTTP') || e?.ponow ? e.message : 'błąd sieci';
      const przerwa = PONOWIENIA_MS[proba];
      if (przerwa === undefined || e?.ponow === false) przerwij(`backend niedostępny (${opis}).`);
      console.log(`pobierz-dane: ${opis}, ponawiam za ${przerwa / 1000} s`);
      await czekaj(przerwa);
    }
  }
}

/** Kod błędu z kontraktu jest bezpieczny do logu; komunikat i dane – nie. */
function sprawdzOk(odp) {
  if (!odp || typeof odp !== 'object') przerwij('nieoczekiwana odpowiedź.');
  if (odp.ok !== true) {
    const kod = typeof odp.blad === 'string' && /^[a-z_]{1,40}$/.test(odp.blad) ? odp.blad : 'nieznany';
    przerwij(`backend odmówił: ${kod}${kod === 'brak_uprawnien' ? ' (sprawdź BUILD_SECRET)' : ''}.`);
  }
  return odp.dane ?? {};
}

const d = sprawdzOk(await zPonowieniami({ akcja: 'build' }));
const zlyKlucz = ['uczestnicy', 'sesje', 'referaty'].find((k) => !Array.isArray(d[k]));
if (zlyKlucz) przerwij(`w odpowiedzi brak listy „${zlyKlucz}”.`);

await mkdir(KATALOG, { recursive: true });
await writeFile(join(KATALOG, 'dane.json'), `${JSON.stringify(d, null, 2)}
`, { encoding: 'utf8', mode: 0o600 });

// Abstrakty PDF przyjętych referatów (nazwa pliku z danych, np. W0123.pdf).
await mkdir(KATALOG_PDF, { recursive: true });
let pdfy = 0;
for (const r of d.referaty) {
  if (typeof r.pdf !== 'string' || !/^[A-Za-z0-9_-]{1,40}.pdf$/.test(r.pdf)) continue;
  const p = sprawdzOk(await zPonowieniami({ akcja: 'build_pdf', id: r.id }));
  if (typeof p.pdf_base64 !== 'string') przerwij(`brak pliku abstraktu dla referatu ${String(r.id).slice(0, 12)}.`);
  await writeFile(join(KATALOG_PDF, r.pdf), Buffer.from(p.pdf_base64, 'base64'));
  pdfy++;
}
console.log(
  `pobierz-dane: zapisano dane/build/dane.json (uczestnicy: ${d.uczestnicy.length}, sesje: ${d.sesje.length}, referaty: ${d.referaty.length}) i ${pdfy} PDF-ów abstraktów.`,
);
