import { FAZA, REGISTRATION_FORM_URL, REGISTRATION_TARGET } from '../config';
import { sciezka, t } from '../i18n';

export interface Przycisk {
  etykieta: string;
  href: string;
  /** Link poza stronę Forum (formularz planu B). */
  zewnetrzny: boolean;
}

/** Dokąd prowadzi rejestracja: panel albo formularz planu B. */
function celRejestracji(): Pick<Przycisk, 'href' | 'zewnetrzny'> {
  if (REGISTRATION_TARGET === 'panel') {
    return { href: sciezka('panel'), zewnetrzny: false };
  }
  if (REGISTRATION_FORM_URL) {
    return { href: REGISTRATION_FORM_URL, zewnetrzny: true };
  }
  // Plan B bez ustawionego adresu formularza: strona z instrukcją.
  return { href: sciezka('rejestracja/jak-sie-zarejestrowac'), zewnetrzny: false };
}

/** Przycisk po prawej stronie nagłówka, zależny od FAZA w src/config.ts. */
export function przyciskFazy(): Przycisk {
  const napisy = t().faza;
  switch (FAZA) {
    case 1:
      return { etykieta: napisy[1], href: sciezka('rejestracja/wazne-daty'), zewnetrzny: false };
    case 2:
      return { etykieta: napisy[2], ...celRejestracji() };
    case 3:
      // W planie B nie ma panelu, więc zostaje przycisk rejestracji.
      return REGISTRATION_TARGET === 'panel'
        ? { etykieta: napisy[3], href: sciezka('panel'), zewnetrzny: false }
        : { etykieta: napisy[2], ...celRejestracji() };
    case 4:
      return { etykieta: napisy[4], href: sciezka('program/harmonogram'), zewnetrzny: false };
  }
}
