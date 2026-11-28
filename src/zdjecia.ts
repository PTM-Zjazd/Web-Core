/**
 * Zdjęcia na stronie: motyw Gdańska jako tło (paski działów, pierwszy ekran, miniatury w menu i kafelki).
 *
 * Na razie zdjęcia testowe z makiety, bez sprawdzonych licencji: leżą tylko lokalnie w public/img/test/
 * (katalog w .gitignore) i pokazują się przy ZDJECIA_TESTOWE w src/config.ts. Bez nich – granatowa
 * zaślepka z podpisem „zdjęcie”. Docelowe zdjęcia (z licencją i autorem) wejdą w to samo miejsce.
 *
 * Kadr = plik + `object-position` + podpis. Każda podstrona ma własny kadr motywu swojego działu.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, ZDJECIA_TESTOWE } from './config';
import type { KluczDzialu, KluczStrony } from './i18n/pl';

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
  /** Podpis kursywą w rogu paska. */
  podpis?: string;
}

/** Pasek zdjęcia na górze podstrony. Strona bez wpisu nie ma paska. */
export const paski: Partial<Record<KluczStrony, Kadr>> = {
  program: { plik: 'niebo', pozycja: 'center 30%', podpis: 'Gwiazdozbiory z atlasu Heweliusza, 1690' },
  'program/sesje': { plik: 'niebo', pozycja: 'center 75%', podpis: 'Gwiazdozbiory z atlasu Heweliusza, 1690' },
  'program/plenarne': { plik: 'herkules', pozycja: 'center 25%', podpis: 'Herkules, atlas Heweliusza, 1690' },
  'program/ksiega': { plik: 'kasjopeja', pozycja: 'center 22%', podpis: 'Kasjopeja, atlas Heweliusza, 1690' },
  'program/wydarzenia': { plik: 'gradowa', pozycja: 'center 55%', podpis: 'Góra Gradowa, dziś Hevelianum' },
  'program/moj-plan': { plik: 'niebo', pozycja: 'center 50%', podpis: 'Gwiazdozbiory z atlasu Heweliusza, 1690' },
  'program/wystapienia': { plik: 'niebo', pozycja: 'center 60%', podpis: 'Gwiazdozbiory z atlasu Heweliusza, 1690' },
  rejestracja: { plik: 'brama', pozycja: 'center 40%', podpis: 'Złota Brama na Drodze Królewskiej' },
  aktualnosci: { plik: 'instrumenty', pozycja: 'center 55%', podpis: 'Dawne instrumenty pomiarowe · Gdańsk, miasto Fahrenheita' },
  pobyt: { plik: 'panorama', pozycja: 'center 62%', podpis: 'Motława i Główne Miasto' },
  'pobyt/dojazd': { plik: 'panorama', pozycja: 'center 25%', podpis: 'Główne Miasto znad Motławy' },
  'pobyt/noclegi': { plik: 'hero', pozycja: 'center 60%', podpis: 'Motława o zachodzie' },
  'pobyt/gdansk': { plik: 'dluga', pozycja: 'center 35%', podpis: 'Ulica Długa nocą' },
  'o-forum': { plik: 'artus', pozycja: 'center 40%', podpis: 'Dwór Artusa i fontanna Neptuna' },
  'o-forum/komitet-naukowy': { plik: 'artus', pozycja: '10% 35%', podpis: 'Dwór Artusa, fasada' },
  'o-forum/komitet-organizacyjny': { plik: 'artus', pozycja: '70% 30%', podpis: 'Dwór Artusa i kamienice Długiego Targu' },
  'o-forum/organizatorzy': { plik: 'artus', pozycja: '45% 85%', podpis: 'Fontanna Neptuna przed Dworem Artusa' },
  'o-forum/historia': { plik: 'artus', pozycja: '100% 60%', podpis: 'Dwór Artusa, kamienice obok' },
  'na-miejscu': { plik: 'neptun', pozycja: 'center 35%', podpis: 'Fontanna Neptuna nocą' },
};

/** Miniatury działów w menu. */
export const miniaturyMenu: Record<KluczDzialu, Kadr> = {
  '': { plik: 'hero' },
  program: { plik: 'niebo' },
  rejestracja: { plik: 'brama' },
  aktualnosci: { plik: 'instrumenty' },
  pobyt: { plik: 'panorama' },
  'o-forum': { plik: 'artus' },
  'na-miejscu': { plik: 'neptun' },
};

/** Kafelki „Więcej w programie” i podstrony Pobytu. */
export const kafelkiProgramu = {
  sesje: { plik: 'niebo', pozycja: 'center 80%' },
  plenarne: { plik: 'herkules' },
  ksiega: { plik: 'kasjopeja' },
  wydarzenia: { plik: 'gradowa' },
} satisfies Record<string, Kadr>;

export const kafelkiPobytu = {
  dojazd: { plik: 'panorama', pozycja: 'center 60%' },
  noclegi: { plik: 'hero' },
  gdansk: { plik: 'dluga', pozycja: 'center 35%' },
} satisfies Record<string, Kadr>;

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
