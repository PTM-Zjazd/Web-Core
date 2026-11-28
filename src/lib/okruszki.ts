import { sciezka, t } from '../i18n';
import type { KluczStrony } from '../i18n/pl';

export interface Okruszek {
  etykieta: string;
  href: string;
}

/** Ścieżka do strony bez niej samej: strona główna i dział (dla podstron). */
export function okruszkiStrony(strona: KluczStrony): Okruszek[] {
  const napisy = t().strony;
  const lista: Okruszek[] = [{ etykieta: napisy[''], href: sciezka('') }];
  const [dzial] = strona.split('/');
  if (strona.includes('/') && dzial && dzial in napisy) {
    lista.push({ etykieta: napisy[dzial as KluczStrony], href: sciezka(dzial) });
  }
  return lista;
}

/** Ścieżka do strony podrzędnej, np. wystąpienia: dział i strona listy. */
export function okruszkiPodstrony(rodzic: KluczStrony): Okruszek[] {
  return [...okruszkiStrony(rodzic), { etykieta: t().strony[rodzic], href: sciezka(rodzic) }];
}
