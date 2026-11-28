/**
 * Kształt migawki „Publikacja”: publiczne dane programu i listy uczestników.
 *
 * Tak będzie wyglądać odpowiedź backendu (Apps Script, akcja „Opublikuj program”), a do tego czasu
 * dane testowe z generatora (scripts/dane-testowe). Strona przyjmuje dane tylko po sprawdzeniu tym
 * schematem: błędna migawka zatrzymuje build, zamiast trafić na stronę.
 *
 * Wszystkie godziny są czasem lokalnym w strefie `strefaCzasowa` (Europe/Warsaw).
 * W migawce są wyłącznie dane publiczne: bez e-maili, opłat i osób bez zgody na listę uczestników.
 * Wersja JSON Schema dla backendu: schema/publikacja.schema.json (npm run dane-testowe).
 */
import { z } from 'astro/zod';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'Identyfikator: małe litery, cyfry i myślniki');
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data w formacie RRRR-MM-DD');
const godzina = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Godzina w formacie GG:MM');
const tekst = z.string().trim().min(1);
/** Kod MSC 2020, np. 35J60, 05C15, 97D40. */
const kodMsc = z.string().regex(/^\d{2}[A-Z-](\d{2}|xx)$/, 'Kod MSC 2020, np. 35J60');

export const schematOsoby = z.object({
  imie: tekst,
  nazwisko: tekst,
  afiliacja: tekst,
});

export const schematAutora = schematOsoby.extend({
  /** Osoba wygłaszająca wystąpienie. Dokładnie jedna na wystąpienie. */
  prezentuje: z.boolean(),
});

export const schematSali = z.object({
  id,
  nazwa: tekst,
  /** Np. piętro lub budynek. */
  opis: z.string().nullable(),
});

export const schematSesji = z.object({
  id,
  tytul: tekst,
  /** Krótka nazwa do kalendarza i filtrów. */
  skrot: tekst,
  opis: tekst,
  msc: z.array(kodMsc),
  organizatorzy: z.array(schematOsoby).min(1),
});

export const typyWystapien = ['plenarny', 'laureata', 'referat', 'zgloszony'] as const;

export const schematWystapienia = z.object({
  id,
  /** referat – w sesji tematycznej; zgloszony – spoza sesji, grupowany po kodach MSC. */
  typ: z.enum(typyWystapien),
  tytul: tekst,
  autorzy: z.array(schematAutora).min(1),
  sesja: id.nullable(),
  msc: z.array(kodMsc),
  /** Tekst z wzorami LaTeX ($…$ i $$…$$). Akapity oddzielone pustą linią. */
  abstrakt: z.string(),
  /** Nazwa nagrody przy wykładzie laureata. */
  nagroda: z.string().nullable(),
  dzien: data,
  od: godzina,
  do: godzina,
  sala: id,
  status: z.enum(['planowane', 'odwolane']),
  /** Sala sprzed zmiany, jeśli wystąpienie przeniesiono. */
  poprzedniaSala: id.nullable(),
});

export const rodzajeWydarzen = ['otwarcie', 'zamkniecie', 'przerwa', 'obiad', 'plakaty', 'bankiet', 'wycieczka', 'towarzyszace'] as const;

export const schematWydarzenia = z.object({
  id,
  rodzaj: z.enum(rodzajeWydarzen),
  nazwa: tekst,
  dzien: data,
  od: godzina,
  do: godzina,
  /** Sala, jeśli wydarzenie jest w miejscu obrad. */
  sala: id.nullable(),
  /** Miejsce poza salami (np. restauracja, przystań). */
  miejsce: z.string().nullable(),
});

export const schematPublikacji = z
  .object({
    wersja: z.literal(1),
    /** Chwila wygenerowania migawki (ISO 8601). */
    wygenerowano: z.string().min(1),
    /** true dla danych zmyślonych. */
    testowe: z.boolean(),
    strefaCzasowa: z.literal('Europe/Warsaw'),
    dni: z.array(data).min(1),
    sale: z.array(schematSali).min(1),
    sesje: z.array(schematSesji),
    wystapienia: z.array(schematWystapienia),
    wydarzenia: z.array(schematWydarzenia),
    /** Tylko osoby ze zgodą na publiczną listę: imię, nazwisko, afiliacja. */
    uczestnicy: z.array(schematOsoby),
  })
  .superRefine((p, ctx) => {
    const blad = (sciezka: (string | number)[], komunikat: string) =>
      ctx.addIssue({ code: 'custom', path: sciezka, message: komunikat });
    const unikalne = (nazwa: string, lista: { id: string }[]) => {
      const widziane = new Set<string>();
      lista.forEach((el, i) => {
        if (widziane.has(el.id)) blad([nazwa, i, 'id'], `Powtórzony identyfikator „${el.id}”`);
        widziane.add(el.id);
      });
      return widziane;
    };
    const sale = unikalne('sale', p.sale);
    const sesje = unikalne('sesje', p.sesje);
    unikalne('wystapienia', p.wystapienia);
    unikalne('wydarzenia', p.wydarzenia);
    const dni = new Set(p.dni);

    p.wystapienia.forEach((w, i) => {
      const s = ['wystapienia', i];
      if (!sale.has(w.sala)) blad([...s, 'sala'], `Nieznana sala „${w.sala}”`);
      if (w.poprzedniaSala !== null && !sale.has(w.poprzedniaSala)) blad([...s, 'poprzedniaSala'], 'Nieznana sala');
      if (w.sesja !== null && !sesje.has(w.sesja)) blad([...s, 'sesja'], `Nieznana sesja „${w.sesja}”`);
      if (w.typ === 'referat' && w.sesja === null) blad([...s, 'sesja'], 'Referat musi należeć do sesji');
      if (w.typ !== 'referat' && w.sesja !== null) blad([...s, 'sesja'], 'Tylko referat należy do sesji');
      if (!dni.has(w.dzien)) blad([...s, 'dzien'], `Dzień ${w.dzien} spoza dni Forum`);
      if (w.od >= w.do) blad([...s, 'do'], 'Koniec musi być po początku');
      if (w.autorzy.filter((a) => a.prezentuje).length !== 1) blad([...s, 'autorzy'], 'Dokładnie jedna osoba prezentuje');
    });
    p.wydarzenia.forEach((w, i) => {
      const s = ['wydarzenia', i];
      if (w.sala !== null && !sale.has(w.sala)) blad([...s, 'sala'], `Nieznana sala „${w.sala}”`);
      if (!dni.has(w.dzien)) blad([...s, 'dzien'], `Dzień ${w.dzien} spoza dni Forum`);
      if (w.od >= w.do) blad([...s, 'do'], 'Koniec musi być po początku');
    });
  });

export type Osoba = z.infer<typeof schematOsoby>;
export type Autor = z.infer<typeof schematAutora>;
export type Sala = z.infer<typeof schematSali>;
export type Sesja = z.infer<typeof schematSesji>;
export type TypWystapienia = (typeof typyWystapien)[number];
export type Wystapienie = z.infer<typeof schematWystapienia>;
export type RodzajWydarzenia = (typeof rodzajeWydarzen)[number];
export type Wydarzenie = z.infer<typeof schematWydarzenia>;
export type Publikacja = z.infer<typeof schematPublikacji>;
