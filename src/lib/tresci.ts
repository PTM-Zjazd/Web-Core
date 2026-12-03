/**
 * Treści z CMS (Web-Tresci) dla widoków v4, w wybranym języku. Pola `*_en` puste – wersja polska.
 *
 * „Dziś” przy buildzie liczymy w strefie Forum (Europe/Warsaw); strona buduje się po każdej zmianie
 * treści i co noc, więc „najbliższy termin” jest aktualny z dokładnością do doby.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { locale, przeklad, sciezka, type Jezyk } from '../i18n';
import { dane, type Referat } from './dane';

const naDzien = (d: Date) => d.toISOString().slice(0, 10);

/** Dzisiejsza data RRRR-MM-DD w strefie Forum. */
export function dzisWarszawa(teraz = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(teraz);
}

/** „31 stycznia 2027” / „31 January 2027”. */
export function dataSlownie(data: string, jezyk: Jezyk): string {
  return new Intl.DateTimeFormat(locale(jezyk), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${data}T12:00:00Z`));
}

/** Link z CMS: adres https://, mailto: albo ścieżka podstrony, także z kotwicą (np. rejestracja#oplaty). */
export function linkCms(link: string | undefined, jezyk: Jezyk): string | null {
  if (!link) return null;
  if (/^(https:\/\/|mailto:)/.test(link)) return link;
  const [droga = '', kotwica] = link.split('#');
  return sciezka(droga.replace(/^\/+|\/+$/g, ''), jezyk) + (kotwica ? `#${kotwica}` : '');
}

export interface WaznaData {
  id: string;
  /** RRRR-MM-DD */
  data: string;
  dataDo: string | null;
  /** „Data testowa 1” albo data słownie. */
  etykieta: string;
  opis: string;
  glowna: boolean;
  href: string | null;
  /** Tekst przycisku przy linku (CMS: etykieta_linku). */
  akcja: string | null;
  minal: boolean;
  /** Dni od dziś do pierwszego dnia terminu (ujemne – już się zaczął). */
  zaIle: number;
  /** Termin właśnie trwa (dziś między pierwszym a ostatnim dniem). */
  trwa: boolean;
}

export interface Kalendarz {
  /** Daty są jeszcze umowne („data testowa”). */
  datyTestowe: boolean;
  terminy: WaznaData[];
  /** Pierwszy dzień Forum (termin „forum”), RRRR-MM-DD. */
  poczatekForum: string;
}

export async function wazneDaty(jezyk: Jezyk, dzis = dzisWarszawa()): Promise<Kalendarz> {
  const [plik] = await getCollection('wazne-daty');
  if (!plik) throw new Error('Brak pliku w Web-Tresci/wazne-daty/.');
  const terminy = plik.data.terminy
    .map((t): WaznaData => {
      const data = naDzien(t.data);
      const dataDo = t.dataDo ? naDzien(t.dataDo) : null;
      const etykieta = przeklad(t, 'etykieta', jezyk) ?? dataSlownie(data, jezyk);
      return {
        id: t.id,
        data,
        dataDo,
        etykieta,
        opis: przeklad(t, 'opis', jezyk),
        glowna: t.glowna,
        href: linkCms(t.link, jezyk),
        akcja: przeklad(t, 'etykieta_linku', jezyk) ?? null,
        minal: (dataDo ?? data) < dzis,
        zaIle: Math.round((Date.parse(data) - Date.parse(dzis)) / 86_400_000),
        trwa: data <= dzis && dzis <= (dataDo ?? data),
      };
    })
    .sort((a, b) => a.data.localeCompare(b.data));
  const forum = terminy.find((t) => t.id === 'forum');
  if (!forum) throw new Error('Brak terminu „forum” w Web-Tresci/wazne-daty.');
  return { datyTestowe: plik.data.datyTestowe, terminy, poczatekForum: forum.data };
}

/** Termin z Ważnych dat po id; brak = błąd budowy (strony odwołują się do terminów po id). */
export function terminWg(kalendarz: Kalendarz, id: string): WaznaData {
  const t = kalendarz.terminy.find((x) => x.id === id);
  if (!t) throw new Error(`Brak terminu „${id}” w Web-Tresci/wazne-daty.`);
  return t;
}

const przesunDzien = (data: string, dni: number) => {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dni);
  return naDzien(d);
};

