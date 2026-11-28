import type { KluczStrony } from './i18n/pl';

/** Rozwijana grupa menu: strona działu i jego podstrony. Etykiety są w src/i18n/pl.ts. */
export interface Grupa {
  klucz: KluczStrony;
  podstrony: KluczStrony[];
}

export const grupy: Grupa[] = [
  {
    klucz: 'program',
    podstrony: [
      'program/harmonogram',
      'program/kalendarz',
      'program/wystapienia',
      'program/sesje',
      'program/msc',
      'program/plenarne',
      'program/laureaci',
      'program/dydaktyka',
      'program/wydarzenia',
      'program/moj-plan',
      'program/ksiega',
    ],
  },
  {
    klucz: 'rejestracja',
    podstrony: [
      'rejestracja/jak-sie-zarejestrowac',
      'rejestracja/wazne-daty',
      'rejestracja/oplaty',
      'rejestracja/zasady-sesji',
      'rejestracja/zasady-wystapien',
      'rejestracja/uczestnicy',
    ],
  },
  {
    klucz: 'pobyt',
    podstrony: [
      'pobyt/miejsce',
      'pobyt/dojazd',
      'pobyt/zakwaterowanie',
      'pobyt/gdansk',
      'pobyt/jedzenie',
      'pobyt/alarmowe',
    ],
  },
  {
    klucz: 'o-forum',
    podstrony: [
      'o-forum/historia',
      'o-forum/komitet-naukowy',
      'o-forum/komitet-organizacyjny',
      'o-forum/partnerzy',
    ],
  },
];

/** Zwykłe linki w menu, po grupach. */
export const linki: KluczStrony[] = ['aktualnosci', 'faq', 'kontakt'];

/** Linki w stopce. */
export const linkiStopki: KluczStrony[] = ['polityka-prywatnosci', 'deklaracja-dostepnosci'];
