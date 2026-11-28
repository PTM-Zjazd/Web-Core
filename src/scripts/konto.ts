/**
 * Stan zalogowania na stronach publicznych, lekko i bez obciążania API.
 *
 * - Czyta token `fmp-sesja` i zapisany stan `fmp-stan` ({email, nastepny_krok, oszczedny, zapisano}).
 * - Menu (szuflada i pasek na komputerze): „Mój panel” i adres e-mail zamiast „Zarejestruj się /
 *   Zaloguj się”. Klasy zalogowany / z-krokiem na <html> stawia wcześniej public/tryb.js; tu się je
 *   tylko uzgadnia (np. po wylogowaniu w innej karcie).
 * - Strona główna: „Twój następny krok: …” z linkiem do panelu zamiast „Najbliższy termin”. Tylko tu
 *   stan odświeża się z API (akcja `stan`), najwyżej raz na 6 godzin. Inne strony API nie wołają.
 * Teksty z API wyłącznie przez textContent.
 */
import { dataPelna } from '../lib/czas';
import { KLUCZ_SESJI, KLUCZ_STANU, stanZapisany, token, ZDARZENIE_KONTA, zapiszStan, type ZapisanyStan } from '../lib/sesja';

const ODSWIEZANIE_MS = 6 * 3600 * 1000;
const root = document.documentElement;
const linkKroku = document.querySelector<HTMLAnchorElement>('[data-nastepny-krok-link]');
// W HTML link ma tekst „Mój panel” (akapit i tak jest ukryty bez kroku – pusty link byłby błędem dostępności).
const adresPanelu = linkKroku?.dataset.panel ?? '';
const tekstLinku = linkKroku?.textContent ?? '';

/** „Wyślij zgłoszenie udziału – do 31 lipca”; bez powtórzenia, gdy tekst już ma tę datę. */
function opisKroku(k: NonNullable<ZapisanyStan['nastepny_krok']>): string {
  if (!k.termin || !/^\d{4}-\d{2}-\d{2}$/.test(k.termin)) return k.tekst;
  const dzien = dataPelna(k.termin).replace(/\s\d{4}$/, '');
  return k.tekst.includes(dzien) ? k.tekst : `${k.tekst} – do ${dzien}`;
}

function pokaz(): void {
  const zalogowany = token() !== null;
  const s = zalogowany ? stanZapisany() : null;
  const krok = s?.nastepny_krok ?? null;
  root.classList.toggle('zalogowany', zalogowany);
  root.classList.toggle('z-krokiem', krok !== null);
  for (const el of document.querySelectorAll<HTMLElement>('[data-konto-email]')) el.textContent = s?.email ?? '';
  if (linkKroku) {
    linkKroku.textContent = krok ? opisKroku(krok) : tekstLinku;
    // Tylko kotwica sekcji panelu (#zgloszenie, #referaty, #oplata) – nic spoza strony.
    const kotwica = krok?.link && /^#[a-z-]{1,40}$/.test(krok.link) ? krok.link : '';
    linkKroku.href = adresPanelu + kotwica;
  }
}

async function odswiez(): Promise<void> {
  const { api } = await import('../lib/api');
  try {
    const s = await api('stan');
    zapiszStan({ email: s.email, nastepny_krok: s.nastepny_krok, oszczedny: s.oszczedny });
  } catch {
    // sesja_wygasla / brak_sesji czyści klucze w api.ts; inne błędy (sieć, panel wyłączony) – zostaje stary stan.
  }
  pokaz();
}

pokaz();
if (linkKroku && token()) {
  const s = stanZapisany();
  if (!s || Date.now() - s.zapisano > ODSWIEZANIE_MS) void odswiez();
}

// Stan zapisany w tej karcie (panel po wczytaniu `stan`, wylogowanie).
window.addEventListener(ZDARZENIE_KONTA, pokaz);
// Wylogowanie albo logowanie w innej karcie, powrót przyciskiem „wstecz” (bfcache).
window.addEventListener('storage', (e) => {
  if (e.key === null || e.key === KLUCZ_SESJI || e.key === KLUCZ_STANU) pokaz();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) pokaz();
});
