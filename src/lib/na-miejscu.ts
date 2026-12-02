/**
 * Karta „Teraz” (Pobyt › Na miejscu): co trwa w danej minucie dnia Forum, ile minęło, co za chwilę
 * i co teraz w salach. Wspólne dla buildu (podgląd na przykładowym czasie, widoczny także bez
 * JavaScriptu) i skryptu (src/scripts/na-miejscu.ts – prawdziwy czas w czasie Forum).
 * Bez importów z Astro: moduł trafia do przeglądarki.
 */

export interface ReferatSali {
  od: number;
  do: number;
  t: string;
  os: string;
}

export interface SalaBloku {
  sala: string;
  sesja: string;
  href: string;
  referaty: ReferatSali[];
}

/** Wydarzenie dnia (minuty od północy). */
export interface WpisDnia {
  od: number;
  do: number;
  /** Tytuł na karcie. */
  t: string;
  /** Wiersz pod tytułem: „Sale 1–4 · 10:30–12:30”. */
  gdzie: string;
  /** Sala w „Za chwilę”. */
  sala: string;
  /** Sesje równoległe (wiersze „Co teraz w salach”). */
  sale: SalaBloku[];
}

export interface NapisyKarty {
  przerwa: string;
  poProgramie: string;
  przedProgramem: string;
  minelo: string;
  doKonca: string;
  godzMin: string;
  godz: string;
  min: string;
}

export interface WierszSali {
  sala: string;
  t: string;
  d: string;
  href: string;
  sesja: string;
}

export interface Karta {
  tytul: string;
  gdzie: string;
  /** Procent minionego czasu; null – nic nie trwa (bez paska). */
  proc: number | null;
  /** „Minęło 33% czasu”. */
  procOpis: string;
  zostalo: string;
  /** „Tytuł · 11:30 · sala” albo null. */
  nastepne: string | null;
  sale: WierszSali[];
}

const wstaw = (wzor: string, w: Record<string, string | number>) => wzor.replace(/\{(\w+)\}/g, (_, k: string) => String(w[k] ?? ''));

/** 650 → „10:50”. */
export function godzina(min: number): string {
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

export function karta(wpisy: WpisDnia[], min: number, n: NapisyKarty): Karta {
  const biezace = wpisy.find((e) => e.od <= min && min < e.do);
  const nast = wpisy.find((e) => e.od > min);
  const nastepne = nast ? `${nast.t} · ${godzina(nast.od)} · ${nast.sala}` : null;
  if (!biezace) {
    const pierwszy = wpisy[0];
    const tytul = pierwszy && min < pierwszy.od ? n.przedProgramem : nast ? n.przerwa : n.poProgramie;
    return { tytul, gdzie: '', proc: null, procOpis: '', zostalo: '', nastepne, sale: [] };
  }
  const proc = Math.round(((min - biezace.od) / (biezace.do - biezace.od)) * 100);
  const zost = biezace.do - min;
  const h = Math.floor(zost / 60);
  const m = zost % 60;
  const czas = h > 0 ? (m > 0 ? wstaw(n.godzMin, { h, m }) : wstaw(n.godz, { h })) : wstaw(n.min, { m });
  return {
    tytul: biezace.t,
    gdzie: biezace.gdzie,
    proc,
    procOpis: wstaw(n.minelo, { n: proc }),
    zostalo: wstaw(n.doKonca, { t: czas }),
    nastepne,
    sale: biezace.sale.map((s) => {
      const r = s.referaty.find((q) => q.od <= min && min < q.do);
      return { sala: s.sala, t: r ? r.t : s.sesja, d: r ? `${r.os} · ${s.sesja}` : '', href: s.href, sesja: s.sesja };
    }),
  };
}
