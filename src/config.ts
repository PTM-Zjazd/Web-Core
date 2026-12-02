/**
 * Jedno miejsce na ustawienia strony.
 *
 * Zmiana domeny: ustaw SITE_URL na nową domenę, a BASE na '/'.
 * Polskie adresy podstron się nie zmienią.
 */

/** Adres strony bez ścieżki. Na razie GitHub Pages organizacji. */
export const SITE_URL = 'https://ptm-zjazd.github.io';

/** Ścieżka bazowa. Na GitHub Pages to nazwa repozytorium, przy własnej domenie '/'. */
export const BASE = '/Web-Core';

/**
 * API panelu uczestnika (kontrakt: schema/api.md + schema/kontrakt-api-v3.md).
 *
 * Frontend v4: rejestracja i panel to na razie sam interfejs (podgląd na danych testowych, bez wywołań
 * API). Klienta API dopiszemy przy podłączaniu backendu v3; ustawienia poniżej zostają na ten moment.
 *
 * API_TRYB – 'mock': atrapa w przeglądarce (src/lib/api-mock.ts, dane testowe, bez backendu);
 *            'live': wdrożenie Apps Script pod API_URL. Przełączenie jednym ustawieniem: zmienna
 *            repozytorium API_TRYB = live (workflow podaje ją jako PUBLIC_API_TRYB), lokalnie
 *            PUBLIC_API_TRYB=live w pliku .env (poza gitem).
 * API_URL  – adres wdrożenia (…/exec), zmienna repozytorium API_URL (nie sekret), w buildzie
 *            PUBLIC_API_URL. W trybie 'live' build bez adresu się przerywa (astro.config.ts).
 */
export type TrybApi = 'mock' | 'live';
// import.meta.env bywa puste przy wczytywaniu astro.config.ts – wtedy tryb domyślny.
const srodowisko = (import.meta.env ?? {}) as Record<string, string | undefined>;
export const API_TRYB: TrybApi = srodowisko.PUBLIC_API_TRYB === 'live' ? 'live' : 'mock';
export const API_URL: string = srodowisko.PUBLIC_API_URL ?? '';

/**
 * Dokąd prowadzi rejestracja. 'panel' to nasz panel uczestnika.
 * Pozostałe wartości to plan B: gotowy formularz zapisujący do tego samego Arkusza.
 */
export type CelRejestracji = 'panel' | 'tally' | 'fillout' | 'google-forms';
export const REGISTRATION_TARGET: CelRejestracji = 'panel';

/** Adres formularza dla planu B. Przy 'panel' zostaje pusty. */
export const REGISTRATION_FORM_URL = '';

/**
 * Katalog z treściami z CMS (repozytorium Web-Tresci), względem katalogu Web-Core.
 * Lokalnie i w CI oba repozytoria leżą obok siebie.
 */
export const TRESCI_DIR = '../Web-Tresci';

/** Czy wyszukiwarki mogą indeksować stronę. Wyłączone do startu fazy 1. */
export const INDEKSOWANIE = false;

/** Baner „Strona w budowie – dane testowe” nad nagłówkiem każdej strony. */
export const BANER_TESTOWY = false;

/**
 * Zdjęcia testowe z makiety (bez licencji – tylko lokalnie, nigdy w repozytorium).
 *
 * false – zamiast zdjęć granatowe zaślepki z podpisem „zdjęcie”.
 * true – zdjęcia z public/img/test/ (katalog w .gitignore; kopiuje je `npm run zdjecia-testowe`
 *        z ../makiety/podglad-telefon/img). Brakujący plik i tak daje zaślepkę.
 *
 * Lokalnie można też nie zmieniać pliku: `npm run dev:zdjecia` (zmienna ZDJECIA_TESTOWE=1).
 * W CI zdjęcia są zawsze wyłączone, a workflow sprawdza, że w dist/ nie ma katalogu img/test/.
 */
export const ZDJECIA_TESTOWE: boolean = false;

/**
 * Termin Forum (daty w strefie Europe/Warsaw). Linia „teraz” i dni programu biorą daty stąd.
 * `testowy: true` – zmyślony tydzień danych testowych.
 */
export const TERMIN_FORUM = { od: '2027-09-06', do: '2027-09-10', testowy: true } as const;

/**
 * Zakres dat przyjazdu i wyjazdu w formularzu rejestracji: tyle dni przed pierwszym i po ostatnim dniu
 * Forum (termin „forum” w Ważnych datach). W Arkuszu to samo ustawiają Ustawienia.pobyt_od i pobyt_do.
 */
export const POBYT_WOKOL_FORUM = { przed: 7, po: 7 } as const;

/** Miejsce wykładów (budynek i adres). Puste – strona pisze, że adres podamy wkrótce. */
export const MIEJSCE_OBRAD = '';

/** Adres e-mail Forum. Pusty – strona pisze, że adres podamy wkrótce (bez linku mailto). */
export const EMAIL_KONTAKTOWY = '';

/** Ziarno generatora danych testowych (scripts/dane-testowe). Ta sama liczba daje te same dane. */
export const ZIARNO_DANYCH_TESTOWYCH = 2027;

/**
 * Awatary (rysowane portrety testowe albo zdjęcia) na listach uczestników i prelegentów z sesji.
 * Decyzja o zdjęciach na tych listach jest otwarta – false wyłącza awatary w obu listach.
 * Uczestnicy nie wgrywają zdjęć; prawdziwe zdjęcia przewidujemy tylko dla prelegentów plenarnych,
 * laureatów i komitetów (CMS).
 */
export const awataryNaListach: boolean = true;

/**
 * Portrety testowe: rysowane SVG (komponent PortretTestowy) zamiast zdjęć osób bez pola `zdjecie`.
 * Tylko przy danych testowych – przy prawdziwych danych osoba bez zdjęcia dostaje zaślepkę.
 */
export const PORTRETY_TESTOWE: boolean = true;
