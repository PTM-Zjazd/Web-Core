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

/** Adres API backendu (Google Apps Script). Pusty, dopóki backend nie działa. */
export const API_URL = '';

/**
 * Dokąd prowadzi rejestracja. 'panel' to nasz panel uczestnika.
 * Pozostałe wartości to plan B: gotowy formularz zapisujący do tego samego Arkusza.
 */
export type CelRejestracji = 'panel' | 'tally' | 'fillout' | 'google-forms';
export const REGISTRATION_TARGET: CelRejestracji = 'panel';

/** Adres formularza dla planu B. Przy 'panel' zostaje pusty. */
export const REGISTRATION_FORM_URL = '';

/**
 * Faza wdrożenia. Zmienia przycisk w nagłówku:
 * 1 – „Ważne daty”, 2 – „Zarejestruj się”, 3 – „Mój panel”, 4 – „Program”.
 */
export type Faza = 1 | 2 | 3 | 4;
export const FAZA: Faza = 1;

/**
 * Katalog z treściami z CMS (repozytorium Web-Tresci), względem katalogu Web-Core.
 * Lokalnie i w CI oba repozytoria leżą obok siebie.
 */
export const TRESCI_DIR = '../Web-Tresci';

/** Czy wyszukiwarki mogą indeksować stronę. Wyłączone do startu fazy 1. */
export const INDEKSOWANIE = false;
