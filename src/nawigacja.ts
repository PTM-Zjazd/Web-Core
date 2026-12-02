import type { KluczDzialu, KluczStrony } from './i18n/pl';

/**
 * Działy w menu, w tej kolejności (makieta v4): Rejestracja, Program, Uczestnicy, Pobyt, O Forum.
 * Bez rozwijanych grup: każda pozycja prowadzi na stronę działu, a podstrony są w kafelkach pod banerem.
 * Nazwy są w src/i18n/pl.ts (menu), kolory w src/styles/tokens.css.
 * Pierwsza pozycja ('') to strona główna – tylko w menu na telefonie.
 */
export const dzialy: KluczDzialu[] = ['', 'rejestracja', 'program', 'uczestnicy', 'pobyt', 'o-forum'];

/** Strona „Na miejscu” – w czasie Forum także na górze menu. */
export const STRONA_NA_MIEJSCU: KluczStrony = 'pobyt/na-miejscu';

/** Dział strony: pierwszy człon adresu. Strony spoza menu (np. polityka prywatności) nie mają działu. */
export function dzialStrony(strona: KluczStrony | null): KluczDzialu | null {
  if (strona === null) return null;
  // Panel uczestnika ma krótki adres /panel/…, ale należy do Rejestracji (kolor i pozycja w menu).
  if (strona === 'panel' || strona.startsWith('panel/')) return 'rejestracja';
  const pierwszy = strona.split('/')[0] ?? '';
  return (dzialy as string[]).includes(pierwszy) ? (pierwszy as KluczDzialu) : null;
}

/** Wartość <body data-dzial>: kolor działu w CSS; strona główna i strony spoza działów – „glowna” (granat). */
export function kolorDzialu(strona: KluczStrony | null): string {
  const dzial = dzialStrony(strona);
  return dzial ? dzial : 'glowna';
}

/** Linki w stopce. „O stronie” dopiszemy razem ze stroną (strony tekstowe z CMS) – do tego czasu
 *  link prowadziłby do 404, a test linków w CI zatrzymałby budowę. */
export const linkiStopki: KluczStrony[] = ['polityka-prywatnosci', 'deklaracja-dostepnosci'];