/**
 * Daty pobytu w formularzu rejestracji: zakres wokół Forum (POBYT_WOKOL_FORUM w src/config.ts)
 * i podpowiedź – dzień przed Forum do ostatniego dnia Forum.
 */
export function zakresPobytu(kalendarz: Kalendarz, jezyk: Jezyk, wokol: { przed: number; po: number }) {
  const forum = terminWg(kalendarz, 'forum');
  const koniec = forum.dataDo ?? forum.data;
  const od = przesunDzien(forum.data, -wokol.przed);
  const doDnia = przesunDzien(koniec, wokol.po);
  return {
    od,
    do: doDnia,
    etykietaOd: dataSlownie(od, jezyk),
    etykietaDo: dataSlownie(doDnia, jezyk),
    przyjazd: przesunDzien(forum.data, -1),
    wyjazd: koniec,
  };
}

/** Opłaty i dane do przelewu (Web-Tresci/oplaty) w wybranym języku. */
export async function oplaty(jezyk: Jezyk) {
  const [plik] = await getCollection('oplaty');
  if (!plik) throw new Error('Brak pliku w Web-Tresci/oplaty/.');
  const o = plik.data;
  return {
    nizszaDo: o.nizszaDo,
    terminPlatnosci: o.terminPlatnosci,
    kategorie: o.kategorie.map((k) => ({ nazwa: przeklad(k, 'nazwa', jezyk), nizsza: k.nizsza, wyzsza: k.wyzsza })),
    obejmuje: przeklad(o, 'obejmuje', jezyk),
    przelew: {
      ...o.przelew,
      odbiorca: przeklad(o.przelew, 'odbiorca', jezyk),
      tytul: przeklad(o.przelew, 'tytul', jezyk),
    },
    faktura: przeklad(o, 'faktura', jezyk),
    wsparcie: o.wsparcie
      ? { tytul: przeklad(o.wsparcie, 'tytul', jezyk), tekst: przeklad(o.wsparcie, 'tekst', jezyk) }
      : null,
  };
}

