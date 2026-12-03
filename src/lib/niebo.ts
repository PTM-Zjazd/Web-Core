/**
 * Niebo Heweliusza (frontend v5, motyw „Gwiazdy jako obiekty”; źródło prawdy:
 * Budowa/v5/prototyp-motyw.html): obracająca się mapa nieba na stronie głównej i gwiazdozbiory
 * w banerach działów. Liczone przy buildzie (deterministycznie) – w przeglądarce jest gotowy SVG,
 * a JS (src/scripts/niebo.ts) służy tylko do najechania.
 *
 * Mapa: wszystkie 10 gwiazdozbiorów Heweliusza na tle 20 klasycznych (szarych). Sześć z nich to
 * działy strony (klikalne, białe, w miejscu gwiazd obiekty matematyczne z src/lib/glify.ts),
 * cztery pozostałe są błękitne, bez obiektów. Każdy ma podpis dziedziny matematyki; osiem
 * klasycznych też (niebieski podpis, linie zostają szare) – razem 18 dziedzin: 6 białych, 12 niebieskich.
 *
 * Współrzędne gwiazd: [rektascensja h, deklinacja °, jasność mag] – przybliżone, z katalogu.
 */
import { BLASK, f, gwiazdaSVG, losowe, TAU, type NazwaGlifu } from './glify';

export { losowe };

/* ---------------------------------------------------------------- dane */

/** Dział, do którego prowadzi gwiazdozbiór na mapie (panel – „Panel uczestnika”). */
export type DzialNieba = 'program' | 'rejestracja' | 'uczestnicy' | 'pobyt' | 'o-forum' | 'panel';

/** Dziedzina matematyki w podpisie gwiazdozbioru (napisy: glowna.dziedziny w src/i18n). */
export type Dziedzina =
  | 'analiza'
  | 'kombinatoryka'
  | 'teoria-liczb'
  | 'geometria'
  | 'topologia'
  | 'probabilistyka'
  | 'logika'
  | 'statystyka'
  | 'algebra'
  | 'rownania'
  | 'analiza-numeryczna'
  | 'optymalizacja'
  | 'uklady-dynamiczne'
  | 'analiza-harmoniczna'
  | 'dydaktyka'
  | 'analiza-funkcjonalna'
  | 'geometria-rozniczkowa'
  | 'teoria-mnogosci';

type GwiazdaKatalogu = [ra: number, dec: number, mag: number];
type Obiekt = [NazwaGlifu, string];

export interface GwiazdozbiorNieba {
  /** Nazwa gwiazdozbioru (po polsku także w wersji angielskiej). */
  gw: string;
  dziedzina: Dziedzina;
  dzial?: DzialNieba;
  s: GwiazdaKatalogu[];
  /** Linie: pary numerów gwiazd. */
  l: [number, number][];
  /** Obiekty dziedziny (glif, nazwa) – w kolejności od najjaśniejszej gwiazdy. */
  ob: Obiekt[];
}

/** Wszystkie 10 gwiazdozbiorów Heweliusza (7 uznawanych dziś i 3 dawne: Cerber, Góra Menalus, Trójkąt Mniejszy). */
export const NIEBO: GwiazdozbiorNieba[] = [
  {
    gw: 'Jaszczurka',
    dziedzina: 'analiza',
    dzial: 'program',
    s: [[22.393, 52.23, 4.43], [22.521, 50.28, 3.77], [22.408, 49.48, 4.57], [22.492, 47.71, 4.36], [22.35, 46.54, 4.57], [22.508, 43.12, 4.51], [22.266, 37.75, 4.13]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
    ob: [['punktStaly', 'Punkt stały cos x = x'], ['lorenz', 'Atraktor Lorenza'], ['lissajous', 'Krzywa Lissajous']],
  },
  {
    // Jak w atlasach (IAU): dwie gwiazdy, Cor Caroli i Chara, połączone jedną linią.
    gw: 'Psy Gończe',
    dziedzina: 'kombinatoryka',
    dzial: 'rejestracja',
    s: [[12.934, 38.32, 2.89], [12.563, 41.36, 4.24]],
    l: [[0, 1]],
    ob: [['petersen', 'Graf Petersena'], ['mosty', 'Mosty Królewca'], ['k5', 'Graf pełny K₅']],
  },
  {
    gw: 'Ryś',
    dziedzina: 'teoria-liczb',
    dzial: 'uczestnicy',
    s: [[9.351, 34.39, 3.13], [9.314, 36.8, 3.82], [8.381, 43.19, 4.25], [7.445, 49.21, 4.64], [6.954, 58.42, 4.35], [6.327, 59.01, 4.45]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
    ob: [['sito', 'Sito Eratostenesa'], ['fibonacci', 'Spirala Fibonacciego'], ['kardioida', 'Mnożenie przez 2 mod 36']],
  },
  {
    gw: 'Tarcza',
    dziedzina: 'geometria',
    dzial: 'pobyt',
    s: [[18.587, -8.24, 3.85], [18.786, -4.75, 4.22], [18.487, -14.57, 4.67], [18.705, -9.05, 4.72], [18.725, -8.28, 4.88]],
    l: [[1, 0], [0, 2], [2, 3], [3, 1], [3, 4]],
    ob: [['dwudziestoscian', 'Dwudziestościan foremny'], ['epicykloida', 'Epicykloida'], ['reuleaux', 'Trójkąt Reuleaux']],
  },
  {
    gw: 'Sekstant',
    dziedzina: 'topologia',
    dzial: 'o-forum',
    s: [[10.132, -0.37, 4.49], [9.875, -8.11, 5.05], [10.505, -0.64, 5.07], [10.491, -2.74, 5.21], [10.294, -8.07, 5.24]],
    l: [[1, 0], [0, 2], [2, 3], [3, 4], [4, 1]],
    ob: [['mobius', 'Wstęga Möbiusa'], ['koniczyna', 'Węzeł koniczyny'], ['torus', 'Torus']],
  },
  {
    // Dawny gwiazdozbiór: ι (6), 10 i 12 Trójkąta.
    gw: 'Trójkąt Mniejszy',
    dziedzina: 'probabilistyka',
    dzial: 'panel',
    s: [[2.206, 30.3, 4.7], [2.316, 28.64, 5.03], [2.469, 29.67, 5.3]],
    l: [[0, 1], [1, 2], [2, 0]],
    ob: [['gauss', 'Rozkład normalny'], ['galton', 'Deska Galtona'], ['bladzenie', 'Błądzenie losowe']],
  },
  {
    gw: 'Mały Lew',
    dziedzina: 'logika',
    s: [[9.57, 36.4, 4.55], [10.124, 35.24, 4.48], [10.465, 36.71, 4.21], [10.889, 34.21, 3.83], [10.432, 33.8, 4.74]],
    l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]],
    ob: [['koch', 'Płatek Kocha'], ['sierpinski', 'Trójkąt Sierpińskiego']],
  },
  {
    gw: 'Lisek',
    dziedzina: 'statystyka',
    s: [[19.478, 24.67, 4.44], [19.891, 24.08, 4.57], [20.018, 27.75, 4.64], [20.264, 27.81, 4.52]],
    l: [[0, 1], [1, 2], [2, 3]],
    ob: [['gauss', 'Rozkład normalny'], ['galton', 'Deska Galtona'], ['bladzenie', 'Błądzenie losowe']],
  },
  {
    gw: 'Cerber',
    dziedzina: 'algebra',
    s: [[18.001, 16.75, 4.67], [18.025, 21.6, 4.26], [18.146, 20.81, 4.37], [18.395, 21.77, 3.84]],
    l: [[0, 1], [1, 2], [2, 3]],
    ob: [['pierwiastki', 'Pierwiastki z jedności'], ['eliptyczna', 'Krzywa eliptyczna'], ['krata', 'Krata w ℤ²']],
  },
  {
    gw: 'Góra Menalus',
    dziedzina: 'rownania',
    s: [[13.335, 10.82, 5.65], [14.172, 12.96, 5.54], [14.204, 10.1, 5.29], [14.322, 13.0, 5.41], [14.686, 8.16, 4.86]],
    l: [[0, 1], [1, 3], [3, 4], [1, 2]],
    ob: [['hiperkostka', 'Hiperkostka Q₄']],
  },
];

