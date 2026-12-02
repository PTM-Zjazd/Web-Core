/**
 * Niebo Heweliusza: obracająca się mapa wokół bieguna (strona główna) i gwiazdozbiory w banerach
 * działów. Liczone przy buildzie (deterministycznie) – w przeglądarce jest tylko gotowy SVG.
 *
 * Współrzędne gwiazd: rektascensja w godzinach, deklinacja w stopniach (przybliżone, do rysunku).
 */

type Gwiazda = [ra: number, dec: number];

/** Losowanie z ziarnem (generator Parka–Millera), żeby tło gwiazd było zawsze takie samo. */
function losowe(ziarno: number): () => number {
  let s = ziarno;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const f1 = (x: number) => x.toFixed(1);

export interface Punkt {
  x: string;
  y: string;
}

export interface PunktTla extends Punkt {
  r: string;
  o: string;
}

/* ---------------------------------------------------------------- mapa nieba (strona główna) */

const SLABE: Gwiazda[][] = [
  [[0.15, 59.1], [0.67, 56.5], [0.95, 60.7], [1.43, 60.2], [1.9, 63.7]],
  [[13.8, 49.3], [13.4, 54.9], [12.9, 56.0], [12.25, 57.0], [11.06, 61.8], [11.03, 56.4], [11.9, 53.7], [12.25, 57.0]],
  [[2.53, 89.26], [17.54, 86.59], [16.77, 82.04], [15.73, 77.79], [14.85, 74.16], [15.35, 71.83], [16.29, 75.76], [15.73, 77.79]],
  [[21.31, 62.6], [21.48, 70.56], [23.66, 77.63], [22.83, 66.2], [22.18, 58.2], [21.31, 62.6]],
  [[11.52, 69.33], [12.56, 69.79], [14.07, 64.38], [15.42, 58.97], [16.03, 58.57], [16.4, 61.51], [17.15, 65.71], [18.35, 72.73], [19.8, 70.27], [19.21, 67.66], [17.89, 56.87], [17.94, 51.49], [17.51, 52.3]],
];

/** Gwiazdozbiory wprowadzone przez Heweliusza (podpisane na mapie). */
const HEWELIUSZ: { nazwa: string; gwiazdy: Gwiazda[] }[] = [
  { nazwa: 'Ryś', gwiazdy: [[6.33, 59.0], [6.95, 58.4], [7.45, 49.2], [8.38, 43.2], [9.31, 36.8], [9.35, 34.4]] },
  { nazwa: 'Jaszczurka', gwiazdy: [[22.39, 52.2], [22.52, 50.3], [22.41, 49.5], [22.49, 47.7], [22.35, 46.5], [22.51, 43.1], [22.27, 37.7]] },
  { nazwa: 'Psy Gończe', gwiazdy: [[12.56, 41.36], [12.93, 38.32]] },
  { nazwa: 'Mały Lew', gwiazdy: [[10.12, 35.24], [10.46, 36.71], [10.89, 34.21]] },
  { nazwa: 'Lisek', gwiazdy: [[19.48, 24.67], [19.89, 24.08]] },
];

export interface MapaNieba {
  okregi: string[];
  szprychy: string;
  tlo: PunktTla[];
  slabe: string[];
  gwiazdy: (Punkt & { r: number })[];
  heweliusz: { nazwa: string; linia: string; lx: string; ly: string }[];
}

/** Mapa nieba w rzucie stereograficznym wokół bieguna (SVG 640 × 640, środek 320, 320). */
export function mapaNieba(): MapaNieba {
  const C = 320;
  const k = 300 / Math.tan((36 * Math.PI) / 180);
  const P = (ra: number, dec: number): [number, number] => {
    const r = k * Math.tan((((90 - dec) / 2) * Math.PI) / 180);
    const a = (ra * 15 * Math.PI) / 180;
    return [C - r * Math.sin(a), C + r * Math.cos(a)];
  };
  const linia = (lista: Gwiazda[]) =>
    lista
      .map(([ra, dec]) => {
        const [x, y] = P(ra, dec);
        return `${f1(x)},${f1(y)}`;
      })
      .join(' ');
  const gwiazdy: MapaNieba['gwiazdy'] = [];
  const dodaj = (lista: Gwiazda[], r: number) => {
    for (const [ra, dec] of lista) {
      const [x, y] = P(ra, dec);
      gwiazdy.push({ x: f1(x), y: f1(y), r });
    }
  };
  for (const s of SLABE) dodaj(s, 1.8);
  const heweliusz = HEWELIUSZ.map((h) => {
    dodaj(h.gwiazdy, 2.6);
    const [ra, dec] = h.gwiazdy[Math.floor(h.gwiazdy.length / 2)]!;
    const [x, y] = P(ra, dec);
    return { nazwa: h.nazwa, linia: linia(h.gwiazdy), lx: f1(x + 10), ly: f1(y - 10) };
  });
  const rnd = losowe(11);
  const tlo: PunktTla[] = [];
  for (let i = 0; i < 220; i++) {
    const rr = Math.sqrt(rnd()) * 298;
    const a = rnd() * 6.2832;
    tlo.push({ x: f1(C + rr * Math.cos(a)), y: f1(C + rr * Math.sin(a)), r: (0.5 + rnd() * 0.9).toFixed(2), o: (0.25 + rnd() * 0.5).toFixed(2) });
  }
  let szprychy = '';
  for (let h = 0; h < 12; h++) {
    const a = (h * 30 * Math.PI) / 180;
    szprychy += `M${C} ${C}L${f1(C + 300 * Math.sin(a))} ${f1(C + 300 * Math.cos(a))}`;
  }
  const okregi = [80, 60, 40, 20].map((d) => f1(k * Math.tan((((90 - d) / 2) * Math.PI) / 180)));
  return { okregi, szprychy, tlo, slabe: SLABE.map(linia), gwiazdy, heweliusz };
}

/* ---------------------------------------------------------------- gwiazdozbiory banerów */

/** Gwiazdozbiór każdego działu (z atlasu Heweliusza „Firmamentum Sobiescianum”). */
export const GWIAZDOZBIORY = {
  program: { nazwa: 'Ryś', gwiazdy: [[6.33, 59.0], [6.95, 58.4], [7.45, 49.2], [8.38, 43.2], [9.31, 36.8], [9.35, 34.4]] },
  rejestracja: { nazwa: 'Jaszczurka', gwiazdy: [[22.39, 52.2], [22.52, 50.3], [22.41, 49.5], [22.49, 47.7], [22.35, 46.5], [22.51, 43.1], [22.27, 37.7]] },
  uczestnicy: { nazwa: 'Tarcza Sobieskiego', gwiazdy: [[18.49, -14.57], [18.7, -9.05], [18.73, -8.28], [18.79, -4.75], [18.59, -8.24], [18.49, -14.57]] },
  pobyt: { nazwa: 'Lisek', gwiazdy: [[19.27, 21.39], [19.48, 24.67], [19.89, 24.08], [20.02, 27.75], [20.25, 27.81]] },
  'o-forum': { nazwa: 'Mały Lew', gwiazdy: [[9.57, 36.4], [10.12, 35.24], [10.43, 33.8], [10.46, 36.71], [10.89, 34.21]] },
  /** Strony tekstowe spoza działów (polityka prywatności, deklaracja dostępności, o stronie). */
  info: { nazwa: 'Lutnia', gwiazdy: [[18.74, 39.67], [18.615, 38.78], [18.746, 37.6], [18.908, 36.9], [18.982, 32.69], [18.835, 33.36], [18.746, 37.6]] },
} satisfies Record<string, { nazwa: string; gwiazdy: Gwiazda[] }>;

export type KluczGwiazdozbioru = keyof typeof GWIAZDOZBIORY;

export interface Gwiazdozbior {
  nazwa: string;
  gwiazdy: Punkt[];
  linia: string;
  tlo: PunktTla[];
  lx: string;
  ly: string;
}

/**
 * Gwiazdozbiór w SVG 1440 × 360, wpisany w prostokąt przy prawej krawędzi, poniżej paska
 * (y od 112 px). Tło: 90 drobnych gwiazd w prawej części banera.
 */
export function gwiazdozbior(klucz: KluczGwiazdozbioru): Gwiazdozbior {
  const { nazwa, gwiazdy } = GWIAZDOZBIORY[klucz];
  const ziarno = 101 + Object.keys(GWIAZDOZBIORY).indexOf(klucz) * 37;
  const box = { x2: 1380, w: 460, y1: 112, h: 180 };
  const dec0 = gwiazdy.reduce((a, q) => a + q[1], 0) / gwiazdy.length;
  const cs = Math.cos((dec0 * Math.PI) / 180);
  const xy = gwiazdy.map(([ra, dec]) => [-ra * 15 * cs, -dec] as const);
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  const minx = Math.min(...xs);
  const maxx = Math.max(...xs);
  const miny = Math.min(...ys);
  const maxy = Math.max(...ys);
  const sc = Math.min(box.w / Math.max(maxx - minx, 1), box.h / Math.max(maxy - miny, 1));
  const ox = box.x2 - (maxx - minx) * sc;
  const oy = box.y1 + (box.h - (maxy - miny) * sc) / 2;
  const punkty = xy.map(([x, y]) => ({ x: f1(ox + (x - minx) * sc), y: f1(oy + (y - miny) * sc) }));
  const rnd = losowe(ziarno);
  const tlo: PunktTla[] = [];
  for (let i = 0; i < 90; i++) {
    tlo.push({ x: f1(560 + rnd() * 880), y: f1(76 + rnd() * 284), r: (0.5 + rnd() * 1.1).toFixed(2), o: (0.15 + rnd() * 0.45).toFixed(2) });
  }
  return {
    nazwa,
    gwiazdy: punkty,
    linia: punkty.map((p) => `${p.x},${p.y}`).join(' '),
    tlo,
    // Podpis pod lewym skrajem figury, ale tak, żeby zmieścił się przed prawą krawędzią (17 px kursywą ≈ 8,5 px na znak).
    lx: f1(Math.min(Math.min(...punkty.map((p) => Number(p.x))) - 10, 1425 - nazwa.length * 8.5)),
    ly: f1(Math.max(...punkty.map((p) => Number(p.y))) + 34),
  };
}
