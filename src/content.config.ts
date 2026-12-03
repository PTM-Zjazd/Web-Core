/**
 * Kolekcje treści z CMS. Pliki leżą w repozytorium Web-Tresci (TRESCI_DIR w src/config.ts).
 *
 * Schematy muszą odpowiadać polom w public/admin/config.yml (Sveltia CMS).
 * Błędny wpis w Web-Tresci zatrzymuje build, więc na stronę nie trafi nic, co nie pasuje do schematu.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineCollection, type SchemaContext } from 'astro:content';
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

/** Kotwica w adresie (#wi-fi): małe litery, cyfry i myślniki. */
const kotwica = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'Kotwica: małe litery, cyfry i myślniki');

/**
 * Strony edytowane w CMS (Pobyt, Dojazd, Noclegi, O Gdańsku, Miejsce wykładów, Edukacja, polityka
 * prywatności, tekst „O wydarzeniu” na stronie głównej…). Nazwa pliku = klucz.
 */
const strony = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('strony') }),
  schema: z.object({
    tytul: z.string().min(1),
    tytul_en: opcjonalne(z.string()),
    /** Jedno zdanie wstępu pod tytułem. */
    wstep: opcjonalne(z.string()),
    wstep_en: opcjonalne(z.string()),
    opis: opcjonalne(z.string()),
    opis_en: opcjonalne(z.string()),
    /** Treść po angielsku (akapity rozdzielone pustą linią). Puste – treść polska. */
    tresc_en: opcjonalne(z.string()),
    /** Nagłówek treści (np. „Przyjazd na Forum” na stronie Pobyt). */
    naglowek: opcjonalne(z.string()),
    naglowek_en: opcjonalne(z.string()),
    /** Krótkie zestawienie (np. Miejsce, Noclegi na stronie Pobyt). */
    zestawienie: z
      .array(
        z.object({
          etykieta: z.string().min(1),
          etykieta_en: opcjonalne(z.string()),
          tekst: z.string().min(1),
          tekst_en: opcjonalne(z.string()),
        }),
      )
      .default([]),
    /** Link pod zestawieniem (np. „Otwórz w mapach”, „Jak się zgłosić”): adres https:// albo ścieżka. */
    link: opcjonalne(z.string()),
    linkTekst: opcjonalne(z.string()),
    /** Listy z nagłówkiem (np. Sale, Dostępność): nazwa po lewej, opis kursywą po prawej. */
    sekcje: z
      .array(
        z.object({
          tytul: z.string().min(1),
          wiersze: z.array(z.object({ nazwa: z.string().min(1), opis: opcjonalne(z.string()) })).default([]),
        }),
      )
      .default([]),
    /** Dopisek o danych przykładowych pod treścią. */
    uwaga: opcjonalne(z.string()),
    linkTekst_en: opcjonalne(z.string()),
    /**
     * Listy v4: nagłówek i wiersze „etykieta – wartość – dopisek” (np. Najważniejsze na stronie
     * Edukacja; Adres i wejście, Sale na stronie Miejsce wykładów).
     */
    listy: z
      .array(
        z.object({
          tytul: z.string().min(1),
          tytul_en: opcjonalne(z.string()),
          /** Zdanie pod nagłówkiem. */
          opis: opcjonalne(z.string()),
          opis_en: opcjonalne(z.string()),
          /** Kotwica sekcji (np. sale – link „Sale” na stronie Na miejscu). */
          kotwica: opcjonalne(kotwica),
          wiersze: z
            .array(
              z.object({
                k: opcjonalne(z.string()),
                k_en: opcjonalne(z.string()),
                v: z.string().min(1),
                v_en: opcjonalne(z.string()),
                d: opcjonalne(z.string()),
                d_en: opcjonalne(z.string()),
                /** Link z prawej (np. „Otwórz w mapach”): adres https:// albo ścieżka podstrony. */
                link: opcjonalne(z.string()),
                linkTekst: opcjonalne(z.string()),
                linkTekst_en: opcjonalne(z.string()),
                /** Kotwica wiersza (np. wi-fi). */
                kotwica: opcjonalne(kotwica),
              }),
            )
            .default([]),
        }),
      )
      .default([]),
  }),
});

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'Identyfikator: małe litery, cyfry i myślniki');