/**
 * Klasyczne gwiazdozbiory tła (szare: linie i gwiazdy, bez obiektów i bez nazw). Osiem z nich ma
 * niebieski podpis dziedziny (pole dziedzina), żeby koło było pełne.
 */
export const KLASYCZNE: { gw: string; dziedzina?: Dziedzina; s: GwiazdaKatalogu[]; l: [number, number][] }[] = [
  { gw: 'Mała Niedźwiedzica', s: [[2.53, 89.26, 2.0], [17.537, 86.59, 4.36], [16.766, 82.04, 4.21], [15.734, 77.79, 4.32], [14.845, 74.16, 2.08], [15.345, 71.83, 3.05], [16.292, 75.76, 4.95]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { gw: 'Wielka Niedźwiedzica', s: [[11.062, 61.75, 1.79], [11.031, 56.38, 2.37], [11.897, 53.69, 2.44], [12.257, 57.03, 3.31], [12.9, 55.96, 1.77], [13.399, 54.93, 2.27], [13.792, 49.31, 1.86]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]] },
  { gw: 'Smok', dziedzina: 'uklady-dynamiczne', s: [[11.523, 69.33, 3.84], [12.558, 69.79, 3.87], [14.073, 64.38, 3.65], [15.415, 58.97, 3.29], [16.031, 58.57, 4.01], [16.4, 61.51, 2.73], [17.146, 65.71, 3.17], [18.351, 72.73, 3.57], [19.803, 70.27, 3.83], [19.209, 67.66, 3.07], [17.892, 56.87, 3.75], [17.943, 51.49, 2.23], [17.507, 52.3, 2.79], [17.536, 55.18, 4.88]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 13], [13, 12], [12, 11], [11, 10]] },
  { gw: 'Kasjopeja', s: [[0.153, 59.15, 2.27], [0.675, 56.54, 2.24], [0.945, 60.72, 2.47], [1.43, 60.24, 2.68], [1.907, 63.67, 3.38]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { gw: 'Cefeusz', s: [[21.31, 62.59, 2.45], [21.478, 70.56, 3.23], [23.656, 77.63, 3.21], [22.828, 66.2, 3.52], [22.181, 58.2, 3.35]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  { gw: 'Łabędź', s: [[20.69, 45.28, 1.25], [20.37, 40.26, 2.23], [19.938, 35.08, 3.89], [19.512, 27.96, 3.05], [19.75, 45.13, 2.87], [20.77, 33.97, 2.48], [21.216, 30.23, 3.21]], l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5], [5, 6]] },
  { gw: 'Perseusz', s: [[2.845, 55.9, 3.76], [3.08, 53.51, 2.91], [3.405, 49.86, 1.79], [3.715, 47.79, 3.01], [3.964, 40.01, 2.89], [3.902, 31.88, 2.84], [3.136, 40.96, 2.12], [3.738, 32.29, 3.83]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 7], [2, 6]] },
  { gw: 'Woźnica', dziedzina: 'optymalizacja', s: [[5.278, 46.0, 0.08], [5.992, 44.95, 1.9], [5.995, 37.21, 2.65], [5.438, 28.61, 1.65], [4.95, 33.17, 2.69]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  { gw: 'Lutnia', dziedzina: 'analiza-harmoniczna', s: [[18.616, 38.78, 0.03], [18.746, 37.61, 4.36], [18.908, 36.9, 4.3], [18.982, 32.69, 3.24], [18.835, 33.36, 3.52]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { gw: 'Herkules', s: [[17.251, 36.81, 3.16], [16.715, 38.92, 3.48], [16.688, 31.6, 2.81], [17.005, 30.93, 3.92], [16.504, 21.49, 2.77], [17.25, 24.84, 3.14], [17.244, 14.39, 3.1]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [3, 5], [5, 6]] },
  { gw: 'Korona Północna', s: [[15.549, 31.36, 4.13], [15.464, 29.11, 3.66], [15.578, 26.71, 2.23], [15.713, 26.3, 3.81], [15.826, 26.07, 4.59], [15.96, 26.88, 4.14], [16.024, 29.85, 4.98]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  { gw: 'Wolarz', dziedzina: 'dydaktyka', s: [[14.261, 19.18, -0.05], [14.75, 27.07, 2.35], [15.258, 33.31, 3.47], [15.032, 40.39, 3.5], [14.535, 38.31, 3.03], [14.531, 30.37, 3.57], [13.911, 18.4, 2.68]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6]] },
  { gw: 'Andromeda', s: [[0.14, 29.09, 2.06], [0.656, 30.86, 3.27], [1.162, 35.62, 2.05], [2.065, 42.33, 2.1]], l: [[0, 1], [1, 2], [2, 3]] },
  { gw: 'Trójkąt', dziedzina: 'teoria-mnogosci', s: [[1.885, 29.58, 3.41], [2.159, 34.99, 3.0], [2.289, 33.85, 4.01]], l: [[0, 1], [1, 2], [2, 0]] },
  { gw: 'Pegaz', dziedzina: 'geometria-rozniczkowa', s: [[23.079, 15.21, 2.49], [23.063, 28.08, 2.42], [0.14, 29.09, 2.06], [0.221, 15.18, 2.83], [22.691, 10.83, 3.4], [22.17, 6.2, 3.53], [21.736, 9.88, 2.39]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 6]] },
  { gw: 'Bliźnięta', s: [[7.577, 31.89, 1.58], [7.755, 28.03, 1.14], [6.732, 25.13, 2.98], [6.383, 22.51, 2.87], [6.248, 22.51, 3.28], [7.335, 21.98, 3.53], [6.629, 16.4, 1.92]], l: [[0, 1], [0, 2], [2, 3], [3, 4], [1, 5], [5, 6]] },
  { gw: 'Byk', s: [[4.599, 16.51, 0.85], [4.33, 15.63, 3.65], [4.011, 12.49, 3.47], [4.477, 19.18, 3.53], [5.438, 28.61, 1.65], [5.627, 21.14, 3.0], [3.791, 24.11, 2.87]], l: [[5, 0], [0, 1], [1, 2], [1, 3], [3, 4]] },
  { gw: 'Lew', dziedzina: 'analiza-funkcjonalna', s: [[10.14, 11.97, 1.4], [10.122, 16.76, 3.48], [10.333, 19.84, 2.01], [10.278, 23.42, 3.43], [9.879, 26.01, 3.88], [9.764, 23.77, 2.98], [11.235, 20.52, 2.56], [11.237, 15.43, 3.33], [11.818, 14.57, 2.13]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 0]] },
  { gw: 'Orion', dziedzina: 'analiza-numeryczna', s: [[5.919, 7.41, 0.5], [5.419, 6.35, 1.64], [5.533, -0.3, 2.23], [5.604, -1.2, 1.69], [5.679, -1.94, 1.77], [5.796, -9.67, 2.06], [5.242, -8.2, 0.13], [5.585, 9.93, 3.39]], l: [[7, 0], [7, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6]] },
  { gw: 'Orzeł', s: [[19.846, 8.87, 0.76], [19.771, 10.61, 2.72], [19.922, 6.41, 3.71], [19.425, 3.11, 3.36], [19.09, 13.86, 2.99], [20.188, -0.82, 3.23], [19.104, -4.88, 3.43]], l: [[1, 0], [0, 2], [0, 3], [3, 6], [3, 4], [2, 5]] },
];

/* ---------------------------------------------------------------- mapa nieba (strona główna) */

/**
 * Rzut stereograficzny wokół bieguna, brzeg tarczy na deklinacji −18° (jak obrotowa mapa nieba dla
 * Gdańska: mieszczą się wszystkie gwiazdozbiory Heweliusza). SVG 640 × 640, środek (320, 320).
 */
const KMAP = 300 / Math.tan((54 * Math.PI) / 180);
export const naMape = (ra: number, dec: number): [number, number] => {
  const r = KMAP * Math.tan((((90 - dec) / 2) * Math.PI) / 180);
  const a = (ra * 15 * Math.PI) / 180;
  return [320 - r * Math.sin(a), 320 + r * Math.cos(a)];
};

/** Promień kropki gwiazdy z jasności. */
const promienMag = (m: number) => Math.max(0.8, Math.min(2.7, 2.6 - 0.38 * m));

/** Skala obiektów w gwiazdozbiorach działów. */
const SK_DZ = 1.05;
const R_DZ = 9 * SK_DZ;

interface GwiazdaMapy {
  x: number;
  y: number;
  m: number;
  g?: NazwaGlifu;
  /** Promień obiektu (gdy jest glif). */
  R?: number;
  /** Gwiazda schowana pod obiektem sąsiada (bez kropki i bez linii). */
  ukryta?: boolean;
}

interface Uklad {
  heweliusz: { d: GwiazdozbiorNieba; pkt: GwiazdaMapy[] }[];
  klasyczne: { dziedzina?: Dziedzina; l: [number, number][]; pkt: GwiazdaMapy[] }[];
  wszystkie: GwiazdaMapy[];
}

let uklad: Uklad | null = null;

/**
 * Położenia gwiazd i obiekty (raz na build). Reguła obiektów: w każdym gwiazdozbiorze działu od
 * najjaśniejszej gwiazdy; obiekt stoi tylko tam, gdzie jest ≥ R + R′ + 4 od innych obiektów
 * i ≥ R + 4 od każdej innej gwiazdy na mapie – reszta zostaje kropkami. Gdy w gwiazdozbiorze działu
 * nie zmieści się żaden obiekt (Trójkąt Mniejszy, Psy Gończe), obiekt dostaje najjaśniejsza
 * gwiazda, a sąsiednie gwiazdy bliżej niż R + 3 się chowają.
 */
function ukladMapy(): Uklad {
  if (uklad) return uklad;
  const wszystkie: GwiazdaMapy[] = [];
  const naPunkty = (s: GwiazdaKatalogu[]) =>
    s.map(([ra, dec, m]) => {
      const [x, y] = naMape(ra, dec);
      const p: GwiazdaMapy = { x: Number(f(x)), y: Number(f(y)), m };
      wszystkie.push(p);
      return p;
    });
  const heweliusz = NIEBO.map((d) => ({ d, pkt: naPunkty(d.s) }));
  const klasyczne = KLASYCZNE.map((d) => ({ dziedzina: d.dziedzina, l: d.l, pkt: naPunkty(d.s) }));

  const wybrane: GwiazdaMapy[] = [];
  const odstep = 4;
  const daleko = (p: GwiazdaMapy) => wybrane.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= R_DZ + (q.R ?? 0) + odstep);
  for (const { d, pkt } of heweliusz) {
    if (!d.dzial) continue;
    const kolejnosc = pkt.map((_, i) => i).sort((a, b) => d.s[a]![2] - d.s[b]![2]);
    let k = 0;
    for (const i of kolejnosc) {
      if (k >= d.ob.length) break;
      const p = pkt[i]!;
      const wolne = wszystkie.every((q) => q === p || Math.hypot(p.x - q.x, p.y - q.y) >= R_DZ + odstep);
      if (daleko(p) && wolne) {
        p.g = d.ob[k]![0];
        p.R = R_DZ;
        wybrane.push(p);
        k++;
      }
    }
    if (k === 0) {
      const p = pkt[kolejnosc[0]!]!;
      if (daleko(p)) {
        p.g = d.ob[0]![0];
        p.R = R_DZ;
        wybrane.push(p);
        for (const q of pkt) if (q !== p && Math.hypot(p.x - q.x, p.y - q.y) < R_DZ + 3) q.ukryta = true;
      }
    }
  }
  uklad = { heweliusz, klasyczne, wszystkie };
  return uklad;
}

/** Odcinek skrócony na obu końcach (o promień obiektu albo kropki). */
function odcinek(a: GwiazdaMapy, b: GwiazdaMapy, pa: number, pb: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy);
  if (L <= pa + pb + 1) return '';
  const ux = dx / L;
  const uy = dy / L;
  return `M${f(a.x + ux * pa)} ${f(a.y + uy * pa)}L${f(b.x - ux * pb)} ${f(b.y - uy * pb)}`;
}

function linie(l: [number, number][], pkt: GwiazdaMapy[]): string {
  return l
    .map(([i, j]) => {
      const a = pkt[i]!;
      const b = pkt[j]!;
      if (a.ukryta || b.ukryta) return '';
      return odcinek(a, b, a.g ? (a.R ?? 0) + 2 : 3, b.g ? (b.R ?? 0) + 2 : 3);
    })
    .join('');
}

interface Podpis {
  x: number;
  y: number;
  pol: number;
}

/** Miejsce podpisu: blisko gwiazdozbioru, z dala od gwiazd i od innych podpisów (podpis obraca się w miejscu). */
function miejscePodpisu(pkt: GwiazdaMapy[], pol: number, zajete: Podpis[], wszystkie: GwiazdaMapy[], dMax = 95): Podpis {
  const cx = pkt.reduce((a, o) => a + o.x, 0) / pkt.length;
  const cy = pkt.reduce((a, o) => a + o.y, 0) / pkt.length;
  let naj: (Podpis & { s: number }) | null = null;
  for (let x = Math.max(20, cx - dMax); x <= Math.min(620, cx + dMax); x += 5) {
    for (let y = Math.max(20, cy - dMax); y <= Math.min(620, cy + dMax); y += 5) {
      if (Math.hypot(x - 320, y - 320) + pol > 298) continue;
      const dc = Math.hypot(x - cx, y - cy);
      if (dc > dMax) continue;
      let dObj = 1e9;
      for (const o of wszystkie) dObj = Math.min(dObj, Math.hypot(x - o.x, y - o.y) - (o.g ? (o.R ?? 0) + 3 : 3));
      let dEt = 200;
      for (const w of zajete) dEt = Math.min(dEt, Math.hypot(x - w.x, y - w.y) - w.pol - pol);
      const s = Math.min(dObj - pol * 0.55, 26) + Math.min(dEt, 22) - dc * 0.18;
      if (!naj || s > naj.s) naj = { x, y, s, pol };
    }
  }
  const wynik = naj ?? { x: cx, y: cy, pol };
  zajete.push(wynik);
  return wynik;
}

/** Tekst do SVG (atrybuty i treść). */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface OpcjeMapy {
  /** Podpisy dziedzin w języku strony. */
  dziedziny: Record<Dziedzina, string>;
  /** Nazwa strony działu („Program”) i jej adres. */
  dzialy: Record<DzialNieba, { nazwa: string; href: string }>;
  /** Słowo „gwiazdozbiór” w etykiecie odnośnika. */
  gwiazdozbior: string;
  /** Opis mapy dla czytników ({lista} – nazwy gwiazdozbiorów). */
  opis: string;
}

/** Rysunek wspólny dla mapy na stronie i obrazu na telefon: tło, siatka, obwód, gwiazdozbiory. */
function rysunekMapy() {
  const { heweliusz, klasyczne, wszystkie } = ukladMapy();

  const rnd = losowe(11);
  let tlo = '';
  for (let i = 0; i < 200; i++) {
    const rr = Math.sqrt(rnd()) * 296;
    const a = rnd() * TAU;
    tlo += `<circle cx="${f(320 + rr * Math.cos(a))}" cy="${f(320 + rr * Math.sin(a))}" r="${f(0.4 + rnd() * 0.6)}" opacity="${f(0.12 + rnd() * 0.3)}"/>`;
  }
  let szprychy = '';
  for (let h = 0; h < 12; h++) {
    const a = (h * 30 * Math.PI) / 180;
    szprychy += `M320 320L${f(320 + 300 * Math.sin(a))} ${f(320 + 300 * Math.cos(a))}`;
  }
  let kreski = '';
  for (let h = 0; h < 96; h++) {
    const a = (h * TAU) / 96;
    const d = h % 4 === 0 ? 9 : 4;
    kreski += `M${f(320 + 304 * Math.cos(a))} ${f(320 + 304 * Math.sin(a))}L${f(320 + (304 - d) * Math.cos(a))} ${f(320 + (304 - d) * Math.sin(a))}`;
  }
  const okregi =
    [60, 30].map((dd) => `<circle cx="320" cy="320" r="${f(KMAP * Math.tan((((90 - dd) / 2) * Math.PI) / 180))}"/>`).join('') +
    `<circle class="rownik" cx="320" cy="320" r="${f(KMAP)}"/>`;

  const kropka = (p: GwiazdaMapy, klasa: string) => `<circle class="${klasa}" cx="${f(p.x)}" cy="${f(p.y)}" r="${f(promienMag(p.m))}"/>`;
  const tloKlasyczne =
    `<g class="kl"><path class="linie-kl" d="${klasyczne.map((d) => linie(d.l, d.pkt)).join('')}"/>` +
    klasyczne.flatMap((d) => d.pkt.map((p) => kropka(p, 'kropka-kl'))).join('') +
    '</g>';
  /** Gwiazdozbiór Heweliusza spoza działów (bez odnośnika). */
  const gwiazdozbiorTla = (d: GwiazdozbiorNieba, pkt: GwiazdaMapy[]) =>
    `<g class="gwz"><path class="linie" d="${linie(d.l, pkt)}"/>${pkt
      .filter((p) => !p.ukryta)
      .map((p) => kropka(p, 'kropka kropka--hew'))
      .join('')}</g>`;
  /** Gwiazdy gwiazdozbioru działu: obiekty (białe, stoją poziomo) i kropki; bez obiektów – same kropki. */
  const gwiazdyDzialu = (pkt: GwiazdaMapy[], zObiektami = true) =>
    pkt
      .filter((p) => !p.ukryta && (zObiektami || !p.g))
      .map((p) => (p.g ? gwiazdaSVG(p, SK_DZ, 'ob--dzial', true) : kropka(p, 'kropka kropka--dzial')))
      .join('');
  const tarczaIObwod =
    `<circle class="tarcza" cx="320" cy="320" r="304"/>` +
    `<path class="pierscien" d="${kreski}"/><circle class="pierscien" cx="320" cy="320" r="304"/>`;
  const podklad = `<g class="siatka">${okregi}<path d="${szprychy}"/></g><g class="niebo-tlo">${tlo}</g>` + tloKlasyczne;
  return { heweliusz, klasyczne, wszystkie, gwiazdozbiorTla, gwiazdyDzialu, tarczaIObwod, podklad };
}

/**
 * Mapa nieba jako gotowy SVG (viewBox 640 × 640). Warstwy od dołu: tarcza, kreski obwodu,
 * w obracanej grupie: okręgi deklinacji 60° i 30°, równik (przerywany), 12 szprych, 200 gwiazdek tła,
 * klasyczne gwiazdozbiory (szare), gwiazdozbiory Heweliusza, podpisy dziedzin (18: przy wszystkich
 * gwiazdozbiorach Heweliusza i przy ośmiu klasycznych).
 * Obiekty i podpisy stoją poziomo: każdy ma grupę .kontra obracaną w przeciwną stronę (CSS).
 * Gwiazdozbiory działów to <a href> z aria-label; podpis działu to drugi odnośnik poza kolejnością
 * fokusu (ten sam cel), z polem trafienia na cały podpis.
 */
export function mapaNieba(o: OpcjeMapy): string {
  const { heweliusz, klasyczne, wszystkie, gwiazdozbiorTla, gwiazdyDzialu, tarczaIObwod, podklad } = rysunekMapy();

  const gwiazdozbiory = heweliusz
    .map(({ d, pkt }) => {
      if (!d.dzial) return gwiazdozbiorTla(d, pkt);
      const cel = o.dzialy[d.dzial];
      const traf = d.l.map(([i, j]) => `M${f(pkt[i]!.x)} ${f(pkt[i]!.y)}L${f(pkt[j]!.x)} ${f(pkt[j]!.y)}`).join('');
      const gwiazdy = gwiazdyDzialu(pkt);
      return (
        `<a class="gwz-odn" href="${esc(cel.href)}" aria-label="${esc(`${cel.nazwa} – ${o.gwiazdozbior} ${d.gw}`)}">` +
        `<g class="gwz gwz--dzial" data-dzial-niebo="${d.dzial}">` +
        `<path class="gwz__traf" d="${traf}"/><g class="gwz__traf-k">${pkt.map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="30"/>`).join('')}</g>` +
        `<path class="linie linie--dzial" d="${linie(d.l, pkt)}"/>${gwiazdy}</g></a>`
      );
    })
    .join('');

  // Podpisy dziedzin: najpierw gwiazdozbiory Heweliusza (w kolejności NIEBO), potem niebieskie
  // dziedziny przy klasycznych (PODP_KD w prototypie) – miejsca liczone w tej kolejności.
  const zajete: Podpis[] = [];
  const niebieski = (pkt: GwiazdaMapy[], nazwa: string) => {
    const miejsce = miejscePodpisu(pkt, nazwa.length * 3.9 + 4, zajete, wszystkie);
    return `<g class="podpis" transform="translate(${f(miejsce.x)} ${f(miejsce.y)})"><g class="kontra"><text class="et dz-et">${esc(nazwa)}</text></g></g>`;
  };
  const podpisy = heweliusz
    .map(({ d, pkt }) => {
      const nazwa = o.dziedziny[d.dziedzina];
      if (!d.dzial) return niebieski(pkt, nazwa);
      const miejsce = miejscePodpisu(pkt, nazwa.length * 3.9 + 4, zajete, wszystkie);
      const polozenie = `transform="translate(${f(miejsce.x)} ${f(miejsce.y)})"`;
      const cel = o.dzialy[d.dzial];
      const w = Math.round(Math.max(nazwa.length * 7.6, cel.nazwa.length * 8.6 + 14, d.gw.length * 6.8) + 24);
      return (
        `<g class="podpis podpis--dzial" data-dzial-niebo="${d.dzial}" ${polozenie}><g class="kontra">` +
        `<a href="${esc(cel.href)}" tabindex="-1" aria-hidden="true">` +
        `<rect class="podpis__traf" x="${-w / 2}" y="-15" width="${w}" height="48" rx="8"/>` +
        `<text class="et dz-et dz-et--dzial"><tspan class="dz-nazwa" x="0">${esc(nazwa)}</tspan>` +
        `<tspan class="dz-cel" x="0">${esc(cel.nazwa)} →</tspan>` +
        `<tspan class="dz-cel dz-cel--gw" x="0" dy="1.35em">${esc(d.gw)}</tspan></text></a></g></g>`
      );
    })
    .join('') + klasyczne.map((d) => (d.dziedzina ? niebieski(d.pkt, o.dziedziny[d.dziedzina]) : '')).join('');

  const opis = o.opis.replace('{lista}', NIEBO.map((d) => d.gw).join(', '));
  return (
    `<svg class="niebo" viewBox="0 0 640 640" role="group" aria-label="${esc(opis)}" data-niebo>` +
    `<defs>${BLASK('blask')}</defs>` +
    tarczaIObwod +
    `<g class="obrot">` +
    podklad +
    gwiazdozbiory +
    podpisy +
    `</g></svg>`
  );
}

/** Obraz mapy na okładkę telefonu: kąt obrotu i wysokość pasa (viewBox 640 × wys). */
export const OBRAZ_NIEBA = { kat: 45, wys: 200 } as const;

/*
 * Wygląd jak .niebo … w glowna.css i .ob__… w baza.css (telefon: tarcza 0,25). Zmiana kolorów mapy – także tu.
 * Bez animacji: obraz SVG z animacją przeglądarka rysowałaby od nowa w każdej klatce.
 */
const STYL_OBRAZU =
  '.tarcza{fill:#0d1b33;fill-opacity:.25}' +
  '.pierscien{fill:none;stroke:rgb(167 182 203/.45);stroke-width:1}' +
  '.siatka{fill:none;stroke:rgb(167 182 203/.15);stroke-width:1}' +
  '.rownik{stroke-dasharray:2 4}' +
  '.niebo-tlo circle{fill:#c9d4e3}' +
  '.linie-kl{fill:none;stroke:#7d8fa8;stroke-opacity:.42;stroke-width:1}' +
  '.kropka-kl{fill:#c9d4e3;opacity:.6}' +
  '.linie{fill:none;stroke:#9fd8f0;stroke-opacity:.5;stroke-width:1}' +
  '.linie--dzial{stroke:#fff;stroke-opacity:.82;stroke-width:1.4}' +
  '.kropka--dzial{fill:#fff}' +
  '.kropka--hew{fill:#9fd8f0;opacity:.85}' +
  '.ob__blask{fill:url(#blask)}' +
  '.ob__rdzen{fill:#fff}' +
  '.ob__tlo{fill:#0b1628;fill-opacity:0;stroke:none}' +
  '.ob__s{fill:none;stroke:#d6eefa;stroke-opacity:.62;stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}' +
  '.ob__f{fill:#d6eefa;fill-opacity:.62}' +
  '.ob--dzial .ob__s{stroke:#fff;stroke-opacity:.95}' +
  '.ob--dzial .ob__f{fill:#fff;fill-opacity:.95}';

/**
 * Mapa nieba na okładkę telefonu jako osobny obraz SVG (src/pages/niebo-telefon.svg.ts): ten sam rysunek
 * co mapaNieba, bez podpisów i odnośników, obrócony o kąt startowy telefonu. Widać tylko górny pas tarczy,
 * który wschodzi zza Żurawia, z zanikiem w dół w samym obrazie (jak dawna maska CSS: pełny do 16 %
 * wysokości tarczy, przezroczysty od 30 %). Firefox na telefonie rysuje taki obraz raz i potem go tylko
 * przesuwa; żywe SVG z mix-blend-mode i maską CSS przerysowywał w każdej klatce ruchu okładki.
 */
export function obrazNieba(): string {
  const { heweliusz, gwiazdozbiorTla, gwiazdyDzialu, tarczaIObwod, podklad } = rysunekMapy();
  const { kat, wys } = OBRAZ_NIEBA;
  const gwiazdozbiory = heweliusz
    .map(({ d, pkt }) =>
      d.dzial ? `<g class="gwz gwz--dzial"><path class="linie linie--dzial" d="${linie(d.l, pkt)}"/>${gwiazdyDzialu(pkt)}</g>` : gwiazdozbiorTla(d, pkt),
    )
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${wys}" width="640" height="${wys}">` +
    `<style>${STYL_OBRAZU}.kontra{transform:rotate(${-kat}deg)}</style>` +
    `<defs>${BLASK('blask')}` +
    `<linearGradient id="zanik-g" gradientUnits="userSpaceOnUse" x1="0" y1="${f(0.16 * 640)}" x2="0" y2="${f(0.3 * 640)}">` +
    `<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="zanik" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="${wys}"><rect width="640" height="${wys}" fill="url(#zanik-g)"/></mask>` +
    `</defs><g mask="url(#zanik)">` +
    tarczaIObwod +
    `<g transform="rotate(${kat} 320 320)">${podklad}${gwiazdozbiory}</g>` +
    `</g></svg>`
  );
}

/** Płótno mapy na telefonie: wysokość pasa, komórka obiektu i obiektów w rzędzie (viewBox, jak OBRAZ_NIEBA). */
export const PLOTNO_NIEBA = { wys: 200, komorka: 40, wRzedzie: 16 } as const;

/**
 * Źródło obracanej mapy na płótnie (src/scripts/niebo-plotno.ts, src/pages/niebo-plotno.svg.ts) – jeden
 * obraz z trzech części, rysowanych na płótnie osobno:
 * - y 0…wys: tarcza i obwód (stoją), już przycięte do widocznego pasa;
 * - y wys…wys + 640: obracany rysunek (siatka, tło, gwiazdozbiory) w kącie 0°, bez obiektów;
 * - niżej: obiekty działów w komórkach (stoją poziomo, płótno rysuje je w obróconych miejscach).
 * obiekty – środki obiektów w układzie mapy (640 × 640), w kolejności komórek.
 */
export function plotnoNieba(): { svg: string; obiekty: [number, number][] } {
  const { heweliusz, gwiazdozbiorTla, gwiazdyDzialu, tarczaIObwod, podklad } = rysunekMapy();
  const { wys, komorka, wRzedzie } = PLOTNO_NIEBA;
  const obiekty: GwiazdaMapy[] = [];
  const gwiazdozbiory = heweliusz
    .map(({ d, pkt }) => {
      if (!d.dzial) return gwiazdozbiorTla(d, pkt);
      obiekty.push(...pkt.filter((p) => !p.ukryta && p.g));
      return `<g class="gwz gwz--dzial"><path class="linie linie--dzial" d="${linie(d.l, pkt)}"/>${gwiazdyDzialu(pkt, false)}</g>`;
    })
    .join('');
  const y0 = wys + 640;
  const rzedy = Math.ceil(obiekty.length / wRzedzie);
  const komorki = obiekty
    .map((p, i) =>
      gwiazdaSVG({ ...p, x: (i % wRzedzie) * komorka + komorka / 2, y: y0 + Math.floor(i / wRzedzie) * komorka + komorka / 2 }, SK_DZ, 'ob--dzial'),
    )
    .join('');
  const h = y0 + rzedy * komorka;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${h}" width="640" height="${h}">` +
    `<style>${STYL_OBRAZU}</style><defs>${BLASK('blask')}</defs>` +
    `<svg width="640" height="${wys}" viewBox="0 0 640 ${wys}">${tarczaIObwod}</svg>` +
    `<svg y="${wys}" width="640" height="640" viewBox="0 0 640 640">${podklad}${gwiazdozbiory}</svg>` +
    komorki +
    `</svg>`;
  return { svg, obiekty: obiekty.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]) };
}

