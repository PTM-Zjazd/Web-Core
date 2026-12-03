/**
 * Program Forum dla działu Program (makieta v4).
 *
 * Kalendarz składa się z dwóch źródeł:
 * - danych programu (Arkusz, src/lib/dane.ts): wykłady plenarne, bloki sesji tematycznych i referaty,
 *   wykłady laureatów i wystąpienia edukacyjne;
 * - programu ramowego z CMS (Web-Tresci/program-ramowy): otwarcie i nagrody, panele i warsztaty,
 *   wydarzenia towarzyszące, posiłki i przerwy.
 *
 * „Mój plan” zapisuje w przeglądarce klucze: referat – jego id z Arkusza (W1, R001…), wydarzenie
 * programu ramowego – typ-dzień-godzina (np. tow-2-1900).
 */
import { getCollection } from 'astro:content';
import { przeklad, sciezka, t, type Jezyk } from '../i18n';
import { liczba } from './odmiana';
import { normalizuj } from './szukaj';
import { adresAbstraktu, dane, minutyZ, type Blok, type Dzien, type Referat, type Sesja } from './dane';
import { etykietaDnia, godziny, osoby, wazneDaty, type Kalendarz, type Osoba } from './tresci';

export type TypWydarzenia = 'plen' | 'sesje' | 'nagrody' | 'edu' | 'tow' | 'posilek' | 'przerwa';
export const TYPY: readonly TypWydarzenia[] = ['plen', 'sesje', 'nagrody', 'edu', 'tow', 'posilek', 'przerwa'];
/** Typy wystąpień w abstraktach (filtr „Typ wystąpienia”). */
export const TYPY_WYSTAPIEN = ['plen', 'nagrody', 'sesje', 'edu'] as const;
export type TypWystapienia = (typeof TYPY_WYSTAPIEN)[number];

/** Ikony – ścieżki SVG w polu 24×24, rysowane obrysem. */
export const IKONY = {
  mic: 'M9 3h6v11H9zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  medal: 'M8 3l4 7 4-7M12 10a5 5 0 1 0 0 10a5 5 0 1 0 0-10z',
  book: 'M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  fork: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 3c-2.5 2-2.5 7 0 9v9',
  cup: 'M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2',
  pin: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5z',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7v5l3 2',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  pdf: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4',
  plus: 'M12 5v14M5 12h14',
  ok: 'M5 12.5l4.5 4.5L19 7',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM20 20l-4-4',
  cal: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',
  calPlan: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M9 15l2 2 4-4',
  dalej: 'M9 6l6 6-6 6',
  x: 'M5 5l14 14M19 5L5 19',
  budynek: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6',
  pociag: 'M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 10h16M9 17l-2 4M15 17l2 4M8 13.5h.01M16 13.5h.01',
  lozko: 'M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-8v6M6.5 12a1.5 1.5 0 1 0 0-3a1.5 1.5 0 0 0 0 3z',
  wieza: 'M12 3v4M12 3l4 2-4 2M8 21V11l4-4 4 4v10M5 21h14M11 21v-4h2v4',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  birret: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  osoby: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM2 21c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2 .7 3.4 2.6 4 5.5',
  gmach: 'M3 9.5L12 4l9 5.5M4.5 10h15M6 10v8M10 10v8M14 10v8M18 10v8M3.5 18.5h17M2.5 21h19',
  koperta: 'M3 5h18v14H3zM3 6l9 7 9-7',
  wstecz: 'M15 6l-6 6 6 6',
  formularz: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h5',
  strzalka: 'M5 12h14M13 6l6 6-6 6',
  strzalkaWstecz: 'M19 12H5M11 6l-6 6 6 6',
  karta: 'M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5zM2.5 9.5h19M6 15h4',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  gotowe: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM8 12.5l2.8 2.8L16.5 9.5',
  kolko: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z',
  wgraj: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
} as const;
export type Ikona = keyof typeof IKONY;

export const IKONA_TYPU: Record<TypWydarzenia, Ikona> = {
  plen: 'mic',
  sesje: 'grid',
  nagrody: 'medal',
  edu: 'book',
  tow: 'star',
  posilek: 'fork',
  przerwa: 'cup',
};

