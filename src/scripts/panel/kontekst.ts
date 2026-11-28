/**
 * Wspólny stan i obsługa błędów sekcji panelu: wywołanie API z przejściem do logowania przy
 * brak_sesji / sesja_wygasla, ekran „panel wyłączony”, odświeżenie `stan` (kroki, „Teraz: …”,
 * zapamiętany fmp-stan) i komunikaty sekcji (role=status, tekst przez textContent).
 */
import { bledyApi, panelNapisy as P } from '../../i18n/pl';
import { api, BladApi, type Akcja, type Akcje, type Stan } from '../../lib/api';
import { dataPelna } from '../../lib/czas';
import { KLUCZ_POWODU, ustawJednorazowo, wyczysc, zapiszStan } from '../../lib/sesja';
import { dzisWarszawa } from '../wspolne';
import { $, wstaw } from './dom';
import type { Formularz } from './formularz';

export const korzen = $('[data-panel]');

export const panel = {
  stan: null as Stan | null,
  /** moje_dane – do podpowiedzi (pierwszy autor, organizator). */
  dane: {} as Record<string, unknown>,
};

export const stan = (): Stan => panel.stan!;

/* ------------------------------------------------ terminy (dni RRRR-MM-DD, do końca dnia jak w backendzie) */
export const dzis = (): string => dzisWarszawa();
export const minal = (termin: string | null | undefined): boolean => !!termin && dzis() > termin;
export const przed = (termin: string | null | undefined): boolean => !!termin && dzis() < termin;
export const slownie = (d: string | null | undefined): string => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? dataPelna(d) : '');

/* ------------------------------------------------ logowanie, wyłączony panel */
export function doLogowania(powod: 'brak_sesji' | 'sesja_wygasla' | 'wylogowano'): void {
  wyczysc();
  ustawJednorazowo(KLUCZ_POWODU, powod);
  const [sciezka = '', kotwica = 'konto'] = (korzen.dataset.logowanie ?? '').split('#');
  location.replace(`${sciezka}${location.search}#${kotwica}`);
}

export function pokazWylaczony(): void {
  $('[data-tresc]', korzen).hidden = true;
  $('[data-ladowanie]', korzen).hidden = true;
  $('[data-blad-panelu]', korzen).hidden = true;
  const w = $('[data-wylaczony]', korzen);
  w.hidden = false;
}

/** api() z obsługą błędów wspólnych dla całego panelu (sesja, wyłączony panel). */
export async function wywolaj<A extends Akcja>(akcja: A, we?: Akcje[A]['we']): Promise<Akcje[A]['wy']> {
  try {
    return await api(akcja, we);
  } catch (e) {
    if (e instanceof BladApi) {
      if (e.kod === 'brak_sesji' || e.kod === 'sesja_wygasla') doLogowania(e.kod);
      else if (e.kod === 'panel_wylaczony') pokazWylaczony();
    }
    throw e;
  }
}

/* ------------------------------------------------ stan */
const sluchacze: (() => void)[] = [];
export const poStanie = (fn: () => void): void => {
  sluchacze.push(fn);
};

export function ustawStan(s: Stan): void {
  panel.stan = s;
  zapiszStan({ email: s.email, nastepny_krok: s.nastepny_krok, oszczedny: s.oszczedny });
  for (const fn of sluchacze) fn();
}

/** Po każdym zapisie: kroki, „Teraz: …” i fmp-stan aktualne (błąd odświeżenia nie psuje zapisu). */
export async function odswiezStan(): Promise<void> {
  try {
    ustawStan(await wywolaj('stan'));
  } catch {
    /* zostaje poprzedni stan */
  }
}

/* ------------------------------------------------ komunikaty sekcji */
export function info(el: HTMLElement, tekst: string, rodzaj: 'ok' | 'blad' | '' = '', fokus = false): void {
  el.textContent = tekst;
  el.classList.toggle('panel__uwaga--ok', rodzaj === 'ok');
  el.classList.toggle('panel__uwaga--blad', rodzaj === 'blad');
  if (fokus && tekst) {
    el.tabIndex = -1;
    el.focus();
  }
}

interface ObslugaBledu {
  info: HTMLElement;
  formularz?: Formularz;
  /** konflikt: wczytaj aktualne dane (formularz z serwera) */
  poKonflikcie?: () => Promise<void>;
  /** po_terminie: przełącz sekcję w tryb do odczytu */
  poTerminie?: () => void;
}

/** Błąd zapisu: komunikat przy polach (zle_dane), odświeżenie przy konflikcie, tryb do odczytu po terminie. */
export async function obsluzBlad(e: unknown, o: ObslugaBledu): Promise<void> {
  if (!(e instanceof BladApi)) {
    info(o.info, bledyApi.przegladarka, 'blad', true);
    return;
  }
  switch (e.kod) {
    case 'brak_sesji':
    case 'sesja_wygasla':
    case 'panel_wylaczony':
      return; // obsłużone w wywolaj()
    case 'zle_dane': {
      const ile = o.formularz && Object.keys(e.pola).length ? o.formularz.pokazBledy(e.pola) : 0;
      if (!ile) info(o.info, Object.values(e.pola)[0] ?? e.message, 'blad', true);
      return;
    }
    case 'konflikt':
      await o.poKonflikcie?.();
      info(o.info, bledyApi.konflikt, 'blad', true);
      return;
    case 'po_terminie': {
      const termin = typeof e.dane.termin === 'string' ? slownie(e.dane.termin) : '';
      info(o.info, e.message !== bledyApi.po_terminie ? e.message : termin ? `${e.message} (${termin})` : e.message, 'blad', true);
      await odswiezStan();
      o.poTerminie?.();
      return;
    }
    case 'stara_wersja':
      info(o.info, bledyApi.stara_wersja, 'blad', true);
      return;
    default:
      info(o.info, e.message, 'blad', true);
  }
}

/** „1 234,00 zł” z groszy. */
export const zlote = (grosze: number): string =>
  `${(grosze / 100).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`;

export { P, wstaw };