/** Data dnia Forum (0 = poniedziałek) – RRRR-MM-DD. */
export function dataDnia(poczatek: string, dzien: number): string {
  const d = new Date(`${poczatek}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dzien);
  return naDzien(d);
}

/* ---------------------------------------------------------------- prelegenci (sylwetki) */

export interface Osoba {
  /** Identyfikator wpisu (nazwa pliku), np. prelegent-testowy-1 – część adresu sylwetki. */
  slug: string;
  imie: string;
  nazwisko: string;
  nazwa: string;
  afiliacja: string;
  /** Dziedzina pod portretem na stronie głównej (CMS, opcjonalnie). */
  dziedzina: string | null;
  rodzaj: 'plenarny' | 'laureat';
  nagroda: string | null;
  nagrodaKrotka: string | null;
  grupaNagrody: 'banach' | 'ptm';
  uzasadnienie: string | null;
  stronaDomowa: string | null;
  zdjecie: CollectionEntry<'prelegenci'>['data']['zdjecie'];
  prelegent_id: string;
  /** Adres sylwetki: program/plenarne/<slug> albo program/nagrody/<slug>. */
  href: string;
  /** Wykład z danych programu (plenarny albo wykład laureata). */
  wyklad: Referat | null;
  wpis: CollectionEntry<'prelegenci'>;
}

/** Ścieżka sylwetki bez BASE (do sciezka()). */
export function drogaSylwetki(rodzaj: 'plenarny' | 'laureat', slug: string): string {
  return `program/${rodzaj === 'plenarny' ? 'plenarne' : 'nagrody'}/${slug}`;
}

/** Zaproszeni prelegenci i laureaci w kolejności z CMS, połączeni z wykładami z danych programu. */
export async function osoby(jezyk: Jezyk, rodzaj?: 'plenarny' | 'laureat'): Promise<Osoba[]> {
  const [wpisy, d] = await Promise.all([getCollection('prelegenci', (p) => !rodzaj || p.data.rodzaj === rodzaj), dane()]);
  return wpisy
    .sort((a, b) => (a.data.rodzaj === b.data.rodzaj ? 0 : a.data.rodzaj === 'plenarny' ? -1 : 1) || a.data.kolejnosc - b.data.kolejnosc)
    .map((wpis) => {
      const x = wpis.data;
      const typ = x.rodzaj === 'plenarny' ? 'plenarny' : 'laureat';
      const wyklad = d.referaty.find((r) => r.prelegent_id === x.prelegent_id && r.typ === typ) ?? null;
      const nagroda = przeklad(x, 'nagroda', jezyk) ?? null;
      return {
        slug: wpis.id,
        imie: x.imie,
        nazwisko: x.nazwisko,
        nazwa: `${x.imie} ${x.nazwisko}`,
        afiliacja: x.afiliacja,
        dziedzina: przeklad(x, 'dziedzina', jezyk) ?? null,
        rodzaj: x.rodzaj,
        nagroda,
        nagrodaKrotka: przeklad(x, 'nagrodaKrotka', jezyk) ?? nagroda,
        grupaNagrody: x.grupaNagrody,
        uzasadnienie: przeklad(x, 'uzasadnienie', jezyk) ?? null,
        stronaDomowa: x.stronaDomowa ?? null,
        zdjecie: x.zdjecie,
        prelegent_id: x.prelegent_id,
        href: sciezka(drogaSylwetki(x.rodzaj, wpis.id), jezyk),
        wyklad,
        wpis,
      };
    });
}

/* ---------------------------------------------------------------- partnerzy */

export interface Partner {
  nazwa: string;
  link: string | null;
  logo: CollectionEntry<'patroni'>['data']['patroni'][number]['logo'];
}

export async function partnerzy(jezyk: Jezyk): Promise<{ patroni: Partner[]; sponsorzy: Partner[]; wspolorganizatorzy: Partner[] }> {
  const [p] = await getCollection('patroni');
  const [s] = await getCollection('sponsorzy');
  const [w] = await getCollection('wspolorganizatorzy');
  const mapuj = (x: { nazwa: string; nazwa_en?: string | undefined; link?: string | undefined; logo?: Partner['logo'] }): Partner => ({
    nazwa: przeklad(x, 'nazwa', jezyk),
    link: x.link ?? null,
    logo: x.logo,
  });
  return {
    patroni: (p?.data.patroni ?? []).map(mapuj),
    sponsorzy: (s?.data.sponsorzy ?? []).map(mapuj),
    wspolorganizatorzy: (w?.data.wspolorganizatorzy ?? []).map(mapuj),
  };
}

/* ---------------------------------------------------------------- O Forum */

export interface CzlonekKomitetu {
  imie: string;
  nazwisko: string;
  nazwa: string;
  afiliacja: string;
  opis: string | null;
}

/** Skład komitetu alfabetycznie po nazwisku (nikt nie jest wyróżniony). */
export async function komitet(nazwa: 'naukowy' | 'organizacyjny', jezyk: Jezyk): Promise<CzlonekKomitetu[]> {
  const wpis = await getEntry('komitety', nazwa);
  const kol = new Intl.Collator('pl', { numeric: true });
  return [...(wpis?.data.osoby ?? [])]
    .sort((a, b) => kol.compare(a.nazwisko, b.nazwisko) || kol.compare(a.imie, b.imie))
    .map((o) => ({ imie: o.imie, nazwisko: o.nazwisko, nazwa: `${o.imie} ${o.nazwisko}`, afiliacja: o.afiliacja, opis: przeklad(o, 'opis', jezyk) ?? null }));
}

export interface WydarzenieOsi {
  /** RRRR-MM-DD */
  data: string;
  forum: boolean;
  nazwa: string;
  krotka: string;
  kiedy: string;
  miasto: string;
  link: string | null;
}

/**
 * Oś czasu „Fora i zjazdy od 2006 roku” (Web-Tresci/os-czasu) z 11. Forum na końcu – data i etykieta
 * z Ważnych dat (termin „forum”).
 */
export async function osCzasu(jezyk: Jezyk, forum11: { nazwa: string; krotka: string; miasto: string }): Promise<WydarzenieOsi[]> {
  const [plik] = await getCollection('os-czasu');
  const kal = await wazneDaty(jezyk);
  const forum = kal.terminy.find((x) => x.id === 'forum');
  const miesiac = (d: string) => {
    const t = new Intl.DateTimeFormat(locale(jezyk), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
    return t.charAt(0).toLocaleUpperCase(locale(jezyk)) + t.slice(1);
  };
  const lista: WydarzenieOsi[] = (plik?.data.wydarzenia ?? []).map((e) => {
    const data = naDzien(e.data);
    return {
      data,
      forum: e.typ === 'forum',
      nazwa: przeklad(e, 'nazwa', jezyk),
      krotka: przeklad(e, 'krotka', jezyk),
      kiedy: przeklad(e, 'kiedy', jezyk) ?? miesiac(data),
      miasto: przeklad(e, 'miasto', jezyk),
      link: e.link ?? null,
    };
  });
  if (forum) {
    lista.push({ data: forum.data, forum: true, nazwa: forum11.nazwa, krotka: forum11.krotka, kiedy: forum.etykieta, miasto: forum11.miasto, link: null });
  }
  return lista.sort((a, b) => a.data.localeCompare(b.data));
}

/* ---------------------------------------------------------------- strony z CMS */

export async function strona(klucz: string) {
  const wpis = await getEntry('strony', klucz);
  if (!wpis) throw new Error(`Brak strony „${klucz}” w Web-Tresci/strony/.`);
  return wpis;
}

/** Strona tekstowa ze stopki (Web-Tresci/strony-tekstowe/<klucz>.yml). */
export async function stronaTekstowa(klucz: string) {
  const wpis = await getEntry('strony-tekstowe', klucz);
  if (!wpis) throw new Error(`Brak strony „${klucz}” w Web-Tresci/strony-tekstowe/.`);
  return wpis;
}

/** Kawałek wiersza: zwykły tekst albo link ([tekst](adres) w CMS). */
export interface Fragment {
  tekst: string;
  href?: string;
}

export type BlokTekstu = { lista: false; fragmenty: Fragment[] } | { lista: true; elementy: Fragment[][] };

/** [tekst](adres) w tekście z CMS. Znaczniki do podmiany, np. [ADRES E-MAIL], zostają zwykłym tekstem. */
export function fragmenty(tekst: string, jezyk: Jezyk): Fragment[] {
  const wynik: Fragment[] = [];
  let od = 0;
  for (const m of tekst.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const href = linkCms(m[2], jezyk);
    if (href === null) continue;
    if (m.index > od) wynik.push({ tekst: tekst.slice(od, m.index) });
    wynik.push({ tekst: m[1] ?? '', href });
    od = m.index + m[0].length;
  }
  if (od < tekst.length) wynik.push({ tekst: tekst.slice(od) });
  return wynik;
}

/**
 * Treść strony tekstowej: bloki rozdzielone pustą linią. Blok, którego wiersze zaczynają się od „- ”,
 * jest listą; pozostałe to akapity (wiersze łączone spacją).
 */
export function blokiTekstu(tekst: string | undefined | null, jezyk: Jezyk): BlokTekstu[] {
  return (tekst ?? '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b): BlokTekstu => {
      const wiersze = b.split('\n').map((w) => w.trim());
      if (wiersze.every((w) => w.startsWith('- '))) {
        return { lista: true, elementy: wiersze.map((w) => fragmenty(w.slice(2).trim(), jezyk)) };
      }
      return { lista: false, fragmenty: fragmenty(wiersze.join(' ').replace(/\s+/g, ' '), jezyk) };
    });
}

/** Tekst z CMS w akapitach (pola *_en: akapity rozdzielone pustą linią). */
export function akapity(tekst: string | undefined | null): string[] {
  return (tekst ?? '')
    .split(/\n\s*\n/)
    .map((a) => a.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/* ---------------------------------------------------------------- dni i godziny Forum */

/** „Poniedziałek, data testowa” albo „Poniedziałek, 6 września” (po angielsku „Monday, 6 September”). */
export function etykietaDnia(kal: Kalendarz, dzien: number, jezyk: Jezyk, nazwy: readonly string[]): string {
  const nazwa = nazwy[dzien] ?? '';
  if (kal.datyTestowe) return `${nazwa}, ${jezyk === 'en' ? 'test date' : 'data testowa'}`;
  const data = new Intl.DateTimeFormat(locale(jezyk), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${dataDnia(kal.poczatekForum, dzien)}T12:00:00Z`));
  return `${nazwa}, ${data}`;
}

/** „10:00–11:00” (zawsze zapis 24-godzinny). */
export function godziny(od: string, doG: string): string {
  return `${od}–${doG}`;
}

/** Data dnia Forum pod nazwą dnia: „data testowa” albo „6 września” / „6 September”. */
export function dataDniaKrotko(kal: Kalendarz, dzien: number, jezyk: Jezyk): string {
  if (kal.datyTestowe) return jezyk === 'en' ? 'test date' : 'data testowa';
  return new Intl.DateTimeFormat(locale(jezyk), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${dataDnia(kal.poczatekForum, dzien)}T12:00:00Z`));
}
