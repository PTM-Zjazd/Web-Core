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

/** Strony statyczne edytowane w CMS (np. Dojazd, Zakwaterowanie). */
const strony = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('strony') }),
  schema: z.object({
    tytul: z.string().min(1),
    opis: opcjonalne(z.string()),
  }),
});

/** Jeden plik z listą terminów: strona „Ważne daty” i blok na głównej. */
const wazneDaty = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('wazne-daty') }),
  schema: z.object({
    terminy: z
      .array(
        z.object({
          etykieta: z.string().min(1),
          data: z.coerce.date(),
          /** Data sprzed przesunięcia terminu, na stronie przekreślona. */
          poprzedniaData: opcjonalne(z.coerce.date()),
          link: opcjonalne(z.string()),
        }),
      )
      .default([]),
  }),
});

/** Wykłady plenarne i laureaci nagród. Dane publiczne prelegentów, nie uczestników. */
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

/** Pytania i odpowiedzi. Nazwa pliku służy za kotwicę odpowiedzi. */
const faq = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('faq') }),
  schema: z.object({
    pytanie: z.string().min(1),
    kategoria: z.string().min(1),
    kolejnosc: z.number().int().default(0),
  }),
});

export const collections = {
  aktualnosci,
  strony,
  'wazne-daty': wazneDaty,
  prelegenci,
  faq,
};
