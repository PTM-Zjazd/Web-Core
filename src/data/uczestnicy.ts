/**
 * Publiczna lista uczestników: tylko osoby, które wysłały zgłoszenie udziału i zaznaczyły zgodę
 * (imię, nazwisko, afiliacja). Prawdziwa lista nie trafia do repozytorium.
 *
 * Źródło jest w jednym miejscu, żeby dało się je podmienić: w etapie 1 to migawka „Publikacja”
 * (dane testowe z generatora); w etapie 2 build w Actions pobierze listę z Apps Script
 * (akcja `build` z BUILD_SECRET) i zapisze ją w katalogu builda, a ta funkcja przeczyta ten plik.
 */
import type { Osoba } from './publikacja';
import { publikacja } from './zrodlo';

const porownaj = (a: Osoba, b: Osoba) =>
  a.nazwisko.localeCompare(b.nazwisko, 'pl', { numeric: true }) || a.imie.localeCompare(b.imie, 'pl');

export async function listaUczestnikow(): Promise<{ osoby: Osoba[]; testowe: boolean }> {
  const p = await publikacja();
  return { osoby: [...p.uczestnicy].sort(porownaj), testowe: p.testowe };
}