/**
 * Okno szczegółów wydarzenia na telefonie (< 700 px): mało treści – arkusz z dołu (Arkusz.astro), dużo
 * treści – pełny ekran z paskiem „← Program”. Na komputerze zawsze panel z prawej. Wręczenie nagród
 * w planszy otwiera arkusz, ale panel nagród ma listę laureatów – dlatego pełny ekran.
 */
export const OKNO_TYPU: Record<TypWydarzenia, 'arkusz' | 'pelny'> = {
  plen: 'pelny',
  sesje: 'pelny',
  nagrody: 'pelny',
  edu: 'pelny',
  tow: 'arkusz',
  posilek: 'arkusz',
  przerwa: 'arkusz',
};

const TYP_REFERATU: Record<Referat['typ'], TypWystapienia> = { plenarny: 'plen', laureat: 'nagrody', sesja: 'sesje', edukacja: 'edu' };

/** „11:30” → „1130”, „9:00” → „0900” (do identyfikatorów). */
const hhmm = (g: string) => g.replace(':', '').padStart(4, '0');

/** Klucz bloku sesji w adresie strony sesji (?blok=0-1130). */
export const kluczBloku = (b: Pick<Blok, 'dzien' | 'od'>) => `${b.dzien}-${hhmm(b.od)}`;

/** „{n} równolegle” → „4 sesje równolegle”. */
export const wstaw = (wzor: string, wartosci: Record<string, string | number>) =>
  wzor.replace(/\{(\w+)\}/g, (_, k: string) => String(wartosci[k] ?? ''));

/** „Sala 1”…„Sala 4” → „Sale 1–4” (po angielsku „Rooms 1–4”); inne nazwy – po przecinku. */
function zakresSal(sale: string[], slowo: string): string {
  const rozne = [...new Set(sale)];
  const numery = rozne.map((s) => Number(/^\D+\s(\d+)$/.exec(s)?.[1] ?? NaN)).sort((a, b) => a - b);
  if (rozne.length > 1 && numery.every((n, i) => Number.isInteger(n) && (i === 0 || n === (numery[i - 1] ?? 0) + 1))) {
    return `${slowo} ${numery[0]}–${numery.at(-1)}`;
  }
  return rozne.join(', ');
}

/* ---------------------------------------------------------------- sesje */

export interface BlokSesji {
  sesja: Sesja;
  blok: Blok;
  klucz: string;
  odMin: number;
  doMin: number;
  referaty: Referat[];
}

export interface SesjaProgramu {
  sesja: Sesja;
  opis: string | null;
  bloki: BlokSesji[];
}

function referatyBloku(referaty: Referat[], sesja: Sesja, blok: Blok): Referat[] {
  const od = minutyZ(blok.od);
  const koniec = minutyZ(blok.do);
  return referaty
    .filter((r) => r.sesja_id === sesja.id && r.dzien === blok.dzien && minutyZ(r.od) >= od && minutyZ(r.od) < koniec)
    .sort((a, b) => minutyZ(a.od) - minutyZ(b.od));
}

export async function sesjeProgramu(jezyk: Jezyk): Promise<SesjaProgramu[]> {
  const [d, pliki] = await Promise.all([dane(), getCollection('opisy-sesji')]);
  const opisy = pliki.flatMap((p) => p.data.sesje);
  return d.sesje.map((sesja) => {
    const wpis = opisy.find((o) => o.id === sesja.id);
    const bloki = [...sesja.bloki]
      .sort((a, b) => a.dzien - b.dzien || minutyZ(a.od) - minutyZ(b.od))
      .map((blok) => ({ sesja, blok, klucz: kluczBloku(blok), odMin: minutyZ(blok.od), doMin: minutyZ(blok.do), referaty: referatyBloku(d.referaty, sesja, blok) }));
    return { sesja, opis: wpis ? przeklad(wpis, 'opis', jezyk) : null, bloki };
  });
}

/* ---------------------------------------------------------------- kalendarz */

