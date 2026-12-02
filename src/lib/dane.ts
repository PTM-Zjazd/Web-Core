/**
 * Dane programu i listy uczestników – jedno wejście dla całej strony (kontrakt API v3, pkt 4).
 *
 * - Bez danych z backendu (lokalnie, podgląd): dane testowe z src/data/test/dane-testowe.json
 *   (wspólne z backendem, wyciągnięte z makiety; nie zmieniać tylko po jednej stronie).
 * - W GitHub Actions z API_URL i BUILD_SECRET: krok „Dane z backendu” (scripts/pobierz-dane.mjs)
 *   zapisuje odpowiedź akcji `build` do dane/build/dane.json (ten sam kształt) i abstrakty PDF do
 *   public/abstrakty/. Sekret ma tylko tamten krok; build czyta gotowy plik.
 *
 * Do strony trafiają tylko pola publiczne, tak jak w eksporcie `build`: uczestnicy ze statusem
 * „zgloszony” i zgodą na listę (imię, nazwisko, afiliacja), zatwierdzone sesje, przyjęte referaty.
 * Prelegenci, ważne daty, komitety i teksty są w CMS (Web-Tresci), nie tutaj.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import testowe from '../data/test/dane-testowe.json';
import { BASE } from '../config';

/** Plik z backendu (scripts/pobierz-dane.mjs). Jest – dane z Arkusza; nie ma – dane testowe. */
const PLIK_BACKENDU = resolve('dane/build/dane.json');
const zBackendu = existsSync(PLIK_BACKENDU);

/** Dzień Forum: 0 = poniedziałek … 4 = piątek. */
export type Dzien = 0 | 1 | 2 | 3 | 4;

export interface Uczestnik {
  imie: string;
  nazwisko: string;
  afiliacja: string;
}

export interface Blok {
  dzien: Dzien;
  /** „GG:MM” albo „G:MM”. */
  od: string;
  do: string;
}

export interface Sesja {
  id: string;
  nazwa: string;
  sala: string;
  organizator: string;
  edukacyjna: boolean;
  bloki: Blok[];
}

export type TypReferatu = 'plenarny' | 'laureat' | 'edukacja' | 'sesja';

export interface Referat {
  id: string;
  typ: TypReferatu;
  tytul: string;
  prelegent: string;
  /** Identyfikator osoby (p1, l1…) – łączy referat z wpisem prelegenta w CMS; null – prelegent bez sylwetki. */
  prelegent_id: string | null;
  afiliacja: string;
  /** Klasyfikacja MSC 2020, np. „35K57”. */
  msc: string;
  sesja_id: string | null;
  dzien: Dzien;
  od: string;
  do: string;
  sala: string;
  /** Nazwa pliku abstraktu (np. „w1.pdf”, „W0123.pdf”) albo null. Adres: adresAbstraktu(). */
  pdf: string | null;
}

export interface Dane {
  wersja: number;
  wygenerowano: string | null;
  uczestnicy: Uczestnik[];
  sesje: Sesja[];
  referaty: Referat[];
}

interface Surowe {
  wersja?: number;
  wygenerowano?: string;
  uczestnicy: (Uczestnik & { status?: string; zgoda_lista?: boolean })[];
  sesje: (Sesja & { status?: string })[];
  referaty: (Referat & { status?: string })[];
}

/** Zostawia tylko pola publiczne (ten sam filtr, co eksport `build` po stronie Apps Scriptu). */
function publiczne(s: Surowe): Dane {
  return {
    wersja: s.wersja ?? 1,
    wygenerowano: s.wygenerowano ?? null,
    uczestnicy: s.uczestnicy
      .filter((u) => (u.status ?? 'zgloszony') === 'zgloszony' && u.zgoda_lista !== false)
      .map(({ imie, nazwisko, afiliacja }) => ({ imie, nazwisko, afiliacja: afiliacja ?? '' })),
    sesje: s.sesje
      .filter((x) => (x.status ?? 'zatwierdzona') === 'zatwierdzona')
      .map(({ id, nazwa, sala, organizator, edukacyjna, bloki }) => ({ id, nazwa, sala, organizator, edukacyjna, bloki })),
    referaty: s.referaty
      .filter((r) => (r.status ?? 'przyjete') === 'przyjete')
      .map(({ id, typ, tytul, prelegent, prelegent_id, afiliacja, msc, sesja_id, dzien, od, do: koniec, sala, pdf }) => ({
        id,
        typ,
        tytul,
        prelegent,
        prelegent_id,
        afiliacja,
        msc,
        sesja_id,
        dzien,
        od,
        do: koniec,
        sala,
        pdf,
      })),
  };
}

let pamiec: Promise<Dane> | null = null;

/** Dane strony (wczytane raz na build). */
export function dane(): Promise<Dane> {
  if (!pamiec) {
    const surowe = zBackendu ? (JSON.parse(readFileSync(PLIK_BACKENDU, 'utf8')) as Surowe) : (testowe as unknown as Surowe);
    pamiec = Promise.resolve(publiczne(surowe));
  }
  return pamiec;
}

/**
 * Jedyne miejsce, w którym powstaje adres pliku PDF abstraktu.
 * Dane testowe: public/test/abstrakty/. Dane z backendu: public/abstrakty/ (pobrane akcją build_pdf,
 * poza gitem), w dist/abstrakty/.
 */
export function adresAbstraktu(pdf: string | null): string | null {
  if (!pdf) return null;
  const baza = BASE.endsWith('/') ? BASE : `${BASE}/`;
  const katalog = zBackendu ? 'abstrakty' : 'test/abstrakty';
  return `${baza}${katalog}/${encodeURIComponent(pdf)}`;
}

/** „9:00” → 540. */
export function minutyZ(godzina: string): number {
  const [g, m] = godzina.split(':').map(Number);
  return (g ?? 0) * 60 + (m ?? 0);
}
