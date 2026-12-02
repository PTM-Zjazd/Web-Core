import { getRelativeLocaleUrl } from 'astro:i18n';
import { BASE } from '../config';
import { pl, type Napisy } from './pl';
import { en } from './en';

/**
 * Języki strony: polski (adresy bez prefiksu) i angielski (/en/…, lustro polskich adresów).
 * Widoki (src/widoki) biorą język z adresu: jezykStrony(Astro). Napisy interfejsu: t(jezyk).
 */
export type Jezyk = 'pl' | 'en';
export const JEZYKI: Jezyk[] = ['pl', 'en'];

const napisy: Record<Jezyk, Napisy> = { pl, en };

/** Napisy interfejsu w danym języku. */
export function t(jezyk: Jezyk = 'pl'): Napisy {
  return napisy[jezyk];
}

/** Język bieżącej strony (z adresu: /en/… – angielski, reszta – polski). */
export function jezykStrony(astro: { currentLocale?: string | undefined }): Jezyk {
  return astro.currentLocale === 'en' ? 'en' : 'pl';
}

/**
 * Adres podstrony z BASE i ewentualnym prefiksem języka.
 * Przykład: sciezka('program/sesje') → '/Web-Core/program/sesje/', po angielsku '/Web-Core/en/program/sesje/'.
 */
export function sciezka(strona: string, jezyk: Jezyk = 'pl'): string {
  return getRelativeLocaleUrl(jezyk, strona);
}

/**
 * Ta sama strona w innym języku (przełącznik w pasku, hreflang): adres z BASE, np.
 * stronaWJezyku('/Web-Core/program/sesje/', 'en') → '/Web-Core/en/program/sesje/' i z powrotem.
 */
export function stronaWJezyku(adres: string, jezyk: Jezyk): string {
  const baza = BASE.replace(/\/+$/, '');
  const reszta = adres.startsWith(baza) ? adres.slice(baza.length) : adres;
  const strona = reszta.replace(/^\/en(?=\/|$)/, '').replace(/^\/+|\/+$/g, '');
  return sciezka(strona, jezyk);
}

/** Pole z wariantem angielskim w CMS (`pole_en`): po angielsku `_en`, a gdy puste – polskie, bez dopisku. */
export function przeklad<T extends Record<string, unknown>, K extends keyof T & string>(wpis: T, pole: K, jezyk: Jezyk): T[K] {
  if (jezyk === 'en') {
    const en = wpis[`${pole}_en` as keyof T];
    if (en !== undefined && en !== null && en !== '') return en as T[K];
  }
  return wpis[pole];
}

/** Locale do Intl (daty, godziny). Godziny zawsze w zapisie 24-godzinnym, także po angielsku. */
export function locale(jezyk: Jezyk): string {
  return jezyk === 'en' ? 'en-GB' : 'pl-PL';
}
