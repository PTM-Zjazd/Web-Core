import type { KluczDzialu, KluczStrony } from './i18n/pl';

/**
 * Działy w menu, w tej kolejności. Bez rozwijanych grup: każda pozycja prowadzi na stronę działu,
 * a podstrony są linkowane z niej. Nazwy i podpisy są w src/i18n/pl.ts (menu), zdjęcia w src/zdjecia.ts.
 */
export const dzialy: KluczDzialu[] = ['', 'program', 'rejestracja', 'aktualnosci', 'pobyt', 'o-forum', 'na-miejscu'];

/** Dział strony: pierwszy człon adresu. Strony spoza menu (np. polityka prywatności) nie mają działu. */
export function dzialStrony(strona: KluczStrony | null): KluczDzialu | null {
  if (strona === null) return null;
  const pierwszy = strona.split('/')[0] ?? '';
  return (dzialy as string[]).includes(pierwszy) ? (pierwszy as KluczDzialu) : null;
}

/** Linki w stopce. */
export const linkiStopki: KluczStrony[] = ['o-forum', 'polityka-prywatnosci', 'deklaracja-dostepnosci'];
