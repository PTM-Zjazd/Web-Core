/**
 * Dane z backendu na czas builda (tryb API 'live'). scripts/pobierz-dane.mjs (krok workflow
 * z BUILD_SECRET) zapisuje odpowiedź akcji `build` do dane/build/ – katalogu poza gitem i poza dist/.
 *
 * Tu: odczyt, sprawdzenie schematem (lista uczestników przechodzi tylko z trzema polami publicznymi –
 * inne klucze są odrzucane) i porównanie terminów backendu z kolekcją `wazne-daty`. Rozbieżność
 * przerywa build z komunikatem, która data się różni.
 *
 * Program (`publikacja`, `sesje`) jest zapisywany, ale strona jeszcze go nie czyta: kształt wierszy
 * zakładki Publikacja nie pokrywa się ze schematem programu (src/data/publikacja.ts) – propozycja
 * zmiany kontraktu w raporcie etapu 2. Do tego czasu program pochodzi z generatora danych testowych.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'astro/zod';
import type { Osoba } from './publikacja';
import { terminy as wazneDaty, type Termin } from './tresci';

export const KATALOG_DANYCH_BUILDA = 'dane/build';

/** Klucze `terminy` z kontraktu (Ustawienia w Arkuszu) → identyfikatory w Web-Tresci/wazne-daty. */
export const TERMINY_Z_API = {
  sesje: 'sesje',
  rejestracja_od: 'rejestracja',
  abstrakty: 'abstrakty',
  oplata_nizsza: 'oplata',
  koniec: 'koniec',
} as const;

export type KluczTerminu = keyof typeof TERMINY_Z_API;

/** Terminy w kształcie `stan.terminy` z kontraktu, policzone z Ważnych dat (np. dla atrapy API). */
export function terminyDlaApi(lista: Termin[]): Record<KluczTerminu, string | null> {
  const wynik = {} as Record<KluczTerminu, string | null>;
  for (const [klucz, id] of Object.entries(TERMINY_Z_API) as [KluczTerminu, string][]) {
    wynik[klucz] = lista.find((t) => t.id === id)?.data ?? null;
  }
  return wynik;
}

const dzien = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()]).transform((v) => v || null);

const schematTerminow = z.object({
  sesje: dzien,
  rejestracja_od: dzien,
  abstrakty: dzien,
  oplata_nizsza: dzien,
  koniec: dzien,
});

// z.object pomija nieznane klucze: nawet gdyby backend dodał np. e-mail, na stronę go nie przepuścimy.
const schematUczestnika = z.object({
  imie: z.string().trim().min(1),
  nazwisko: z.string().trim().min(1),
  afiliacja: z.string().trim(),
});

export interface DaneBuilda {
  uczestnicy: Osoba[];
  terminy: Record<KluczTerminu, string | null>;
}

let wczytane: Promise<DaneBuilda> | undefined;

/** Dane z dane/build/ (raz na build). Brak plików albo zły kształt – błąd builda. */
export function daneBuilda(): Promise<DaneBuilda> {
  wczytane ??= wczytaj();
  return wczytane;
}

async function plik(nazwa: string): Promise<unknown> {
  const sciezka = resolve(KATALOG_DANYCH_BUILDA, `${nazwa}.json`);
  let tekst: string;
  try {
    tekst = await readFile(sciezka, 'utf8');
  } catch {
    throw new Error(
      `Tryb API 'live': brak ${KATALOG_DANYCH_BUILDA}/${nazwa}.json. Przed buildem uruchom scripts/pobierz-dane.mjs ` +
        '(w GitHub Actions robi to krok „Dane z backendu” z sekretem BUILD_SECRET).',
    );
  }
  return JSON.parse(tekst);
}

async function wczytaj(): Promise<DaneBuilda> {
  const [surowiUczestnicy, suroweTerminy] = await Promise.all([plik('uczestnicy'), plik('terminy')]);
  const u = z.array(schematUczestnika).safeParse(surowiUczestnicy);
  if (!u.success) throw new Error(`dane/build/uczestnicy.json nie pasuje do schematu:\n${z.prettifyError(u.error)}`);
  const t = schematTerminow.safeParse(suroweTerminy);
  if (!t.success) throw new Error(`dane/build/terminy.json nie pasuje do schematu:\n${z.prettifyError(t.error)}`);

  const roznice = porownajTerminy(t.data, await wazneDaty());
  if (roznice.length) {
    throw new Error(
      `Terminy w backendzie (Arkusz → Ustawienia) różnią się od Ważnych dat (Web-Tresci/wazne-daty):\n` +
        roznice.map((r) => `  - ${r}`).join('\n') +
        '\nPopraw jedno z miejsc, żeby panel i strona pokazywały te same daty.',
    );
  }
  return { uczestnicy: u.data, terminy: t.data };
}

/** Opisy rozbieżności, np. „abstrakty: backend 2027-05-20, wazne-daty („abstrakty”) 2027-05-15”. */
export function porownajTerminy(zBackendu: Record<KluczTerminu, string | null>, lista: Termin[]): string[] {
  const wzor = terminyDlaApi(lista);
  return (Object.keys(TERMINY_Z_API) as KluczTerminu[]).flatMap((k) =>
    zBackendu[k] === wzor[k]
      ? []
      : [`${k}: backend ${zBackendu[k] ?? 'brak'}, wazne-daty („${TERMINY_Z_API[k]}”) ${wzor[k] ?? 'brak'}`],
  );
}