/* ---------------------------------------------------------------- pomocnicze (banery) */

/* ---------------------------------------------------------------- banery działów */

/** Baner: dział, Panel uczestnika (Trójkąt Mniejszy) albo strony tekstowe spoza działów (Lutnia). */
export type KluczBanera = 'program' | 'rejestracja' | 'panel' | 'uczestnicy' | 'pobyt' | 'o-forum' | 'info';

/** Obiekt na banerze: glif i jego nazwa po polsku i po angielsku. */
type ObiektBanera = [NazwaGlifu, string, string];

interface GwiazdozbiorBanera {
  gw: string;
  /** Jaki to gwiazdozbiór (podpis w rogu): Heweliusza, dawny Heweliusza albo klasyczny (Lutnia). */
  rodzaj: 'heweliusz' | 'dawny' | 'klasyczny';
  s: GwiazdaKatalogu[];
  l: [number, number][];
  /** Obiekty z dziedziny działu, od najjaśniejszej gwiazdy (Lutnia – bez obiektów). */
  ob: ObiektBanera[];
  /** Ziarno 80 gwiazdek tła (jak w prototypie). */
  ziarno: number;
}

const zNieba = (gw: string) => {
  const d = NIEBO.find((x) => x.gw === gw) ?? KLASYCZNE.find((x) => x.gw === gw);
  if (!d) throw new Error(`Brak gwiazdozbioru ${gw}`);
  return { s: d.s, l: d.l };
};

