import type { KluczDzialu, KluczStrony } from './i18n/pl';

/**
 * Działy w menu, w tej kolejności (od Programu do O Forum biegnie też skala kolorów działów).
 * Bez rozwijanych grup: każda pozycja prowadzi na stronę działu, a podstrony są linkowane z niej.
 * Nazwy i podpisy są w src/i18n/pl.ts (menu), kolory w src/styles/tokens.css.
 * „Na miejscu” (pobyt/na-miejscu) pojawia się na górze menu tylko w czasie Forum.
 */
export const dzialy: KluczDzialu[] = ['', 'program', 'rejestracja', 'uczestnicy', 'pobyt', 'o-forum'];

/** Strona „Na miejscu” – w czasie Forum także na górze menu. */
export const STRONA_NA_MIEJSCU: KluczStrony = 'pobyt/na-miejscu';

/** Dział strony: pierwszy człon adresu. Strony spoza menu (np. polityka prywatności) nie mają działu. */
export function dzialStrony(strona: KluczStrony | null): KluczDzialu | null {
  if (strona === null) return null;
  // Panel uczestnika ma krótki adres /panel/, ale należy do Rejestracji (kolor i pozycja w menu).
  if (strona === 'panel') return 'rejestracja';
  const pierwszy = strona.split('/')[0] ?? '';
  return (dzialy as string[]).includes(pierwszy) ? (pierwszy as KluczDzialu) : null;
}

/** Wartość <body data-dzial>: kolor działu w CSS; strona główna i strony spoza działów – „glowna” (granat). */
export function kolorDzialu(strona: KluczStrony | null): string {
  const dzial = dzialStrony(strona);
  return dzial ? dzial : 'glowna';
}

/** Linki w stopce. */
export const linkiStopki: KluczStrony[] = ['o-forum', 'polityka-prywatnosci', 'deklaracja-dostepnosci'];
