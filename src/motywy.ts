/**
 * Motywy graficzne w nagłówkach podstron.
 *
 * Każda grupa menu ma własny rysunek liniowy (plik src/components/motywy/rysunki.ts),
 * a każda podstrona pokazuje inny kadr tego samego rysunku. Rysunek ma 1600 × 320 jednostek,
 * kadr to okno 800 × 320 przesunięte w poziomie o `kadr` jednostek (0–800).
 *
 * Zmiana kadru podstrony: popraw liczbę w `kadry`. Nowa podstrona bez wpisu dostaje kadr 0.
 */
import type { KluczStrony } from './i18n/pl';

export type NazwaMotywu = 'zuraw' | 'gwiazdy' | 'bramy' | 'kolumna' | 'fale' | 'szczyty' | 'zegar';

/** Motyw działu: pierwszy człon adresu strony (np. 'program' dla 'program/harmonogram'). */
const motywDzialu: Record<string, NazwaMotywu> = {
  program: 'gwiazdy',
  rejestracja: 'bramy',
  aktualnosci: 'kolumna',
  pobyt: 'fale',
  'o-forum': 'szczyty',
  'na-miejscu': 'zegar',
};

/** Motyw stron spoza działów (FAQ, Kontakt, strony prawne, 404). */
const MOTYW_DOMYSLNY: NazwaMotywu = 'zuraw';

/** Przesunięcie kadru (0–800) dla każdej strony. */
export const kadry: Partial<Record<KluczStrony, number>> = {
  program: 0,
  'program/harmonogram': 120,
  'program/kalendarz': 260,
  'program/wystapienia': 400,
  'program/sesje': 540,
  'program/msc': 680,
  'program/plenarne': 800,
  'program/laureaci': 60,
  'program/dydaktyka': 330,
  'program/wydarzenia': 470,
  'program/moj-plan': 610,
  'program/ksiega': 190,

  rejestracja: 0,
  'rejestracja/jak-sie-zarejestrowac': 160,
  'rejestracja/wazne-daty': 320,
  'rejestracja/oplaty': 480,
  'rejestracja/zasady-sesji': 640,
  'rejestracja/zasady-wystapien': 800,
  'rejestracja/uczestnicy': 240,

  aktualnosci: 0,

  pobyt: 0,
  'pobyt/miejsce': 150,
  'pobyt/dojazd': 300,
  'pobyt/zakwaterowanie': 450,
  'pobyt/gdansk': 600,
  'pobyt/jedzenie': 750,
  'pobyt/alarmowe': 375,

  'o-forum': 0,
  'o-forum/historia': 200,
  'o-forum/komitet-naukowy': 400,
  'o-forum/komitet-organizacyjny': 600,
  'o-forum/partnerzy': 800,

  'na-miejscu': 400,

  faq: 120,
  kontakt: 520,
  panel: 300,
  'polityka-prywatnosci': 700,
  'deklaracja-dostepnosci': 40,
};

export interface UstawienieMotywu {
  motyw: NazwaMotywu;
  kadr: number;
}

/** Motyw i kadr dla strony. null (np. 404) – motyw domyślny. */
export function motywStrony(strona: KluczStrony | null): UstawienieMotywu {
  const dzial = strona?.split('/')[0] ?? '';
  return {
    motyw: motywDzialu[dzial] ?? MOTYW_DOMYSLNY,
    kadr: strona === null ? 0 : (kadry[strona] ?? 0),
  };
}
