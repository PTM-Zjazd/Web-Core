/**
 * Kolekcje treści z CMS. Pliki leżą w repozytorium Web-Tresci (TRESCI_DIR w src/config.ts).
 *
 * Schematy muszą odpowiadać polom w public/admin/config.yml (Sveltia CMS).
 * Błędny wpis w Web-Tresci zatrzymuje build, więc na stronę nie trafi nic, co nie pasuje do schematu.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TRESCI_DIR } from './config';

const katalogTresci = resolve(TRESCI_DIR);
if (!existsSync(katalogTresci)) {
  throw new Error(
    `Brak katalogu z treściami: ${katalogTresci}. ` +
      'Sklonuj repozytorium PTM-Zjazd/Web-Tresci obok Web-Core (zob. README).',
  );
}

const folder = (nazwa: string) => `${TRESCI_DIR}/${nazwa}`;

/** CMS może zapisać puste pole jako '' albo null. Traktujemy to jak brak wartości. */
function opcjonalne<T extends z.ZodType>(schemat: T) {
  return z.preprocess((v) => (v === '' || v === null ? undefined : v), schemat.optional());
}

/** Wpisy z adresem /aktualnosci/RRRR-MM-DD-tytul (nazwa pliku nadaje CMS). */
const aktualnosci = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('aktualnosci') }),
  schema: z.object({
    tytul: z.string().min(1),
    data: z.coerce.date(),
    zajawka: opcjonalne(z.string()),
    szkic: z.boolean().default(false),
  }),
});

/** Strony edytowane w CMS (Pobyt, Dojazd, Noclegi, O Gdańsku, polityka prywatności…). Nazwa pliku = klucz. */
const strony = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('strony') }),
  schema: z.object({
    tytul: z.string().min(1),
    /** Jedno zdanie wstępu pod tytułem. */
    wstep: opcjonalne(z.string()),
    opis: opcjonalne(z.string()),
    /** Krótkie zestawienie pod wstępem (np. Miejsce, Dworzec, Lotnisko). */
    zestawienie: z.array(z.object({ etykieta: z.string().min(1), tekst: z.string().min(1) })).default([]),
    /** Dopisek o danych przykładowych pod treścią. */
    uwaga: opcjonalne(z.string()),
  }),
});

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'Identyfikator: małe litery, cyfry i myślniki');

/**
 * Ważne daty – jedno źródło dla całej strony: oś czasu, „Najbliższy termin”, Rejestracja
 * (terminy, nagłówek tabeli opłat, termin płatności, zasady rezygnacji).
 */
const wazneDaty = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('wazne-daty') }),
  schema: z.object({
    terminy: z
      .array(
        z.object({
          id,
          data: z.coerce.date(),
          /** Ostatni dzień terminu wielodniowego (samo Forum). */
          dataDo: opcjonalne(z.coerce.date()),
          /** Puste – strona napisze datę słownie („31 stycznia 2027”). */
          etykieta: opcjonalne(z.string()),
          /** Puste – „31.01”. */
          krotka: opcjonalne(z.string()),
          opis: z.string().min(1),
          /** Termin pokazywany w „Terminach” na stronie Rejestracji. */
          rejestracja: z.boolean().default(false),
          /** Strona z opisem (adres https:// albo ścieżka, np. rejestracja). */
          link: opcjonalne(z.string()),
        }),
      )
      .default([]),
  }),
});

/** Opłaty: kategorie × dwie stawki, płatność i zasady rezygnacji. Daty przez id terminów. */
const oplaty = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('oplaty') }),
  schema: z.object({
    nizszaDo: id,
    terminPlatnosci: id,
    kategorie: z.array(z.object({ nazwa: z.string().min(1), nizsza: z.number().nonnegative(), wyzsza: z.number().nonnegative() })).default([]),
    platnosc: z.array(z.object({ etykieta: z.string().min(1), tekst: z.string().min(1) })).default([]),
    rezygnacja: opcjonalne(z.string()),
  }),
});

const osobaKomitetu = z.object({
  imie: z.string().min(1),
  nazwisko: z.string().min(1),
  afiliacja: z.string().min(1),
  /** Dziedzina (komitet naukowy) albo zadanie (komitet organizacyjny). */
  opis: opcjonalne(z.string()),
});

/** Komitety: naukowy.yml i organizacyjny.yml. Strona układa osoby alfabetycznie. */
const komitety = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('komitety') }),
  schema: z.object({ osoby: z.array(osobaKomitetu).default([]) }),
});

const partner = z.object({
  nazwa: z.string().min(1),
  opis: opcjonalne(z.string()),
  rola: opcjonalne(z.string()),
  link: opcjonalne(z.url()),
});

/** Organizatorzy, patroni i sponsorzy. */
const partnerzy = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('partnerzy') }),
  schema: z.object({
    organizatorzy: z.array(partner).default([]),
    patroni: z.array(partner).default([]),
    sponsorzy: z.array(partner).default([]),
  }),
});

/** Poprzednie Fora: numer, miasto, rok, strona. Puste pola – „do uzupełnienia”. */
const historia = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('historia') }),
  schema: z.object({
    fora: z
      .array(
        z.object({
          numer: z.number().int().positive(),
          miasto: opcjonalne(z.string()),
          rok: opcjonalne(z.number().int()),
          link: opcjonalne(z.url()),
        }),
      )
      .default([]),
  }),
});

/** Wykłady plenarne (zaproszeni prelegenci). Dane publiczne prelegentów, nie uczestników. */
const prelegenci = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('prelegenci') }),
  schema: ({ image }) =>
    z.object({
      imie: z.string().min(1),
      nazwisko: z.string().min(1),
      afiliacja: z.string().min(1),
      rodzaj: z.enum(['plenarny', 'laureat']),
      nagroda: opcjonalne(z.string()),
      tytulWykladu: opcjonalne(z.string()),
      stronaDomowa: opcjonalne(z.url()),
      zdjecie: opcjonalne(image()),
      /** Autor zdjęcia (podpis i lista „Zdjęcia i ilustracje” w stopce). */
      zdjecieAutor: opcjonalne(z.string()),
      /** Identyfikator wystąpienia w programie (np. p1, l2) – link do strony wykładu. */
      wystapienie: opcjonalne(z.string().regex(/^[a-z0-9][a-z0-9-]*$/)),
      kolejnosc: z.number().int().default(0),
    }),
});

export const collections = {
  aktualnosci,
  strony,
  'wazne-daty': wazneDaty,
  oplaty,
  komitety,
  partnerzy,
  historia,
  prelegenci,
};