/**
 * Ważne daty – jedno źródło dla całej strony: oś czasu, „Najbliższy termin”, zgłaszanie sesji,
 * Rejestracja (terminy, nagłówki tabeli opłat, termin na blankiecie, schodki zwrotu) i „Na miejscu” w menu.
 */
const wazneDaty = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('wazne-daty') }),
  schema: z.object({
    /** Daty są jeszcze umowne: program pisze „data testowa” zamiast dat dni Forum. */
    datyTestowe: z.boolean().default(false),
    terminy: z
      .array(
        z.object({
          id,
          data: z.coerce.date(),
          /** Ostatni dzień terminu wielodniowego (samo Forum). */
          dataDo: opcjonalne(z.coerce.date()),
          /** Puste – strona napisze datę słownie („31 stycznia 2027”). */
          etykieta: opcjonalne(z.string()),
          etykieta_en: opcjonalne(z.string()),
          opis_en: opcjonalne(z.string()),
          /** Termin w „Ważnych datach” na stronie głównej. */
          glowna: z.boolean().default(false),
          /** Puste – „31.01”. */
          krotka: opcjonalne(z.string()),
          opis: z.string().min(1),
          /** Termin pokazywany w „Terminach” na stronie Rejestracji. */
          rejestracja: z.boolean().default(false),
          /** Strona z opisem (adres https:// albo ścieżka, np. rejestracja#oplaty). */
          link: opcjonalne(z.string()),
          /** Tekst linku na karcie terminu, np. „Zgłoś propozycję sesji” (przycisk najbliższego terminu na stronie głównej). */
          etykieta_linku: opcjonalne(z.string()),
          etykieta_linku_en: opcjonalne(z.string()),
        }),
      )
      .default([]),
  }),
});

/**
 * Opłaty (wariant D): kategorie × dwie stawki, blankiet przelewu i schodki zwrotu.
 * Daty przez id terminów z Ważnych dat. Kwota pusta – „XX zł” (do ustalenia).
 */
const oplaty = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('oplaty') }),
  schema: z.object({
    nizszaDo: id,
    terminPlatnosci: id,
    kategorie: z
      .array(
        z.object({
          nazwa: z.string().min(1),
          nazwa_en: opcjonalne(z.string()),
          nizsza: opcjonalne(z.number().nonnegative()),
          wyzsza: opcjonalne(z.number().nonnegative()),
        }),
      )
      .default([]),
    obejmuje: opcjonalne(z.string()),
    obejmuje_en: opcjonalne(z.string()),
    /** Karta „Dane do przelewu” (Rejestracja) i „Opłata” (panel). */
    przelew: z.object({
      bank: z.string().min(1),
      bank_adres: opcjonalne(z.string()),
      rachunek: z.string().min(1),
      iban: opcjonalne(z.string()),
      swift: opcjonalne(z.string()),
      odbiorca: z.string().min(1),
      odbiorca_en: opcjonalne(z.string()),
      odbiorca_adres: opcjonalne(z.string()),
      tytul: z.string().min(1),
      tytul_en: opcjonalne(z.string()),
    }),
    faktura: opcjonalne(z.string()),
    faktura_en: opcjonalne(z.string()),
    wsparcie: opcjonalne(
      z.object({
        tytul: z.string().min(1),
        tytul_en: opcjonalne(z.string()),
        tekst: z.string().min(1),
        tekst_en: opcjonalne(z.string()),
      }),
    ),
  }),
});

