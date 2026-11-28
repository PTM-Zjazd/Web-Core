/**
 * Widoki programu liczone z migawki „Publikacja”: wpisy kalendarza dnia, bloki sesji równoległych
 * i bloki jednej sesji. Czyste funkcje – bez Astro, żeby dało się je testować i użyć w skryptach.
 */
import { minuty } from '../lib/czas';
import type { Publikacja, Sala, Sesja, Wydarzenie, Wystapienie } from './publikacja';

export interface Indeks {
  sale: Map<string, Sala>;
  sesje: Map<string, Sesja>;
  wystapienia: Map<string, Wystapienie>;
  /** Kolejność sal z migawki. */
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

/** Wykłady w całej sali (plenarne i laureatów) – pełna szerokość kalendarza dnia. */
export const jestWykladem = (w: Wystapienie) => w.typ === 'plenarny' || w.typ === 'laureata';

const porownajCzas = (a: { od: string; do: string }, b: { od: string; do: string }) =>
  a.od.localeCompare(b.od) || a.do.localeCompare(b.do);

export const porownajWystapienia = (a: Wystapienie, b: Wystapienie) =>
  a.dzien.localeCompare(b.dzien) || porownajCzas(a, b) || a.id.localeCompare(b.id);

/** Czy dwa wystąpienia nakładają się w czasie (kolizje w „Moim planie”). */
export function nakladajaSie(a: { dzien: string; od: string; do: string }, b: { dzien: string; od: string; do: string }) {
  return a.dzien === b.dzien && a.od < b.do && b.od < a.do;
}

/** Identyfikator pseudo-sesji z referatami zgłoszonymi (spoza sesji tematycznych). */
export const ZGLOSZONE = 'zgloszone';

/* ------------------------------------------------------------------ bloki */

/** Sesja (albo referaty zgłoszone) w jednym bloku sesji równoległych. */
export interface SesjaWBloku {
  /** null – referaty zgłoszone. */
  sesja: Sesja | null;
  /** Identyfikator strony sesji (id sesji albo ZGLOSZONE). */
  klucz: string;
  /** Sala, w której jest większość referatów tej sesji w bloku. */
  sala: Sala;
  wystapienia: Wystapienie[];
  /** Numer tego bloku wśród bloków sesji (od 1). */
  numer: number;
}

/** Blok sesji równoległych: referaty z kilku sal, które nakładają się w czasie. */
export interface BlokRownolegly {
  /** „2027-09-06-1115” – kotwica #blok-… i klucz panelu. */
  id: string;
  dzien: string;
  od: string;
  do: string;
  sesje: SesjaWBloku[];
}

/** Blok jednej sesji (jedna kolumna kalendarza na stronie sesji). */
export interface BlokSesji {
  numer: number;
  /** Id bloku równoległego, w którym leży. */
  blok: string;
  dzien: string;
  od: string;
  do: string;
  sala: Sala;
  wystapienia: Wystapienie[];
}

export interface Program {
  ix: Indeks;
  bloki: BlokRownolegly[];
  /** Bloki każdej sesji (klucz: id sesji albo ZGLOSZONE). */
  blokiSesji: Map<string, BlokSesji[]>;
}

const najczestsza = (wystapienia: Wystapienie[]): string => {
  const ile = new Map<string, number>();
  for (const w of wystapienia) ile.set(w.sala, (ile.get(w.sala) ?? 0) + 1);
  return [...ile].sort((a, b) => b[1] - a[1])[0]?.[0] ?? wystapienia[0]!.sala;
};

/** Grupuje referaty (bez wykładów) w bloki: referaty jednego dnia, które stykają się lub nakładają. */
function grupujWBloki(wystapienia: Wystapienie[]): Wystapienie[][] {
  const grupy: Wystapienie[][] = [];
  let dzien = '';
  let koniec = '';
  for (const w of [...wystapienia].sort(porownajWystapienia)) {
    const ostatnia = grupy.at(-1);
    if (ostatnia && w.dzien === dzien && w.od <= koniec) {
      ostatnia.push(w);
      if (w.do > koniec) koniec = w.do;
    } else {
      grupy.push([w]);
      dzien = w.dzien;
      koniec = w.do;
    }
  }
  return grupy;
}

const policzone = new WeakMap<Publikacja, Program>();

/** Cały program w postaci dla stron: bloki równoległe i bloki sesji. Liczony raz na build. */
export function program(p: Publikacja): Program {
  const gotowy = policzone.get(p);
  if (gotowy) return gotowy;
  const wynik = policzProgram(p);
  policzone.set(p, wynik);
  return wynik;
}

function policzProgram(p: Publikacja): Program {
  const ix = indeks(p);
  const grupy = grupujWBloki(p.wystapienia.filter((w) => !jestWykladem(w)));
  const blokiSesji = new Map<string, BlokSesji[]>();
  const bloki: BlokRownolegly[] = grupy.map((grupa) => {
    const dzien = grupa[0]!.dzien;
    const od = grupa.reduce((m, w) => (w.od < m ? w.od : m), grupa[0]!.od);
    const doG = grupa.reduce((m, w) => (w.do > m ? w.do : m), grupa[0]!.do);
    const id = `${dzien}-${od.replace(':', '')}`;
    // Referaty sesji razem (także ten przeniesiony do innej sali); zgłoszone – osobno w każdej sali.
    const czesci = new Map<string, Wystapienie[]>();
    for (const w of grupa) {
      const klucz = w.sesja ?? `${ZGLOSZONE}:${w.poprzedniaSala ?? w.sala}`;
      czesci.set(klucz, [...(czesci.get(klucz) ?? []), w]);
    }
    const sesje = [...czesci.values()].map((lista): SesjaWBloku => {
      const sesja = lista[0]!.sesja ? (ix.sesje.get(lista[0]!.sesja) ?? null) : null;
      const salaId = sesja ? najczestsza(lista) : (lista[0]!.poprzedniaSala ?? lista[0]!.sala);
      const sala = ix.sale.get(salaId)!;
      const kluczSesji = sesja?.id ?? ZGLOSZONE;
      const dotychczas = blokiSesji.get(kluczSesji) ?? [];
      const numer = dotychczas.length + 1;
      dotychczas.push({
        numer,
        blok: id,
        dzien,
        od: lista.reduce((m, w) => (w.od < m ? w.od : m), lista[0]!.od),
        do: lista.reduce((m, w) => (w.do > m ? w.do : m), lista[0]!.do),
        sala,
        wystapienia: lista,
      });
      blokiSesji.set(kluczSesji, dotychczas);
      return { sesja, klucz: kluczSesji, sala, wystapienia: lista, numer };
    });
    sesje.sort((a, b) => (ix.kolejnoscSal.get(a.sala.id) ?? 0) - (ix.kolejnoscSal.get(b.sala.id) ?? 0));
    return { id, dzien, od, do: doG, sesje };
  });
  return { ix, bloki, blokiSesji };
}

/* ------------------------------------------------------------------ kalendarz dnia */

export type WpisDnia =
  | { rodzaj: 'wydarzenie'; od: string; do: string; wydarzenie: Wydarzenie }
  | { rodzaj: 'wyklad'; od: string; do: string; wystapienie: Wystapienie }
  | { rodzaj: 'laureaci'; od: string; do: string; wystapienia: Wystapienie[] }
  | { rodzaj: 'blok'; od: string; do: string; blok: BlokRownolegly };

/** Wykłady laureatów jednego dnia, które następują po sobie – jeden wpis „Wykłady laureatów nagród”. */
function blokiLaureatow(wyklady: Wystapienie[]): WpisDnia[] {
  const grupy: Wystapienie[][] = [];
  for (const w of [...wyklady].sort(porownajWystapienia)) {
    const ostatnia = grupy.at(-1);
    if (ostatnia && w.od <= ostatnia.at(-1)!.do) ostatnia.push(w);
    else grupy.push([w]);
  }
  return grupy.map((g) => ({ rodzaj: 'laureaci', od: g[0]!.od, do: g.at(-1)!.do, wystapienia: g }));
}

export function wpisyDnia(p: Publikacja, prog: Program, dzien: string): WpisDnia[] {
  const tegoDnia = p.wystapienia.filter((w) => w.dzien === dzien);
  return [
    ...p.wydarzenia.filter((w) => w.dzien === dzien).map((w): WpisDnia => ({ rodzaj: 'wydarzenie', od: w.od, do: w.do, wydarzenie: w })),
    ...tegoDnia.filter((w) => w.typ === 'plenarny').map((w): WpisDnia => ({ rodzaj: 'wyklad', od: w.od, do: w.do, wystapienie: w })),
    ...blokiLaureatow(tegoDnia.filter((w) => w.typ === 'laureata')),
    ...prog.bloki.filter((b) => b.dzien === dzien).map((b): WpisDnia => ({ rodzaj: 'blok', od: b.od, do: b.do, blok: b })),
  ].sort(porownajCzas);
}

/** Oś kalendarza dnia: 9:00–21:00 (rozszerza się, gdyby coś wypadło poza). */
export function zakresOsi(p: Publikacja): { od: number; do: number } {
  let od = 9 * 60;
  let doM = 21 * 60;
  for (const x of [...p.wystapienia, ...p.wydarzenia]) {
    od = Math.min(od, Math.floor(minuty(x.od) / 60) * 60);
    doM = Math.max(doM, Math.ceil(minuty(x.do) / 60) * 60);
  }
  return { od, do: doM };
}
