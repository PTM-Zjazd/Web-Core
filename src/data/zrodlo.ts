/**
 * Skąd strona bierze program i listę uczestników.
 *
 * API_URL puste (src/config.ts) – dane testowe z generatora (scripts/dane-testowe), liczone przy buildzie.
 * API_URL ustawione – migawka „Publikacja” z backendu (GET ?akcja=publikacja).
 * W obu przypadkach dane przechodzą przez schemat z publikacja.ts; błąd zatrzymuje build.
 */
import { z } from 'astro/zod';
import { generujPublikacje } from '../../scripts/dane-testowe/generator.ts';
import { API_URL, TERMIN_FORUM, ZIARNO_DANYCH_TESTOWYCH } from '../config';
import { schematPublikacji, type Publikacja } from './publikacja';

let wczytana: Promise<Publikacja> | undefined;

/** Migawka „Publikacja” (wczytana raz na build). */
export function publikacja(): Promise<Publikacja> {
  wczytana ??= wczytaj();
  return wczytana;
}

async function wczytaj(): Promise<Publikacja> {
  const surowe = API_URL
    ? await pobierzZBackendu(API_URL)
    : generujPublikacje({ ziarno: ZIARNO_DANYCH_TESTOWYCH, od: TERMIN_FORUM.od, do: TERMIN_FORUM.do });
  const wynik = schematPublikacji.safeParse(surowe);
  if (!wynik.success) {
    throw new Error(`Migawka „Publikacja” nie pasuje do schematu:\n${z.prettifyError(wynik.error)}`);
  }
  return wynik.data;
}

async function pobierzZBackendu(adres: string): Promise<unknown> {
  const url = new URL(adres);
  url.searchParams.set('akcja', 'publikacja');
  const odpowiedz = await fetch(url, { headers: { accept: 'application/json' } });
  if (!odpowiedz.ok) throw new Error(`Backend zwrócił HTTP ${odpowiedz.status} dla ${url.origin}${url.pathname}`);
  return odpowiedz.json();
}
