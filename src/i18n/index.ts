import { getRelativeLocaleUrl } from 'astro:i18n';
import { pl, type Napisy } from './pl';

/**
 * Języki strony. Angielski dojdzie później: dopisz 'en' tutaj i w astro.config.ts,
 * dodaj src/i18n/en.ts (typ Napisy) i strony w src/pages/en/. Polskie adresy zostają bez prefiksu.
 */
export type Jezyk = 'pl';

const napisy: Record<Jezyk, Napisy> = { pl };

/** Napisy interfejsu w danym języku. */
export function t(jezyk: Jezyk = 'pl'): Napisy {
  return napisy[jezyk];
}

/**
 * Adres podstrony z BASE i ewentualnym prefiksem języka.
 * Przykład: sciezka('program/harmonogram') → '/Web-Core/program/harmonogram/'.
 */
export function sciezka(strona: string, jezyk: Jezyk = 'pl'): string {
  return getRelativeLocaleUrl(jezyk, strona);
}