export interface Wydarzenie {
  /** Identyfikator (kotwica panelu w-<id>). */
  id: string;
  dzien: Dzien;
  od: string;
  do: string;
  odMin: number;
  doMin: number;
  typ: TypWydarzenia;
  /** Tytuł; przy wykładzie plenarnym – prelegent. */
  tytul: string;
  /** Tytuł wykładu (plenarny) albo „4 sesje równolegle”. */
  podtytul: string | null;
  afiliacja: string | null;
  sala: string;
  /** Kilka miejsc naraz (przerwy kawowe, posiłki) – zamiast sali „4 miejsca”, lista w szczegółach. */
  miejsca: string[];
  opis: string;
  osoba: Osoba | null;
  referat: Referat | null;
  pdf: string | null;
  bloki: BlokSesji[];
  laureaci: 'nagrody' | 'wyklady' | null;
  /** Klucz w Moim planie; null – posiłki i przerwy (nie do planu) oraz bloki sesji (do planu idą referaty). */
  plan: string | null;
}

const pamiecWydarzen = new Map<Jezyk, Promise<Wydarzenie[]>>();

export function wydarzenia(jezyk: Jezyk): Promise<Wydarzenie[]> {
  let w = pamiecWydarzen.get(jezyk);
  if (!w) {
    w = zbierzWydarzenia(jezyk);
    pamiecWydarzen.set(jezyk, w);
  }
  return w;
}

async function zbierzWydarzenia(jezyk: Jezyk): Promise<Wydarzenie[]> {
  const napisy = t(jezyk).dzialProgram;
  const [d, ramowy, sesje, prelegenci] = await Promise.all([dane(), getCollection('program-ramowy'), sesjeProgramu(jezyk), osoby(jezyk)]);
  const lista: Wydarzenie[] = [];

  for (const r of d.referaty.filter((x) => x.typ === 'plenarny')) {
    const osoba = prelegenci.find((o) => o.prelegent_id === r.prelegent_id) ?? null;
    lista.push({
      id: `plen-${r.id}`,
      dzien: r.dzien,
      od: r.od,
      do: r.do,
      odMin: minutyZ(r.od),
      doMin: minutyZ(r.do),
      typ: 'plen',
      tytul: osoba?.nazwa ?? r.prelegent,
      podtytul: r.tytul,
      afiliacja: osoba?.afiliacja ?? r.afiliacja,
      sala: r.sala,
      miejsca: [],
      opis: '',
      osoba,
      referat: r,
      pdf: adresAbstraktu(r.pdf),
      bloki: [],
      laureaci: null,
      plan: r.id,
    });
  }

  const grupy = new Map<string, BlokSesji[]>();
  for (const s of sesje) {
    for (const b of s.bloki) {
      const k = `${b.klucz}-${hhmm(b.blok.do)}`;
      grupy.set(k, [...(grupy.get(k) ?? []), b]);
    }
  }
  for (const bloki of grupy.values()) {
    const pierwszy = bloki[0];
    if (!pierwszy) continue;
    bloki.sort((a, b) => a.sesja.sala.localeCompare(b.sesja.sala, 'pl', { numeric: true }));
    const ref = bloki.flatMap((b) => b.referaty)[0];
    const minut = ref ? minutyZ(ref.do) - minutyZ(ref.od) : 20;
    const ile = liczba(bloki.length, napisy.formySesji);
    lista.push({
      id: `sesje-${pierwszy.klucz}`,
      dzien: pierwszy.blok.dzien,
      od: pierwszy.blok.od,
      do: pierwszy.blok.do,
      odMin: pierwszy.odMin,
      doMin: pierwszy.doMin,
      typ: 'sesje',
      tytul: napisy.typy.sesje,
      podtytul: wstaw(napisy.rownolegle, { n: ile }),
      afiliacja: null,
      sala: zakresSal(
        bloki.map((b) => b.sesja.sala),
        napisy.sale,
      ),
      miejsca: [],
      opis: wstaw(napisy.opisBloku, { n: ile.charAt(0).toLocaleUpperCase(jezyk) + ile.slice(1), m: minut }),
      osoba: null,
      referat: null,
      pdf: null,
      bloki,
      laureaci: null,
      plan: null,
    });
  }

  for (const e of ramowy.flatMap((p) => p.data.wydarzenia)) {
    const id = `${e.typ}-${e.dzien}-${hhmm(e.od)}`;
    lista.push({
      id,
      dzien: e.dzien as Dzien,
      od: e.od,
      do: e.do,
      odMin: minutyZ(e.od),
      doMin: minutyZ(e.do),
      typ: e.typ,
      tytul: przeklad(e, 'tytul', jezyk),
      podtytul: null,
      afiliacja: null,
      sala: przeklad(e, 'sala', jezyk),
      miejsca: (jezyk === 'en' && e.miejsca_en?.length ? e.miejsca_en : e.miejsca) ?? [],
      opis: przeklad(e, 'opis', jezyk) ?? '',
      osoba: null,
      referat: null,
      pdf: null,
      bloki: [],
      laureaci: e.laureaci ?? null,
      plan: e.typ === 'posilek' || e.typ === 'przerwa' ? null : id,
    });
  }

  return lista.sort((a, b) => a.dzien - b.dzien || a.odMin - b.odMin || a.doMin - b.doMin);
}

