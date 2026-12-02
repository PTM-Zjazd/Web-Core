/**
 * Treści z CMS (Web-Tresci) w postaci gotowej dla stron.
 *
 * „Dziś” liczymy przy buildzie w strefie Forum – strona buduje się co noc, więc stany terminów
 * (minął, najbliższy, „za N dni”) są aktualne z dokładnością do doby. Skrypty w przeglądarce
 * przeliczają „za N dni” na bieżąco.
 */
import { getCollection, getEntry } from 'astro:content';
import { sciezka } from '../i18n';
import { dataKrotko, dataPelna, dzienWStrefie, zakresDat } from '../lib/czas';

const naDzien = (d: Date) => d.toISOString().slice(0, 10);

export interface Termin {
  id: string;
  /** RRRR-MM-DD */
  data: string;
  dataDo: string | null;
  /** „31 stycznia 2027”, „6–10 września 2027” */
  etykieta: string;
  /** Etykieta bez roku: „31 stycznia” (nagłówek tabeli opłat, „Najbliższy termin”). */
  etykietaBezRoku: string;
  /** „31.01” */
  krotka: string;
  opis: string;
  rejestracja: boolean;
  href: string | null;
  /** Tekst linku na karcie terminu („Jak zgłosić sesję”). */
  linkTekst: string | null;
  minal: boolean;
  /** Dni od dziś (ujemne – minął). */
  zaIle: number;
}

/** Link z CMS: adres https:// albo ścieżka podstrony, także z kotwicą (np. rejestracja#oplaty). */
export function linkTresci(link: string | undefined): string | null {
  if (!link) return null;
  if (/^https:\/\//.test(link)) return link;
  const [droga = '', kotwica] = link.split('#');
  return sciezka(droga.replace(/^\/+|\/+$/g, '')) + (kotwica ? `#${kotwica}` : '');
}

const dniMiedzy = (od: string, doDnia: string) =>
  Math.round((Date.parse(`${doDnia}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);

export async function terminy(dzis = dzienWStrefie(new Date())): Promise<Termin[]> {
  const pliki = await getCollection('wazne-daty');
  return pliki
    .flatMap((p) => p.data.terminy)
    .map((t) => {
      const data = naDzien(t.data);
      const dataDo = t.dataDo ? naDzien(t.dataDo) : null;
      const etykieta = t.etykieta ?? (dataDo ? zakresDat(data, dataDo) : dataPelna(data));
      return {
        id: t.id,
        data,
        dataDo,
        etykieta,
        etykietaBezRoku: etykieta.replace(/\s\d{4}$/, ''),
        krotka: t.krotka ?? dataKrotko(data),
        opis: t.opis,
        rejestracja: t.rejestracja,
        href: linkTresci(t.link) ?? (t.rejestracja ? sciezka('rejestracja') : null),
        linkTekst: t.etykieta_linku ?? null,
        minal: (dataDo ?? data) < dzis,
        zaIle: dniMiedzy(dzis, data),
      };
    })
    .sort((a, b) => a.data.localeCompare(b.data));
}

/** Najbliższy termin, który jeszcze nie minął (dziś też się liczy). */
export function najblizszy(lista: Termin[]): Termin | undefined {
  return lista.find((t) => !t.minal);
}

/** Termin o danym id – brak to błąd w treściach (build się zatrzymuje). */
export function termin(lista: Termin[], id: string): Termin {
  const t = lista.find((x) => x.id === id);
  if (!t) throw new Error(`Brak terminu „${id}” w Web-Tresci/wazne-daty.`);
  return t;
}

/** Czas Forum dla „Na miejscu” w menu: od pierwszego dnia (termin forum) do 4 dni później. */
export function okresForum(lista: Termin[]): { od: string; do: string } {
  const forum = termin(lista, 'forum');
  const koniec = new Date(`${forum.data}T12:00:00Z`);
  koniec.setUTCDate(koniec.getUTCDate() + 4);
  return { od: forum.data, do: naDzien(koniec) };
}

/** Wstawia etykiety terminów w miejsce {id} w tekście z CMS („Do {oplata} zwracamy…”). */
export function zDatami(tekst: string, lista: Termin[]): string {
  return tekst.replace(/\{([a-z0-9-]+)\}/g, (calosc, id: string) => lista.find((t) => t.id === id)?.etykieta ?? calosc);
}

export async function oplaty() {
  const [plik] = await getCollection('oplaty');
  return plik?.data ?? null;
}

const porownajOsoby = (a: { imie: string; nazwisko: string }, b: { imie: string; nazwisko: string }) =>
  a.nazwisko.localeCompare(b.nazwisko, 'pl', { numeric: true }) || a.imie.localeCompare(b.imie, 'pl');

/** Skład komitetu alfabetycznie po nazwisku – nikt nie jest wyróżniony. */
export async function komitet(nazwa: 'naukowy' | 'organizacyjny') {
  const wpis = await getEntry('komitety', nazwa);
  return [...(wpis?.data.osoby ?? [])].sort(porownajOsoby);
}

/** Patroni, sponsorzy i współorganizatorzy (CMS). Organizatorzy UG i PTM są stali. */
export async function partnerzy() {
  const [p] = await getCollection('patroni');
  const [s] = await getCollection('sponsorzy');
  const [w] = await getCollection('wspolorganizatorzy');
  return { patroni: p?.data.patroni ?? [], sponsorzy: s?.data.sponsorzy ?? [], wspolorganizatorzy: w?.data.wspolorganizatorzy ?? [] };
}

export async function poprzednieFora() {
  const [plik] = await getCollection('poprzednie-fora');
  return [...(plik?.data.fora ?? [])].sort((a, b) => b.numer - a.numer);
}

/** Zaproszeni prelegenci (plenarny) albo laureaci nagród, w kolejności z CMS. */
export async function prelegenci(rodzaj: 'plenarny' | 'laureat' = 'plenarny') {
  const lista = await getCollection('prelegenci', (p) => p.data.rodzaj === rodzaj);
  return lista.sort((a, b) => a.data.kolejnosc - b.data.kolejnosc || porownajOsoby(a.data, b.data));
}

/** Czy laureaci są ogłoszeni (Web-Tresci/nagrody). Do tego czasu strona ich nie pokazuje. */
export async function laureaciOgloszeni(): Promise<boolean> {
  const [plik] = await getCollection('nagrody');
  return plik?.data.ogloszeni ?? false;
}

export async function stronaTresci(klucz: string) {
  const wpis = await getEntry('strony', klucz);
  if (!wpis) throw new Error(`Brak strony „${klucz}” w Web-Tresci/strony/.`);
  return wpis;
}
