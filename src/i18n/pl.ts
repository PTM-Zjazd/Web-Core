/**
 * Wszystkie napisy interfejsu po polsku.
 *
 * Wersja angielska (en.ts) dostanie typ `Napisy`, więc TypeScript wymusi te same klucze.
 * Treści stron (teksty redakcyjne) nie trafiają tutaj, tylko do CMS.
 */
export const pl = {
  meta: {
    nazwaForum: '11. Forum Matematyków Polskich',
    nazwaKrotka: '11. FMP',
    opisDomyslny: 'Strona 11. Forum Matematyków Polskich, Gdańsk 2027.',
  },
  ogolne: {
    trescWkrotce: 'Treść wkrótce.',
    przejdzDoTresci: 'Przejdź do treści',
    menuGlowne: 'Menu główne',
    przeglad: 'Przegląd',
    wTejCzesci: 'W tej części',
    otwieraSieWNowejKarcie: '(otwiera się w nowej karcie)',
  },
  /** Napis przycisku w nagłówku zależnie od FAZA w src/config.ts. */
  faza: {
    1: 'Ważne daty',
    2: 'Zarejestruj się',
    3: 'Mój panel',
    4: 'Program',
  },
  stopka: {
    nawigacja: 'Informacje o stronie',
  },
  /** Napisy, które Markdown dodaje sam (przypisy). Używa ich astro.config.ts. */
  markdown: {
    przypisy: 'Przypisy',
    wrocDoOdwolania: 'Wróć do odwołania',
  },
  blad404: {
    tytul: 'Nie znaleziono strony',
    tresc: 'Pod tym adresem nie ma strony.',
    powrot: 'Wróć na stronę główną',
  },
  /** Tytuły stron i etykiety w menu. Klucz to ścieżka podstrony bez ukośników na końcach. */
  strony: {
    '': 'Strona główna',
    aktualnosci: 'Aktualności',

    program: 'Program',
    'program/harmonogram': 'Harmonogram',
    'program/wystapienia': 'Wystąpienia',
    'program/sesje': 'Sesje tematyczne',
    'program/msc': 'Wystąpienia według kodów MSC',
    'program/plenarne': 'Wykłady plenarne',
    'program/laureaci': 'Laureaci nagród PTM i Nagrody Banacha',
    'program/dydaktyka': 'Otwarta sesja dydaktyczna',
    'program/wydarzenia': 'Wydarzenia towarzyszące',
    'program/moj-plan': 'Mój plan',
    'program/ksiega': 'Księga abstraktów',

    rejestracja: 'Rejestracja',
    'rejestracja/jak-sie-zarejestrowac': 'Jak się zarejestrować',
    'rejestracja/wazne-daty': 'Ważne daty',
    'rejestracja/oplaty': 'Opłaty',
    'rejestracja/zasady-sesji': 'Zasady zgłaszania sesji tematycznych',
    'rejestracja/zasady-wystapien': 'Zasady zgłaszania wystąpień i abstraktów',
    'rejestracja/uczestnicy': 'Uczestnicy',

    pobyt: 'Pobyt',
    'pobyt/miejsce': 'Miejsce obrad',
    'pobyt/dojazd': 'Dojazd',
    'pobyt/zakwaterowanie': 'Zakwaterowanie',
    'pobyt/gdansk': 'Gdańsk',
    'pobyt/jedzenie': 'Gdzie zjeść',
    'pobyt/alarmowe': 'Informacje alarmowe',

    'o-forum': 'O Forum',
    'o-forum/historia': 'Historia Forum Matematyków Polskich',
    'o-forum/komitet-naukowy': 'Komitet naukowy',
    'o-forum/komitet-organizacyjny': 'Komitet organizacyjny',
    'o-forum/partnerzy': 'Organizatorzy, patroni i partnerzy',

    faq: 'FAQ',
    kontakt: 'Kontakt',
    'na-miejscu': 'Na miejscu',
    panel: 'Panel uczestnika',
    'polityka-prywatnosci': 'Polityka prywatności',
    'deklaracja-dostepnosci': 'Deklaracja dostępności',
  },
};

export type Napisy = typeof pl;
export type KluczStrony = keyof Napisy['strony'];