const osobaKomitetu = z.object({
  imie: z.string().min(1),
  nazwisko: z.string().min(1),
  afiliacja: z.string().min(1),
  /** Dziedzina (komitet naukowy) albo zadanie (komitet organizacyjny). */
  opis: opcjonalne(z.string()),
  opis_en: opcjonalne(z.string()),
});

/** Komitety: naukowy.yml i organizacyjny.yml. Strona układa osoby alfabetycznie. */
const komitety = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('komitety') }),
  schema: z.object({ osoby: z.array(osobaKomitetu).default([]) }),
});

/** Patron, sponsor albo współorganizator. Bez logo strona pokazuje miejsce z nazwą. */
const partner = ({ image }: SchemaContext) =>
  z.object({
    nazwa: z.string().min(1),
    nazwa_en: opcjonalne(z.string()),
    link: opcjonalne(z.url()),
    logo: opcjonalne(image()),
  });

/** Patronat honorowy, sponsorzy i współorganizatorzy (organizatorzy UG i PTM są stali, w kodzie). */
const patroni = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('patroni') }),
  schema: (k) => z.object({ patroni: z.array(partner(k)).default([]) }),
});
const sponsorzy = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('sponsorzy') }),
  schema: (k) => z.object({ sponsorzy: z.array(partner(k)).default([]) }),
});
const wspolorganizatorzy = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('wspolorganizatorzy') }),
  schema: (k) => z.object({ wspolorganizatorzy: z.array(partner(k)).default([]) }),
});

/** Poprzednie Fora: numer, miasto, daty, gospodarz (tylko potwierdzony), strona. */
/** Oś czasu „Fora i zjazdy od 2006 roku” (O Forum). 11. Forum dopisuje strona z Ważnych dat. */
const osCzasu = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('os-czasu') }),
  schema: z.object({
    wydarzenia: z
      .array(
        z.object({
          data: z.coerce.date(),
          typ: z.enum(['forum', 'zjazd', 'kongres', 'jubileusz']),
          nazwa: z.string().min(1),
          nazwa_en: opcjonalne(z.string()),
          krotka: z.string().min(1),
          krotka_en: opcjonalne(z.string()),
          kiedy: opcjonalne(z.string()),
          kiedy_en: opcjonalne(z.string()),
          miasto: z.string().min(1),
          miasto_en: opcjonalne(z.string()),
          link: opcjonalne(z.url()),
        }),
      )
      .default([]),
  }),
});

/** Nagrody: czy laureaci są już ogłoszeni (do tego czasu strona pokazuje tylko wstęp i terminy). */
const nagrody = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('nagrody') }),
  schema: z.object({ ogloszeni: z.boolean().default(false) }),
});

/**
 * Zaproszeni prelegenci (wykłady plenarne) i laureaci nagród – sylwetki. Dane publiczne prelegentów,
 * nie uczestników. Treść pliku = biogram (po polsku), bio_en – po angielsku.
 * Wykład (tytuł, termin, sala, MSC, PDF) jest w danych programu (src/lib/dane.ts) – łączy je prelegent_id.
 * Zdjęcie opcjonalne; bez niego w trybie danych testowych – rysowany portret testowy.
 */
