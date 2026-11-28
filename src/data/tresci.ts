/**
 * Treści z CMS (Web-Tresci) w postaci gotowej dla stron: aktualności bez szkiców, terminy ze stanem
 * (minął / przesunięty), prelegenci w kolejności. „Dziś” liczymy przy buildzie w strefie Forum –
 * strona buduje się co noc, więc stany terminów są aktualne z dokładnością do doby.
 */
import { getCollection } from 'astro:content';
import { sciezka } from '../i18n';
import { dzienWStrefie } from '../lib/czas';

export async function aktualnosci() {
  const wpisy = await getCollection('aktualnosci', (w) => !w.data.szkic);
  return wpisy.sort((a, b) => b.data.data.getTime() - a.data.data.getTime() || a.id.localeCompare(b.id));
}

export interface Termin {
  etykieta: string;
  /** RRRR-MM-DD */
  data: string;
  poprzedniaData: string | null;
  href: string | null;
  minal: boolean;
}

const naDzien = (d: Date) => d.toISOString().slice(0, 10);

/** Link terminu: adres https:// albo ścieżka podstrony (np. rejestracja/oplaty). */
export function linkTresci(link: string | undefined): string | null {
  if (!link) return null;
  if (/^https:\/\//.test(link)) return link;
  return sciezka(link.replace(/^\/+|\/+$/g, ''));
}

export async function terminy(dzis = dzienWStrefie(new Date())): Promise<Termin[]> {
  const pliki = await getCollection('wazne-daty');
  return pliki
    .flatMap((p) => p.data.terminy)
    .map((t) => ({
      etykieta: t.etykieta,
      data: naDzien(t.data),
      poprzedniaData: t.poprzedniaData ? naDzien(t.poprzedniaData) : null,
      href: linkTresci(t.link),
      minal: naDzien(t.data) < dzis,
    }))
    .sort((a, b) => a.data.localeCompare(b.data));
}

export async function prelegenci(rodzaj: 'plenarny' | 'laureat') {
  const lista = await getCollection('prelegenci', (p) => p.data.rodzaj === rodzaj);
  return lista.sort((a, b) => a.data.kolejnosc - b.data.kolejnosc || a.data.nazwisko.localeCompare(b.data.nazwisko, 'pl'));
}
