/**
 * Publiczna lista uczestników: tylko osoby, które wysłały zgłoszenie udziału i zaznaczyły zgodę
 * (imię, nazwisko, afiliacja). Prawdziwa lista nie trafia do repozytorium.
 *
 * Tryb API 'live': lista z akcji `build` (Apps Script, BUILD_SECRET), którą krok workflow zapisuje
 * w dane/build/ (poza gitem) – src/data/dane-builda.ts. Tryb 'mock' i lokalnie: dane testowe
 * z generatora (migawka „Publikacja”), jak w etapie 1. Cofnięta zgoda znika po nocnym buildzie.
 */
import { API_TRYB } from '../config';
import { daneBuilda } from './dane-builda';
import type { Osoba } from './publikacja';
import { publikacja } from './zrodlo';

const porownaj = (a: Osoba, b: Osoba) =>
  a.nazwisko.localeCompare(b.nazwisko, 'pl', { numeric: true }) || a.imie.localeCompare(b.imie, 'pl');

export async function listaUczestnikow(): Promise<{ osoby: Osoba[]; testowe: boolean }> {
  if (API_TRYB === 'live') {
    const { uczestnicy } = await daneBuilda();
    return { osoby: [...uczestnicy].sort(porownaj), testowe: false };
  }
  const p = await publikacja();
  return { osoby: [...p.uczestnicy].sort(porownaj), testowe: p.testowe };
}