/**
 * Gwiazdozbiory banerów – wyłącznie Heweliusza (wprowadzone w „Firmamentum Sobiescianum”, Gdańsk 1690),
 * obiekty z dziedziny działu (tej samej co na mapie). BANERY_GW w prototypie.
 */
export const BANERY_GW: Record<KluczBanera, GwiazdozbiorBanera> = {
  program: {
    gw: 'Jaszczurka',
    rodzaj: 'heweliusz',
    ...zNieba('Jaszczurka'),
    ob: [
      ['punktStaly', 'Punkt stały cos x = x', 'Fixed point cos x = x'],
      ['lorenz', 'Atraktor Lorenza', 'Lorenz attractor'],
      ['lissajous', 'Krzywa Lissajous', 'Lissajous curve'],
      ['kardioida', 'Kardioida z cięciw', 'Cardioid from chords'],
    ],
    ziarno: 137,
  },
  rejestracja: {
    gw: 'Psy Gończe',
    rodzaj: 'heweliusz',
    ...zNieba('Psy Gończe'),
    ob: [
      ['petersen', 'Graf Petersena', 'Petersen graph'],
      ['mosty', 'Mosty Królewca', 'Bridges of Königsberg'],
      ['k5', 'Graf pełny K₅', 'Complete graph K₅'],
      ['hiperkostka', 'Hiperkostka Q₄', 'Hypercube Q₄'],
    ],
    ziarno: 46,
  },
  uczestnicy: {
    gw: 'Ryś',
    rodzaj: 'heweliusz',
    ...zNieba('Ryś'),
    ob: [
      ['sito', 'Sito Eratostenesa', 'Sieve of Eratosthenes'],
      ['fibonacci', 'Spirala Fibonacciego', 'Fibonacci spiral'],
      ['kardioida', 'Mnożenie przez 2 mod 36', 'Multiplication by 2 mod 36'],
      ['krata', 'Krata w ℤ²', 'Lattice in ℤ²'],
    ],
    ziarno: 46,
  },
  pobyt: {
    gw: 'Tarcza',
    rodzaj: 'heweliusz',
    s: [[18.587, -8.24, 3.85], [18.786, -4.75, 4.22], [18.487, -14.57, 4.67], [18.705, -9.05, 4.72], [18.725, -8.28, 4.88]],
    l: [[1, 0], [0, 2], [2, 3], [3, 1], [3, 4]],
    ob: [
      ['dwudziestoscian', 'Dwudziestościan foremny', 'Regular icosahedron'],
      ['epicykloida', 'Epicykloida', 'Epicycloid'],
      ['reuleaux', 'Trójkąt Reuleaux', 'Reuleaux triangle'],
      ['szescian', 'Sześcian', 'Cube'],
    ],
    ziarno: 85,
  },
  panel: {
    gw: 'Trójkąt Mniejszy',
    rodzaj: 'dawny',
    ...zNieba('Trójkąt Mniejszy'),
    ob: [
      ['gauss', 'Rozkład normalny', 'Normal distribution'],
      ['galton', 'Deska Galtona', 'Galton board'],
      ['bladzenie', 'Błądzenie losowe', 'Random walk'],
      ['pierwiastki', 'Pierwiastki z jedności', 'Roots of unity'],
    ],
    ziarno: 98,
  },
  'o-forum': {
    gw: 'Sekstant',
    rodzaj: 'heweliusz',
    s: [[10.132, -0.37, 4.49], [9.875, -8.11, 5.05], [10.505, -0.64, 5.07], [10.491, -2.74, 5.21], [10.294, -8.07, 5.24]],
    l: [[1, 0], [0, 2], [2, 3], [3, 4], [4, 1]],
    ob: [
      ['mobius', 'Wstęga Möbiusa', 'Möbius strip'],
      ['koniczyna', 'Węzeł koniczyny', 'Trefoil knot'],
      ['torus', 'Torus', 'Torus'],
      ['osemka', 'Węzeł ósemkowy', 'Figure-eight knot'],
    ],
    ziarno: 111,
  },
  /** Strony tekstowe spoza działów (polityka prywatności, deklaracja dostępności, o stronie): Lutnia bez obiektów. */
  info: { gw: 'Lutnia', rodzaj: 'klasyczny', ...zNieba('Lutnia'), ob: [], ziarno: 59 },
};