const prelegenci = defineCollection({
  loader: glob({ pattern: '*.md', base: folder('prelegenci') }),
  schema: ({ image }) =>
    z.object({
      imie: z.string().min(1),
      nazwisko: z.string().min(1),
      afiliacja: z.string().min(1),
      /** Dziedzina pod portretem na stronie głównej, np. „Topologia”. */
      dziedzina: opcjonalne(z.string()),
      dziedzina_en: opcjonalne(z.string()),
      rodzaj: z.enum(['plenarny', 'laureat']),
      /** Pełna nazwa nagrody (laureat). */
      nagroda: opcjonalne(z.string()),
      nagroda_en: opcjonalne(z.string()),
      /** Krótka nazwa na kartach, np. „Nagroda im. Banacha”. Puste – pełna nazwa. */
      nagrodaKrotka: opcjonalne(z.string()),
      nagrodaKrotka_en: opcjonalne(z.string()),
      /** Grupa na stronie Nagrody: Międzynarodowa Nagroda im. Stefana Banacha albo Nagrody PTM. */
      grupaNagrody: z.enum(['banach', 'ptm']).default('ptm'),
      /** Uzasadnienie nagrody (laureat). */
      uzasadnienie: opcjonalne(z.string()),
      uzasadnienie_en: opcjonalne(z.string()),
      /** Biogram po angielsku (akapity rozdzielone pustą linią). Puste – polski. */
      bio_en: opcjonalne(z.string()),
      /** Identyfikator osoby w danych programu (p1, l1…): jej wykład, termin, sala i abstrakt. */
      prelegent_id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
      stronaDomowa: opcjonalne(z.url()),
      zdjecie: opcjonalne(image()),
      /** Autor zdjęcia (podpis i lista „Zdjęcia i ilustracje” w stopce). */
      zdjecieAutor: opcjonalne(z.string()),
      kolejnosc: z.number().int().default(0),
    }),
});

const godzina = z.string().regex(/^\d{1,2}:\d{2}$/, 'Godzina: GG:MM');

/**
 * Program ramowy: otwarcie i nagrody, edukacja i panele, wydarzenia towarzyszące, posiłki i przerwy.
 * Wykłady plenarne, wykłady laureatów i bloki sesji tematycznych są w danych programu (Arkusz);
 * kalendarz w dziale Program składa jedno i drugie (src/lib/program.ts).
 */
const programRamowy = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('program-ramowy') }),
  schema: z.object({
    wydarzenia: z
      .array(
        z.object({
          /** 0 = poniedziałek … 4 = piątek. */
          dzien: z.number().int().min(0).max(4),
          od: godzina,
          do: godzina,
          typ: z.enum(['nagrody', 'edu', 'tow', 'posilek', 'przerwa']),
          /** Wręczenie nagród (lista laureatów z nagrodami) albo wykłady laureatów (z godzinami i tytułami). */
          laureaci: opcjonalne(z.enum(['nagrody', 'wyklady'])),
          tytul: z.string().min(1),
          tytul_en: opcjonalne(z.string()),
          sala: z.string().min(1),
          sala_en: opcjonalne(z.string()),
          /** Kilka miejsc naraz (przerwy kawowe, posiłki): w kalendarzu „4 miejsca” zamiast sali, lista w szczegółach. */
          miejsca: z.array(z.string().min(1)).default([]),
          miejsca_en: opcjonalne(z.array(z.string().min(1))),
          opis: opcjonalne(z.string()),
          opis_en: opcjonalne(z.string()),
        }),
      )
      .default([]),
  }),
});

/** Noclegi (Pobyt › Noclegi): propozycje i rezerwacja. */
const noclegi = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('noclegi') }),
  schema: z.object({
    propozycje: z
      .array(
        z.object({
          rodzaj: z.string().min(1),
          rodzaj_en: opcjonalne(z.string()),
          nazwa: z.string().min(1),
          nazwa_en: opcjonalne(z.string()),
          gdzie: opcjonalne(z.string()),
          gdzie_en: opcjonalne(z.string()),
          cena: opcjonalne(z.string()),
          cena_en: opcjonalne(z.string()),
          link: opcjonalne(z.url()),
        }),
      )
      .default([]),
    rezerwacja: z
      .object({
        opis: opcjonalne(z.string()),
        opis_en: opcjonalne(z.string()),
        haslo: opcjonalne(z.string()),
        haslo_en: opcjonalne(z.string()),
        termin: opcjonalne(z.string()),
        termin_en: opcjonalne(z.string()),
      })
      .default({}),
  }),
});

