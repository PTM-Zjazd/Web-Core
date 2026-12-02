/**
 * Oś czasu „Fora i zjazdy od 2006 roku” (O Forum): położenie kulek w skali dat, obszary kliknięcia
 * i szare podpisy, które mieszczą się bez nachodzenia. Wspólne dla buildu (src/widoki/OForum.astro)
 * i skryptu (src/scripts/o-forum.ts). Bez importów z Astro: moduł trafia do przeglądarki.
 */

/** Zakres osi: od połowy 2005 do wiosny 2028. */
const T0 = Date.UTC(2005, 6, 1);
const T1 = Date.UTC(2028, 2, 1);
/** Obszar kulki sięga najwyżej tyle % szerokości osi w każdą stronę. */
const CAP = 2.6;
/** Szerokość osi do liczenia kolizji podpisów (pełna szerokość treści, ok. 1184 px). */
const SZEROKOSC = 1184;
const ODSTEP = 14;

export const czasDaty = (data: string) => Date.parse(`${data}T12:00:00Z`);

/** Położenie na osi w % szerokości. */
export function x(t: number): number {
  return ((t - T0) / (T1 - T0)) * 100;
}

export const procent = (v: number) => `${v.toFixed(2)}%`;

/** Lata pod osią. */
export const LATA = [2006, 2010, 2015, 2020, 2025].map((r) => ({ rok: String(r), x: procent(x(Date.UTC(r, 0, 1))) }));

/** Obszar przycisku kulki: lewa krawędź, szerokość i położenie kulki w przycisku. */
export function obszary(xs: number[]): { lewa: string; szer: string; dx: string }[] {
  const ost = xs.length - 1;
  return xs.map((xi, i) => {
    const dl = Math.min(i > 0 ? (xi - (xs[i - 1] ?? xi)) / 2 : CAP, CAP);
    const dr = Math.min(i < ost ? ((xs[i + 1] ?? xi) - xi) / 2 : CAP, CAP);
    return { lewa: procent(xi - dl), szer: procent(dl + dr), dx: `${((dl / (dl + dr)) * 100).toFixed(1)}%` };
  });
}

/** Przesunięcie podpisu: przy lewym i prawym brzegu podpis nie wychodzi poza oś. */
export function przesuniecie(xi: number): string {
  if (xi > 88) return 'translateX(calc(-100% + 12px))';
  if (xi < 8) return 'translateX(-12px)';
  return 'translateX(-50%)';
}

type Przedzial = [number, number];

function przedzial(xi: number, tekst: string, pogrubiony: boolean): Przedzial {
  const w = tekst.length * (pogrubiony ? 7.4 : 7.0);
  const c = (xi / 100) * SZEROKOSC;
  if (xi > 88) return [c + 12 - w, c + 12];
  if (xi < 8) return [c - 12, c - 12 + w];
  return [c - w / 2, c + w / 2];
}

const koliduje = (a: Przedzial, b: Przedzial) => a[0] < b[1] + ODSTEP && b[0] < a[1] + ODSTEP;

/**
 * Szare podpisy, które mieszczą się bez nachodzenia: najpierw Fora (od najnowszego), potem zjazdy.
 * Zwraca indeksy rosnąco.
 */
export function szarePodpisy(xs: number[], krotkie: string[], fora: boolean[]): number[] {
  const kolejka: number[] = [];
  for (let i = xs.length - 1; i >= 0; i--) if (fora[i]) kolejka.push(i);
  for (let i = xs.length - 1; i >= 0; i--) if (!fora[i]) kolejka.push(i);
  const wybrane: number[] = [];
  for (const k of kolejka) {
    const p = przedzial(xs[k] ?? 0, krotkie[k] ?? '', false);
    if (!wybrane.some((q) => koliduje(p, przedzial(xs[q] ?? 0, krotkie[q] ?? '', false)))) wybrane.push(k);
  }
  return wybrane.sort((a, b) => a - b);
}

/** Czy szary podpis k zachodzi na pogrubiony podpis wybranego wydarzenia. */
export function zakryty(xs: number[], krotkie: string[], k: number, wybrany: number): boolean {
  if (k === wybrany) return true;
  return koliduje(przedzial(xs[k] ?? 0, krotkie[k] ?? '', false), przedzial(xs[wybrany] ?? 0, krotkie[wybrany] ?? '', true));
}
