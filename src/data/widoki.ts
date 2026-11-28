/**
 * Widoki programu liczone z migawki „Publikacja”: wiersze harmonogramu, bloki sesji równoległych,
 * mapa tygodnia, grupy MSC. Czyste funkcje – bez Astro, żeby dało się je testować i użyć w skryptach.
 */
import { minuty } from '../lib/czas';
import { dzialMsc } from './msc';
import type { Publikacja, RodzajWydarzenia, Sala, Sesja, Wydarzenie, Wystapienie } from './publikacja';

export interface Indeks {
  sale: Map<string, Sala>;
  sesje: Map<string, Sesja>;
  wystapienia: Map<string, Wystapienie>;
  /** Kolejność sal z migawki (kolumny siatek). */
  kolejnoscSal: Map<string, number>;
}

export function indeks(p: Publikacja): Indeks {
  return {
    sale: new Map(p.sale.map((s) => [s.id, s])),
    sesje: new Map(p.sesje.map((s) => [s.id, s])),
    wystapienia: new Map(p.wystapienia.map((w) => [w.id, w])),
    kolejnoscSal: new Map(p.sale.map((s, i) => [s.id, i])),
  };
}

export function prezentujacy(w: Wystapienie) {
  return w.autorzy.find((a) => a.prezentuje) ?? w.autorzy[0]!;
}

export const imieNazwisko = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;

/** Wykłady w całej sali (plenarne i laureatów) – pełna szerokość harmonogramu. */
export const jestWykladem = (w: Wystapienie) => w.typ === 'plenarny' || w.typ === 'laureata';

const porownajCzas = (a: { od: string; do: string }, b: { od: string; do: string }) =>
  a.od.localeCompare(b.od) || a.do.localeCompare(b.do);

/* ------------------------------------------------------------------ harmonogram (lista) */

export interface KolumnaBloku {
  sala: Sala;
  /** Sesje w tej sali w czasie bloku (zwykle jedna). */
  sesje: Sesja[];
  /** Kolumna z wystąpieniami zgłoszonymi (spoza sesji). */
  zgloszone: boolean;
  /** Kody MSC kolumny: sesji albo – dla zgłoszonych – samych wystąpień. */
  msc: string[];
  wpisy: { wiersz: number; wystapienie: Wystapienie }[];
}

export interface BlokRownolegly {
  od: string;
  do: string;
  /** Godziny rozpoczęcia kolejnych wierszy bloku. */
  godziny: string[];
  kolumny: KolumnaBloku[];
}

export type WierszDnia =
  | { rodzaj: 'wydarzenie'; od: string; do: string; wydarzenie: Wydarzenie }
  | { rodzaj: 'wyklad'; od: string; do: string; wystapienie: Wystapienie }
  | ({ rodzaj: 'blok' } & BlokRownolegly);

/** Łączy wystąpienia w sesjach i zgłoszone w bloki, które stykają się lub nakładają w czasie. */
function bloki(wystapienia: Wystapienie[], ix: Indeks): BlokRownolegly[] {
  const posortowane = [...wystapienia].sort(porownajCzas);
  const grupy: Wystapienie[][] = [];
  let koniec = '';
  for (const w of posortowane) {
    const ostatnia = grupy.at(-1);
    if (ostatnia && w.od <= koniec) {
      ostatnia.push(w);
      if (w.do > koniec) koniec = w.do;
    } else {
      grupy.push([w]);
      koniec = w.do;
    }
  }
  return grupy.map((grupa) => {
    const godziny = [...new Set(grupa.map((w) => w.od))].sort();
    const sale = [...new Set(grupa.map((w) => w.sala))].sort(
      (a, b) => (ix.kolejnoscSal.get(a) ?? 0) - (ix.kolejnoscSal.get(b) ?? 0),
    );
    const kolumny = sale.map((salaId): KolumnaBloku => {
      const wSali = grupa.filter((w) => w.sala === salaId);
      const idSesji = [...new Set(wSali.map((w) => w.sesja).filter((s): s is string => s !== null))];
      const sesje = idSesji.map((id) => ix.sesje.get(id)!).filter(Boolean);
      const zgloszone = wSali.some((w) => w.sesja === null);
      const msc = sesje.length > 0 ? sesje.flatMap((s) => s.msc) : [...new Set(wSali.flatMap((w) => w.msc))].sort();
      return {
        sala: ix.sale.get(salaId)!,
        sesje,
        zgloszone,
        msc: [...new Set(msc)],
        wpisy: wSali.map((w) => ({ wiersz: godziny.indexOf(w.od) + 1, wystapienie: w })),
      };
    });
    return {
      od: grupa[0]!.od,
      do: grupa.reduce((m, w) => (w.do > m ? w.do : m), grupa[0]!.do),
      godziny,
      kolumny,
    };
  });
}

export function wierszeDnia(p: Publikacja, ix: Indeks, dzien: string): WierszDnia[] {
  const wystapienia = p.wystapienia.filter((w) => w.dzien === dzien);
  const wiersze: WierszDnia[] = [
    ...p.wydarzenia
      .filter((w) => w.dzien === dzien)
      .map((w): WierszDnia => ({ rodzaj: 'wydarzenie', od: w.od, do: w.do, wydarzenie: w })),
    ...wystapienia.filter(jestWykladem).map((w): WierszDnia => ({ rodzaj: 'wyklad', od: w.od, do: w.do, wystapienie: w })),
    ...bloki(
      wystapienia.filter((w) => !jestWykladem(w)),
      ix,
    ).map((b): WierszDnia => ({ rodzaj: 'blok', ...b })),
  ];
  return wiersze.sort(porownajCzas);
}

/* ------------------------------------------------------------------ mapa tygodnia */

