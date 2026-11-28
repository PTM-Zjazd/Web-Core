/**
 * Skąd strona bierze program: migawka „Publikacja” w kształcie z publikacja.ts, sprawdzana schematem
 * (błąd zatrzymuje build).
 *
 * Na razie zawsze dane testowe z generatora (scripts/dane-testowe), liczone przy buildzie – także
 * w trybie API 'live'. Backend nie ma osobnego GET dla programu: program przychodzi w akcji `build`
 * (dane/build/publikacja.json), ale w innym kształcie – zob. src/data/dane-builda.ts i raport etapu 2.
 * Lista uczestników w trybie 'live' idzie już z backendu (src/data/uczestnicy.ts).
 */
import { z } from 'astro/zod';
import { generujPublikacje } from '../../scripts/dane-testowe/generator.ts';
import { TERMIN_FORUM, ZIARNO_DANYCH_TESTOWYCH } from '../config';
import { schematPublikacji, type Publikacja } from './publikacja';

let wczytana: Promise<Publikacja> | undefined;

/** Migawka „Publikacja” (wczytana raz na build). */
export function publikacja(): Promise<Publikacja> {
  wczytana ??= wczytaj();
  return wczytana;
}

async function wczytaj(): Promise<Publikacja> {
  const surowe = generujPublikacje({ ziarno: ZIARNO_DANYCH_TESTOWYCH, od: TERMIN_FORUM.od, do: TERMIN_FORUM.do });
  const wynik = schematPublikacji.safeParse(surowe);
  if (!wynik.success) {
    throw new Error(`Migawka „Publikacja” nie pasuje do schematu:\n${z.prettifyError(wynik.error)}`);
  }
  return wynik.data;
}
