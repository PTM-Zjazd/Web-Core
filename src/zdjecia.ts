/**
 * Zdjęcia na stronie: motyw Gdańska jako tło (nagłówki podstron, pierwszy ekran, kafelki i spisy).
 *
 * Na razie zdjęcia testowe z makiety, bez sprawdzonych licencji: leżą tylko lokalnie w public/img/test/
 * (katalog w .gitignore) i pokazują się przy ZDJECIA_TESTOWE w src/config.ts. Bez nich – granatowa
 * zaślepka (tło w kolorze działu). Docelowe zdjęcia (z licencją i autorem) wejdą w to samo miejsce.
 *
 * Kadr = plik + `object-position`. Każda podstrona ma własny kadr motywu swojego działu; bez podpisów.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, ZDJECIA_TESTOWE } from './config';
import type { KluczStrony } from './i18n/pl';

/** Pliki w public/img/test/ (bez rozszerzenia .jpg) i to, co przedstawiają (tekst alternatywny). */
export const pliki = {
  'hero-tall': 'Nabrzeże Motławy w Gdańsku z Żurawiem o zachodzie słońca',
  hero: 'Nabrzeże Motławy w Gdańsku z Żurawiem o zachodzie słońca',
  niebo: 'Gwiazdozbiory z atlasu Heweliusza',
  herkules: 'Herkules z atlasu Heweliusza',
  kasjopeja: 'Kasjopeja z atlasu Heweliusza',
  gradowa: 'Góra Gradowa',
  brama: 'Złota Brama w Gdańsku',
  instrumenty: 'Dawne instrumenty pomiarowe',
  panorama: 'Motława i Główne Miasto',
  dluga: 'Ulica Długa nocą',
  artus: 'Dwór Artusa i fontanna Neptuna',
  neptun: 'Fontanna Neptuna nocą',
  heweliusz: 'Portret Jana Heweliusza',
} as const;

export type Plik = keyof typeof pliki;

export interface Kadr {
  plik: Plik;
  /** Wartość CSS object-position. */
  pozycja?: string;
}

/** Kadr nagłówka podstrony. Podstrona bez wpisu bierze kadr strony działu. */
export const paski: Partial<Record<KluczStrony, Kadr>> = {
  program: { plik: 'niebo', pozycja: 'center 30%' },
  'program/sesje': { plik: 'niebo', pozycja: 'center 75%' },
  'program/plenarne': { plik: 'herkules', pozycja: 'center 25%' },
  'program/nagrody': { plik: 'brama', pozycja: 'center 35%' },
  'program/edukacja': { plik: 'instrumenty', pozycja: 'center 55%' },
  'program/ksiega': { plik: 'kasjopeja', pozycja: 'center 22%' },
  'program/wydarzenia': { plik: 'gradowa', pozycja: 'center 55%' },
  'program/moj-plan': { plik: 'niebo', pozycja: 'center 50%' },
  'program/wystapienia': { plik: 'niebo', pozycja: 'center 60%' },
  rejestracja: { plik: 'brama', pozycja: 'center 40%' },
  uczestnicy: { plik: 'neptun', pozycja: 'center 72%' },
  'uczestnicy/lista': { plik: 'neptun', pozycja: '20% 85%' },
  'uczestnicy/prelegenci': { plik: 'neptun', pozycja: 'center 12%' },
  pobyt: { plik: 'panorama', pozycja: 'center 62%' },
  'pobyt/miejsce': { plik: 'artus', pozycja: 'center 28%' },
  'pobyt/dojazd': { plik: 'panorama', pozycja: 'center 25%' },
  'pobyt/noclegi': { plik: 'hero', pozycja: 'center 60%' },
  'pobyt/gdansk': { plik: 'dluga', pozycja: 'center 35%' },
  'pobyt/na-miejscu': { plik: 'neptun', pozycja: 'center 35%' },
  'o-forum': { plik: 'artus', pozycja: 'center 40%' },
  'o-forum/komitet-naukowy': { plik: 'artus', pozycja: '10% 35%' },
  'o-forum/komitet-organizacyjny': { plik: 'artus', pozycja: '70% 30%' },
  'o-forum/organizatorzy': { plik: 'artus', pozycja: '45% 85%' },
  'o-forum/historia': { plik: 'artus', pozycja: '100% 60%' },
};

/** Kafelki „Więcej w programie” i podstrony Pobytu. */
export const kafelkiProgramu = {
  sesje: { plik: 'niebo', pozycja: 'center 80%' },
  plenarne: { plik: 'herkules' },
  nagrody: { plik: 'brama', pozycja: 'center 30%' },
  edukacja: { plik: 'instrumenty' },
  ksiega: { plik: 'kasjopeja' },
  wydarzenia: { plik: 'gradowa' },
} satisfies Record<string, Kadr>;

export const kafelkiPobytu = {
  miejsce: { plik: 'artus', pozycja: 'center 30%' },
  dojazd: { plik: 'panorama', pozycja: 'center 60%' },
  noclegi: { plik: 'hero' },
  gdansk: { plik: 'dluga', pozycja: 'center 35%' },
  'na-miejscu': { plik: 'neptun', pozycja: 'center 35%' },
} satisfies Record<string, Kadr>;

/** Kafelki Uczestników: dwa kadry jednego zdjęcia (jak kafelki O Forum). */
export const kafelkiUczestnikow = {
  lista: { plik: 'neptun', x: '-2%', y: '-104%' },
  prelegenci: { plik: 'neptun', x: '-56%', y: '-4%' },
} satisfies Record<string, { plik: Plik; x: string; y: string }>;

/**
 * Kafelki O Forum: cztery kadry jednego zdjęcia. Zdjęcie ma 220% szerokości i wysokości kafelka,
 * a `x`, `y` przesuwają je (wartości CSS left/top).
 */
export const kafelkiOForum = {
  'komitet-naukowy': { plik: 'artus', x: '-8%', y: '-28%' },
  'komitet-organizacyjny': { plik: 'artus', x: '-112%', y: '-40%' },
  organizatorzy: { plik: 'artus', x: '-58%', y: '-112%' },
  historia: { plik: 'artus', x: '-40%', y: '-2%' },
} satisfies Record<string, { plik: Plik; x: string; y: string }>;

/** Zdjęcia wydarzeń towarzyszących w kolejności programu. */
export const zdjeciaWydarzen: Plik[] = ['neptun', 'brama', 'gradowa', 'artus'];

/** Czy w tym buildzie pokazujemy zdjęcia testowe (nigdy w CI). */
export const zdjeciaWlaczone = !process.env.CI && (ZDJECIA_TESTOWE || process.env.ZDJECIA_TESTOWE === '1');

const KATALOG = join(process.cwd(), 'public', 'img', 'test');
const baza = BASE.endsWith('/') ? BASE : `${BASE}/`;

/** Adres zdjęcia albo null, gdy zdjęcia są wyłączone lub pliku nie ma (strona pokazuje zaślepkę). */
export function adresZdjecia(plik: Plik): string | null {
  if (!zdjeciaWlaczone) return null;
  if (!existsSync(join(KATALOG, `${plik}.jpg`))) return null;
  return `${baza}img/test/${plik}.jpg`;
}
