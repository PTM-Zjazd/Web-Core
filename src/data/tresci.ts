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

export async function aktualnosci() {
  const wpisy = await getCollection('aktualnosci', (w) => !w.data.szkic);
  return wpisy.sort((a, b) => b.data.data.getTime() - a.data.data.getTime() || a.id.localeCompare(b.id));
}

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
  minal: boolean;
  /** Dni od dziś (ujemne – minął). */
  zaIle: number;
}

/** Link z CMS: adres https:// albo ścieżka podstrony (np. rejestracja). */
export function linkTresci(link: string | undefined): string | null {
  if (!link) return null;
  if (/^https:\/\//.test(link)) return link;
  return sciezka(link.replace(/^\/+|\/+$/g, ''));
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

export async function partnerzy() {
  const [plik] = await getCollection('partnerzy');
  return plik?.data ?? { organizatorzy: [], patroni: [], sponsorzy: [] };
}

export async function poprzednieFora() {
  const [plik] = await getCollection('historia');
  return [...(plik?.data.fora ?? [])].sort((a, b) => b.numer - a.numer);
}

export async function prelegenci() {
  const lista = await getCollection('prelegenci', (p) => p.data.rodzaj === 'plenarny');
  return lista.sort((a, b) => a.data.kolejnosc - b.data.kolejnosc || porownajOsoby(a.data, b.data));
}

export async function stronaTresci(klucz: string) {
  const wpis = await getEntry('strony', klucz);
  if (!wpis) throw new Error(`Brak strony „${klucz}” w Web-Tresci/strony/.`);
  return wpis;
}