export type TypBlokuMapy = 'wyklad' | 'sesje' | 'przerwa' | 'towarzyszace';

export interface BlokMapy {
  typ: TypBlokuMapy;
  od: string;
  do: string;
  /** Nazwa w bloku (np. „Wykład plenarny”, „Przerwa obiadowa”). */
  nazwa: string;
  /** Dla sesji: liczba sal i krótkie nazwy sesji. */
  sale?: number;
  skroty?: string[];
}

export const typMapyWydarzenia: Record<RodzajWydarzenia, TypBlokuMapy> = {
  otwarcie: 'wyklad',
  zamkniecie: 'wyklad',
  przerwa: 'przerwa',
  obiad: 'przerwa',
  bankiet: 'towarzyszace',
  wycieczka: 'towarzyszace',
  towarzyszace: 'towarzyszace',
};

export function blokiMapy(p: Publikacja, ix: Indeks, dzien: string, nazwy: { sesjeZgloszone: string }): BlokMapy[] {
  return wierszeDnia(p, ix, dzien).map((w): BlokMapy => {
    if (w.rodzaj === 'wydarzenie') {
      return { typ: typMapyWydarzenia[w.wydarzenie.rodzaj], od: w.od, do: w.do, nazwa: w.wydarzenie.nazwa };
    }
    if (w.rodzaj === 'wyklad') return { typ: 'wyklad', od: w.od, do: w.do, nazwa: w.wystapienie.typ };
    const skroty = w.kolumny.flatMap((k) => (k.sesje.length > 0 ? k.sesje.map((s) => s.skrot) : [nazwy.sesjeZgloszone]));
    return { typ: 'sesje', od: w.od, do: w.do, nazwa: '', sale: w.kolumny.length, skroty };
  });
}

/* ------------------------------------------------------------------ siatka dnia */

export interface PozycjaSiatki {
  od: string;
  do: string;
  /** Kolumna sali (1…liczba sal) albo null dla wydarzeń bez sali (pełna szerokość). */
  kolumna: number | null;
  wystapienie?: Wystapienie;
  wydarzenie?: Wydarzenie;
}

export function pozycjeSiatki(p: Publikacja, ix: Indeks, dzien: string): PozycjaSiatki[] {
  const kolumna = (sala: string | null) => (sala === null ? null : (ix.kolejnoscSal.get(sala) ?? 0) + 1);
  return [
    ...p.wydarzenia
      .filter((w) => w.dzien === dzien)
      .map((w) => ({ od: w.od, do: w.do, kolumna: kolumna(w.sala), wydarzenie: w })),
    ...p.wystapienia
      .filter((w) => w.dzien === dzien)
      .map((w) => ({ od: w.od, do: w.do, kolumna: kolumna(w.sala), wystapienie: w })),
  ].sort(porownajCzas);
}

/** Zakres osi czasu dnia w minutach, zaokrąglony do pełnych godzin, co najmniej `od`–`do`. */
export function zakresOsi(p: Publikacja, min = { od: 8 * 60, do: 20 * 60 }): { od: number; do: number } {
  let od = min.od;
  let doM = min.do;
  for (const x of [...p.wystapienia, ...p.wydarzenia]) {
    od = Math.min(od, Math.floor(minuty(x.od) / 60) * 60);
    doM = Math.max(doM, Math.ceil(minuty(x.do) / 60) * 60);
  }
  return { od, do: doM };
}

/* ------------------------------------------------------------------ MSC i sesje */

export interface GrupaMsc {
  dzial: string;
  kody: { kod: string; wystapienia: Wystapienie[] }[];
}

/** Wystąpienia (bez odwołanych na końcu listy) pogrupowane po działach i kodach MSC. */
export function grupyMsc(p: Publikacja): GrupaMsc[] {
  const kody = new Map<string, Wystapienie[]>();
  for (const w of p.wystapienia) {
    for (const kod of new Set(w.msc)) {
      const lista = kody.get(kod) ?? [];
      lista.push(w);
      kody.set(kod, lista);
    }
  }
  const dzialy = new Map<string, GrupaMsc>();
  for (const kod of [...kody.keys()].sort()) {
    const d = dzialMsc(kod);
    const grupa = dzialy.get(d) ?? { dzial: d, kody: [] };
    grupa.kody.push({ kod, wystapienia: kody.get(kod)!.sort(porownajWystapienia) });
    dzialy.set(d, grupa);
  }
  return [...dzialy.values()];
}

export const porownajWystapienia = (a: Wystapienie, b: Wystapienie) =>
  a.dzien.localeCompare(b.dzien) || porownajCzas(a, b) || a.id.localeCompare(b.id);

export function wystapieniaSesji(p: Publikacja, sesja: string): Wystapienie[] {
  return p.wystapienia.filter((w) => w.sesja === sesja).sort(porownajWystapienia);
}

/** Terminy sesji: ciągłe odcinki w jednej sali danego dnia. */
export function terminySesji(wystapienia: Wystapienie[]): { dzien: string; od: string; do: string; sala: string }[] {
  const terminy: { dzien: string; od: string; do: string; sala: string }[] = [];
  for (const w of wystapienia) {
    const t = terminy.at(-1);
    if (t && t.dzien === w.dzien && t.sala === w.sala && w.od <= t.do) {
      if (w.do > t.do) t.do = w.do;
    } else {
      terminy.push({ dzien: w.dzien, od: w.od, do: w.do, sala: w.sala });
    }
  }
  return terminy;
}

/** Czy dwa wystąpienia nakładają się w czasie (do kolizji w „Moim planie”). */
export function nakladajaSie(a: { dzien: string; od: string; do: string }, b: { dzien: string; od: string; do: string }) {
  return a.dzien === b.dzien && a.od < b.do && b.od < a.do;
}