/** Wydarzenie programu ramowego, w czasie którego jest referat (np. wykład laureata, warsztaty). */
function wydarzenieReferatu(lista: Wydarzenie[], r: Referat, typ: TypWydarzenia): Wydarzenie | undefined {
  const od = minutyZ(r.od);
  return lista.find((e) => e.typ === typ && e.dzien === r.dzien && od >= e.odMin && od < e.doMin);
}

/** Laureaci są ogłoszeni (Web-Tresci/nagrody) – strona pokazuje nazwiska i wykłady. */
export async function laureaciOgloszeni(): Promise<boolean> {
  const [plik] = await getCollection('nagrody');
  return plik?.data.ogloszeni ?? false;
}

/* ---------------------------------------------------------------- wystąpienia (abstrakty) */

export interface Wystapienie {
  referat: Referat;
  typ: TypWystapienia;
  /** Nazwa sesji, nagrody albo panelu/warsztatów. */
  kontekst: string | null;
  /** „Poniedziałek, data testowa, 10:00–11:00”. */
  kiedy: string;
  pdf: string | null;
  /** Adres w programie: kalendarz z otwartym wydarzeniem albo strona sesji z referatem. */
  wProgramie: string;
}

export interface Prelegent {
  id: string;
  nazwa: string;
  afiliacja: string;
  /** Sylwetka (prelegent plenarny, laureat) albo null. */
  sylwetka: string | null;
  wystapienia: Wystapienie[];
  /** Tekst do wyszukiwania (normalizuj()). */
  szukaj: string;
}

export interface Abstrakty {
  prelegenci: Prelegent[];
  /** Domyślnie wybrany: pierwszy z kilkoma wystąpieniami. */
  domyslny: string | null;
}

/** Adres w programie dla referatu z danych. */
export function adresWProgramie(r: Referat, lista: Wydarzenie[], jezyk: Jezyk): string {
  const program = sciezka('program', jezyk);
  if (r.typ === 'sesja' && r.sesja_id) {
    const sesja = `${sciezka(`program/sesje/${r.sesja_id}`, jezyk)}`;
    return `${sesja}?blok=${kluczBloku(blokReferatu(r, lista) ?? r)}#r-${r.id}`;
  }
  if (r.typ === 'plenarny') return `${program}#w-plen-${r.id}`;
  const e = wydarzenieReferatu(lista, r, r.typ === 'laureat' ? 'nagrody' : 'edu');
  return e ? `${program}#w-${e.id}` : program;
}

function blokReferatu(r: Referat, lista: Wydarzenie[]): Blok | undefined {
  const od = minutyZ(r.od);
  for (const e of lista) {
    if (e.typ !== 'sesje' || e.dzien !== r.dzien || od < e.odMin || od >= e.doMin) continue;
    const b = e.bloki.find((x) => x.sesja.id === r.sesja_id);
    if (b) return b.blok;
  }
  return undefined;
}