interface PunktBanera {
  x: number;
  y: number;
  g?: NazwaGlifu;
  /** Nazwa obiektu (podpis). */
  n?: string;
}

/**
 * Gwiazdozbiór w prostokącie: rzut gnomoniczny wokół środka gwiazdozbioru (wschód w lewo, północ
 * w górę), obrót z listy kątów dobrany tak, żeby figura była jak największa; dosunięta do prawej.
 */
function gwiazdozbiorWProstokacie(s: GwiazdaKatalogu[], box: { x: number; y: number; w: number; h: number }, katy: number[]): PunktBanera[] {
  const v = s.map(([ra, dec]) => {
    const a = (ra * 15 * Math.PI) / 180;
    const b = (dec * Math.PI) / 180;
    return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)] as const;
  });
  const c = v.reduce((acc, q) => [acc[0] + q[0], acc[1] + q[1], acc[2] + q[2]] as const, [0, 0, 0] as const);
  const cl = Math.hypot(...c);
  const cc = [c[0] / cl, c[1] / cl, c[2] / cl] as const;
  const el = Math.hypot(cc[1], cc[0]) || 1;
  const e = [-cc[1] / el, cc[0] / el, 0] as const;
  const n = [cc[1] * e[2] - cc[2] * e[1], cc[2] * e[0] - cc[0] * e[2], cc[0] * e[1] - cc[1] * e[0]] as const;
  const dot = (p: readonly number[], q: readonly number[]) => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  const pl = v.map((p) => {
    const w = dot(p, cc);
    return [-dot(p, e) / w, -dot(p, n) / w] as const;
  });
  let naj: { sk: number; r: (readonly [number, number])[]; x0: number; x1: number; y0: number; y1: number } | null = null;
  for (const kat of katy) {
    const co = Math.cos((kat * Math.PI) / 180);
    const si = Math.sin((kat * Math.PI) / 180);
    const r = pl.map(([x, y]) => [x * co - y * si, x * si + y * co] as const);
    const xs = r.map((q) => q[0]);
    const ys = r.map((q) => q[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const sk = Math.min(box.w / Math.max(x1 - x0, 1e-6), box.h / Math.max(y1 - y0, 1e-6));
    if (!naj || sk > naj.sk * 1.04) naj = { sk, r, x0, x1, y0, y1 };
  }
  const { sk, r, x0, x1, y0, y1 } = naj!;
  const ox = box.x + box.w - (x1 - x0) * sk;
  const oy = box.y + (box.h - (y1 - y0) * sk) / 2;
  return r.map(([x, y]) => ({ x: Number(f(ox + (x - x0) * sk)), y: Number(f(oy + (y - y0) * sk)) }));
}

/**
 * Obiekty tylko tam, gdzie gwiazda ma wokół siebie miejsce: od najjaśniejszej, dopóki starczy obiektów
 * dziedziny. Obiekt musi być ≥ 2R + odstępG od innych obiektów i ≥ R + odstępK od każdej innej gwiazdy.
 */
function zObiektami(pkt: PunktBanera[], d: GwiazdozbiorBanera, jezyk: 'pl' | 'en', R: number, odstepG: number, odstepK: number): PunktBanera[] {
  const kolejnosc = pkt.map((_, i) => i).sort((p, q) => d.s[p]![2] - d.s[q]![2]);
  const glify: number[] = [];
  const wynik = pkt.map((p) => ({ ...p }));
  let k = 0;
  for (const i of kolejnosc) {
    if (k >= d.ob.length) break;
    const { x, y } = pkt[i]!;
    const okG = glify.every((j) => Math.hypot(x - pkt[j]!.x, y - pkt[j]!.y) >= 2 * R + odstepG);
    const okK = pkt.every((q, j) => j === i || Math.hypot(x - q.x, y - q.y) >= R + odstepK);
    if (okG && okK) {
      const [g, pl, en] = d.ob[k++]!;
      wynik[i]!.g = g;
      wynik[i]!.n = jezyk === 'en' ? en : pl;
      glify.push(i);
    }
  }
  return wynik;
}

function linieBanera(l: [number, number][], pkt: PunktBanera[], rGlif: number, rKropka: number): string {
  return l
    .map(([i, j]) => {
      const a = pkt[i]!;
      const b = pkt[j]!;
      return odcinek({ x: a.x, y: a.y, m: 0 }, { x: b.x, y: b.y, m: 0 }, a.g ? rGlif : rKropka, b.g ? rGlif : rKropka);
    })
    .join('');
}

/**
 * Podpisy na banerze (tylko komputer): nazwa przy każdym obiekcie bez kolizji i dyskretnie w rogu nazwa
 * gwiazdozbioru (podpisyBanera w prototypie). Najpierw pierwsze wolne miejsce (pod, nad, z prawej,
 * z lewej, niżej, wyżej, ukośnie) w polu x ≥ 600, y 64–297 (zawsze pod paskiem). Gdy żadne nie jest
 * wolne, miejsce o najmniejszym nachodzeniu na zajęte; wyjście poza pole w poziomie kosztuje 40 razy
 * więcej, w pionie (pod pasek, pod kafelki) i za prawą krawędź – nie wolno.
 * `tytul` – szacowane pudło tytułu banera w układzie viewBoxu: podpisy go omijają (długi tytuł,
 * np. „Abstrakty i prelegenci”, sięga w pole gwiazdozbioru).
 */
type Pudlo = { x0: number; x1: number; y0: number; y1: number };

function podpisyBanera(pkt: PunktBanera[], podpisGw: string, skala: number, tytul: Pudlo | null): string {
  const R = 9 * skala;
  const zajete: Pudlo[] = pkt.map((p) => {
    const r = p.g ? R : 4;
    return { x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r };
  });
  if (tytul) zajete.push(tytul);
  const koliduje = (b: Pudlo) => zajete.some((z) => !(b.x1 < z.x0 || b.x0 > z.x1 || b.y1 < z.y0 || b.y0 > z.y1));
  const nachodzi = (b: Pudlo) =>
    zajete.reduce((s, z) => s + Math.max(0, Math.min(b.x1, z.x1) - Math.max(b.x0, z.x0)) * Math.max(0, Math.min(b.y1, z.y1) - Math.max(b.y0, z.y0)), 0);
  // Pudło tekstu jak na ekranie: nad linią pisma litera z kropką (Ż) i obwódka, pod nią ogonki.
  const pudlo = (x: number, y: number, a: string, w: number, h: number): Pudlo => {
    const x0 = a === 'middle' ? x - w / 2 : a === 'start' ? x : x - w;
    return { x0, x1: x0 + w, y0: y - h + 1, y1: y + 5 };
  };
  const wPolu = (b: Pudlo) => b.x0 >= 600 && b.x1 <= 1436 && b.y0 >= 64 && b.y1 <= 297;
  const dozwolone = (b: Pudlo) => b.x1 <= 1436 && b.y0 >= 64 && b.y1 <= 297;
  let wynik = '';
  for (const p of pkt.filter((q) => q.g && q.n)) {
    const w = p.n!.length * 7.8 + 6;
    const opcje: [number, number, string][] = [
      [0, R + 18, 'middle'],
      [0, -R - 9, 'middle'],
      [R + 9, 5, 'start'],
      [-R - 9, 5, 'end'],
      [0, R + 34, 'middle'],
      [0, -R - 25, 'middle'],
      [R + 9, -12, 'start'],
      [-R - 9, -12, 'end'],
      [R + 9, 22, 'start'],
      [-R - 9, 22, 'end'],
    ];
    let wyb: { x: number; y: number; a: string; b: Pudlo } | null = null;
    for (const [dx, dy, a] of opcje) {
      const b = pudlo(p.x + dx, p.y + dy, a, w, 15);
      if (wPolu(b) && !koliduje(b)) {
        wyb = { x: p.x + dx, y: p.y + dy, a, b };
        break;
      }
    }
    if (!wyb) {
      let naj = Infinity;
      const dodatkowe: [number, number, string][] = [
        [-R - 9, -9, 'end'],
        [-R - 9, 19, 'end'],
        [R + 9, -9, 'start'],
        [R + 9, 19, 'start'],
      ];
      for (const [dx, dy, a] of [...opcje, ...dodatkowe]) {
        const b = pudlo(p.x + dx, p.y + dy, a, w, 15);
        if (!dozwolone(b)) continue;
        const koszt = nachodzi(b) + Math.max(0, 600 - b.x0) * 40;
        if (koszt < naj) {
          naj = koszt;
          wyb = { x: p.x + dx, y: p.y + dy, a, b };
        }
      }
    }
    wyb ??= { x: p.x, y: p.y + R + 18, a: 'middle', b: pudlo(p.x, p.y + R + 18, 'middle', w, 15) };
    zajete.push(wyb.b);
    wynik += `<text class="ban-et" x="${f(wyb.x)}" y="${f(wyb.y)}" text-anchor="${wyb.a}">${esc(p.n!)}</text>`;
  }
  // Nazwa gwiazdozbioru (13 px, kursywa): szerokość z zapasem na kursywę; koniec 24 jednostki od prawej
  // krawędzi viewBoxu – co najmniej 16 px od krawędzi banera także przy skali 0,7 (okno 1024 px).
  const wg = podpisGw.length * 6.9 + 6;
  let pg: [number, number, string] = [1416, 290, 'end'];
  for (const m of [[1416, 290, 'end'], [1416, 80, 'end'], [620, 290, 'start']] as [number, number, string][]) {
    if (!koliduje(pudlo(m[0], m[1], m[2], wg, 14))) {
      pg = m;
      break;
    }
  }
  wynik += `<text class="ban-gw" x="${pg[0]}" y="${pg[1]}" text-anchor="${pg[2]}">${esc(podpisGw)}</text>`;
  return wynik;
}

/**
 * Szacowane pudło tytułu banera w viewBoxie (okno ≥ 1440 px: skala 1, tytuł od x 128; 64 px,
 * ok. 31 jednostek na znak). Pionowo pas 60–222 obejmuje tytuł na banerach z kafelkami i bez nich
 * (zmierzone na 1280–2560 px); tytuł dłuższy niż kontener (1184 px) łamie się – drugi wiersz niżej.
 */
function pudloTytulu(tytul: string): Pudlo {
  const szer = tytul.length * 31 + 10;
  const wiersze = Math.ceil(szer / 1184);
  return { x0: 120, x1: 128 + Math.min(szer, 1184), y0: 60, y1: 222 + (wiersze - 1) * 64 };
}

const katy = (od: number, doK: number, krok: number) => Array.from({ length: Math.floor((doK - od) / krok) + 1 }, (_, i) => od + i * krok);

export interface OpcjeBanera {
  jezyk: 'pl' | 'en';
  /** Dopisek do nazwy w rogu: „gwiazdozbiór Heweliusza”, „dawny gwiazdozbiór Heweliusza”. */
  heweliusz: string;
  dawny: string;
  /** Tytuł banera – podpisy obiektów go omijają. */
  tytul?: string;
}

/**
 * Gwiazdozbiór banera jako dwa SVG (BANERY_GW, banerSVG w prototypie):
 * - komputer: viewBox 1440 × 300 (xMaxYMax meet), prostokąt x 860, y 82, w 480, h 180 (zawsze pod
 *   paskiem), obrót −90…90° co 5°, 80 gwiazdek tła, linie w jasnym kolorze działu, obiekty w skali 1,7
 *   (odstępy 12/9) z nazwami (omijają tytuł banera) i nazwą gwiazdozbioru w rogu;
 * - telefon: pas 96 × 104 przy prawej krawędzi, prostokąt 84 × 84, obrót 0–165° co 15°, obiekty w skali
 *   0,72, bez podpisów.
 * Oba dekoracyjne (aria-hidden).
 */
export function banerNieba(klucz: KluczBanera, o: OpcjeBanera): { komputer: string; telefon: string } {
  const d = BANERY_GW[klucz];
  const rnd = losowe(d.ziarno);
  let tlo = '';
  for (let i = 0; i < 80; i++) {
    tlo += `<circle cx="${f(600 + rnd() * 840)}" cy="${f(64 + rnd() * 230)}" r="${f(0.5 + rnd() * 1.1)}" opacity="${f(0.15 + rnd() * 0.45)}"/>`;
  }
  const podpisGw = d.rodzaj === 'klasyczny' ? d.gw : `${d.gw} · ${d.rodzaj === 'dawny' ? o.dawny : o.heweliusz}`;

  const pc = zObiektami(gwiazdozbiorWProstokacie(d.s, { x: 860, y: 82, w: 480, h: 180 }, katy(-90, 90, 5)), d, o.jezyk, 9 * 1.7, 12, 9);
  const komputer =
    `<svg class="baner-dzialu__niebo" viewBox="0 0 1440 300" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">` +
    `<defs>${BLASK('blask')}</defs><g class="baner-dzialu__tlo">${tlo}</g>` +
    `<path class="linie" d="${linieBanera(d.l, pc, 17, 5)}"/>` +
    pc.filter((q) => !q.g).map((q) => gwiazdaSVG(q, 1.7)).join('') +
    pc.filter((q) => q.g).map((q) => gwiazdaSVG(q, 1.7)).join('') +
    podpisyBanera(pc, podpisGw, 1.7, o.tytul ? pudloTytulu(o.tytul) : null) +
    `</svg>`;

  const tel = zObiektami(gwiazdozbiorWProstokacie(d.s, { x: 6, y: 12, w: 84, h: 84 }, katy(0, 165, 15)), d, o.jezyk, 9 * 0.72, 3, 3);
  const telefon =
    `<svg class="baner-dzialu__niebo baner-dzialu__niebo--tel" viewBox="0 0 96 104" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false">` +
    // Własny gradient blasku: SVG komputera jest na telefonie ukryty (display: none), a gradient
    // z ukrytego SVG nie zawsze się rysuje.
    `<defs>${BLASK('blask-tel')}</defs>` +
    `<path class="linie" d="${linieBanera(d.l, tel, 7.5, 2.5)}"/>` +
    tel.filter((q) => !q.g).map((q) => `<circle class="kropka" cx="${f(q.x)}" cy="${f(q.y)}" r="1.3"/>`).join('') +
    tel.filter((q) => q.g).map((q) => gwiazdaSVG(q, 0.72)).join('') +
    `</svg>`;
  return { komputer, telefon };
}