/** Zdjęcia strony (src/banery.ts, ZDJECIA) do wyboru w galerii O Gdańsku. */
export const FOTY_GDANSKA = ['neptun', 'zuraw', 'panorama', 'dachy', 'panoramaNoca', 'kamienice'] as const;

/** O Gdańsku (Pobyt › O Gdańsku): zdjęcia miejsc i „Dalej od centrum”. */
const oGdansku = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('o-gdansku') }),
  schema: z.object({
    zdjecia: z
      .array(
        z.object({
          nazwa: z.string().min(1),
          nazwa_en: opcjonalne(z.string()),
          opis: opcjonalne(z.string()),
          opis_en: opcjonalne(z.string()),
          foto: z.enum(FOTY_GDANSKA),
          /** Kadr: CSS object-position, np. „center 40%”. */
          kadr: opcjonalne(z.string().regex(/^[a-z0-9% .]+$/)),
        }),
      )
      .default([]),
    dalej: z
      .array(
        z.object({
          k: z.string().min(1),
          k_en: opcjonalne(z.string()),
          v: z.string().min(1),
          v_en: opcjonalne(z.string()),
          d: opcjonalne(z.string()),
          d_en: opcjonalne(z.string()),
        }),
      )
      .default([]),
  }),
});

/** Identyfikatory zajęte przez układ strony (skok do treści, menu) – nie mogą być kotwicami sekcji. */
const ZAJETE_KOTWICE = ['tresc', 'menu'];

/**
 * Strony tekstowe ze stopki (makieta v4, „teksty”): Polityka prywatności, Deklaracja dostępności,
 * O stronie. Nazwa pliku = klucz strony. Sekcje trafiają do spisu treści; treść to akapity
 * i listy („- ”) z linkami [tekst](adres), pod nią tabelka klucz–wartość.
 */
const stronyTekstowe = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('strony-tekstowe') }),
  schema: z.object({
    tytul: z.string().min(1),
    tytul_en: opcjonalne(z.string()),
    /** Zdanie pod tytułem w banerze (także opis dla wyszukiwarek). */
    opis: opcjonalne(z.string()),
    opis_en: opcjonalne(z.string()),
    /** „Ostatnia zmiana: …” pod spisem treści. */
    zmiana: opcjonalne(z.string()),
    zmiana_en: opcjonalne(z.string()),
    sekcje: z
      .array(
        z.object({
          kotwica: kotwica.refine((k) => !ZAJETE_KOTWICE.includes(k), 'Ta kotwica jest zajęta przez układ strony'),
          naglowek: z.string().min(1),
          naglowek_en: opcjonalne(z.string()),
          tresc: opcjonalne(z.string()),
          tresc_en: opcjonalne(z.string()),
          pary: z
            .array(
              z.object({
                k: z.string().min(1),
                k_en: opcjonalne(z.string()),
                v: z.string().min(1),
                v_en: opcjonalne(z.string()),
              }),
            )
            .default([]),
        }),
      )
      .min(1)
      .refine((s) => new Set(s.map((x) => x.kotwica)).size === s.length, 'Kotwice sekcji muszą być różne'),
  }),
});

/** Opisy sesji tematycznych (lead na stronie sesji). Nazwa, sala, organizator i bloki – z Arkusza. */
const opisySesji = defineCollection({
  loader: glob({ pattern: '*.yml', base: folder('sesje') }),
  schema: z.object({
    sesje: z
      .array(z.object({ id: z.string().min(1), opis: z.string().min(1), opis_en: opcjonalne(z.string()) }))
      .default([]),
  }),
});

export const collections = {
  'program-ramowy': programRamowy,
  'opisy-sesji': opisySesji,
  strony,
  'strony-tekstowe': stronyTekstowe,
  'wazne-daty': wazneDaty,
  oplaty,
  komitety,
  patroni,
  sponsorzy,
  wspolorganizatorzy,
  'os-czasu': osCzasu,
  nagrody,
  prelegenci,
  noclegi,
  'o-gdansku': oGdansku,
};