export async function abstrakty(jezyk: Jezyk): Promise<Abstrakty> {
  const napisy = t(jezyk);
  const [d, lista, kal, prelegenci, sesje] = await Promise.all([dane(), wydarzenia(jezyk), wazneDaty(jezyk), osoby(jezyk), sesjeProgramu(jezyk)]);
  const nazwaSesji = new Map(sesje.map((s) => [s.sesja.id, s.sesja.nazwa]));
  const mapa = new Map<string, Prelegent>();
  const uzyte = new Set<string>();

  const sorted = [...d.referaty].sort((a, b) => a.dzien - b.dzien || minutyZ(a.od) - minutyZ(b.od));
  for (const r of sorted) {
    const klucz = r.prelegent_id ?? `${r.prelegent}|${r.afiliacja}`;
    let p = mapa.get(klucz);
    if (!p) {
      const cms = r.prelegent_id ? prelegenci.find((o) => o.prelegent_id === r.prelegent_id) : undefined;
      let id = (r.prelegent_id ?? normalizuj(r.prelegent).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'osoba';
      while (uzyte.has(id)) id += '-2';
      uzyte.add(id);
      p = { id, nazwa: cms?.nazwa ?? r.prelegent, afiliacja: cms?.afiliacja ?? r.afiliacja, sylwetka: cms?.href ?? null, wystapienia: [], szukaj: '' };
      mapa.set(klucz, p);
    }
    const typ = TYP_REFERATU[r.typ];
    const kontekst =
      r.typ === 'sesja'
        ? (nazwaSesji.get(r.sesja_id ?? '') ?? null)
        : r.typ === 'laureat'
          ? (prelegenci.find((o) => o.prelegent_id === r.prelegent_id)?.nagroda ?? null)
          : r.typ === 'edukacja'
            ? (wydarzenieReferatu(lista, r, 'edu')?.tytul ?? null)
            : null;
    p.wystapienia.push({
      referat: r,
      typ,
      kontekst,
      kiedy: `${etykietaDnia(kal, r.dzien, jezyk, napisy.dni.nazwy)}, ${godziny(r.od, r.do)}`,
      pdf: adresAbstraktu(r.pdf),
      wProgramie: adresWProgramie(r, lista, jezyk),
    });
  }

  const wszyscy = [...mapa.values()];
  for (const p of wszyscy) {
    p.szukaj = normalizuj([p.nazwa, p.afiliacja, ...p.wystapienia.flatMap((w) => [w.referat.tytul, w.referat.msc, w.kontekst ?? ''])].join(' '));
  }
  const grupa = (p: Prelegent) => (p.wystapienia.some((w) => w.typ === 'plen') ? 0 : p.wystapienia.some((w) => w.typ === 'nagrody') ? 1 : 2);
  const nazwisko = (n: string) => {
    const czesci = n.trim().split(/\s+/);
    return `${czesci.at(-1)} ${czesci.slice(0, -1).join(' ')}`;
  };
  const pierwsze = (p: Prelegent) => {
    const r = p.wystapienia[0]?.referat;
    return r ? r.dzien * 1440 + minutyZ(r.od) : 0;
  };
  wszyscy.sort((a, b) => {
    const g = grupa(a) - grupa(b);
    if (g !== 0) return g;
    if (grupa(a) < 2) return pierwsze(a) - pierwsze(b);
    return nazwisko(a.nazwa).localeCompare(nazwisko(b.nazwa), 'pl', { numeric: true });
  });
  const domyslny = (wszyscy.find((p) => p.wystapienia.length > 1) ?? wszyscy[0])?.id ?? null;
  return { prelegenci: wszyscy, domyslny };
}

/* ---------------------------------------------------------------- pomocnicze dla widoków */

/** „pon. 11:30” */
export function krotko(dzien: number, od: string, jezyk: Jezyk): string {
  return `${t(jezyk).dni.krotkie[dzien] ?? ''} ${od}`;
}

export type { Kalendarz };
