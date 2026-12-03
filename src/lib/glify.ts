/**
 * Obiekty matematyczne („glify”) w miejscu gwiazd: mapa nieba na stronie głównej i gwiazdozbiory
 * w banerach działów (frontend v5, motyw „Gwiazdy jako obiekty”; źródło: Budowa/v5/prototyp-motyw.html).
 *
 * Każdy glif to funkcja rysująca łamane (i kropki) w dowolnej skali; `dopasuj` wpisuje je w kwadrat
 * o boku 2R wokół (0, 0). Wynik – dwie ścieżki SVG: kontur (`s`) i wypełnione kropki (`f`).
 * Wszystko liczy się przy buildzie (deterministycznie), w przeglądarce jest tylko gotowy SVG.
 */

type P = [number, number];
type K = [number, number, number?];

export const TAU = Math.PI * 2;

/** Liczba do SVG: najwyżej dwa miejsca po przecinku. */
export const f = (v: number): string => (Math.round(v * 100) / 100).toString();

/** Losowanie z ziarnem (generator Parka–Millera) – za każdym razem te same liczby. */
export function losowe(ziarno: number): () => number {
  let s = ziarno;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const linia = (pts: P[], zamknij?: boolean) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (zamknij ? 'Z' : '');
const kolko = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
const probki = (fn: (t: number) => P, n: number, a = 0, b = TAU): P[] => {
  const p: P[] = [];
  for (let i = 0; i <= n; i++) p.push(fn(a + ((b - a) * i) / n));
  return p;
};
const naPromien = (r: number, kat: number): P => [r * Math.cos(kat), r * Math.sin(kat)];

/** Dopasowanie zbioru łamanych (i kropek) do kwadratu o boku 2R wokół (0, 0). */
export function dopasuj(lamane: P[][], kropki: K[] = [], R = 9) {
  const wsz: P[] = lamane.flat().concat(kropki.map((k) => [k[0], k[1]] as P));
  const xs = wsz.map((p) => p[0]);
  const ys = wsz.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const sk = (2 * R) / Math.max(x1 - x0, y1 - y0);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const T = (p: P | K): P => [(p[0] - cx) * sk, (p[1] - cy) * sk];
  return {
    lamane: lamane.map((l) => l.map(T)),
    kropki: kropki.map((k) => [...T(k), k[2] ?? 1] as [number, number, number]),
    sk,
  };
}

export interface Ksztalt {
  /** Kontur (łamane). */
  s: string;
  /** Wypełnione kropki. */
  f: string;
}

/** Glif z łamanych i kropek, wpisany w kwadrat 2R × 2R. */
export function glif(lamane: P[][], kropki: K[] = [], zamkniete: boolean[] = [], R = 9): Ksztalt {
  const d = dopasuj(lamane, kropki, R);
  return { s: d.lamane.map((l, i) => linia(l, zamkniete[i])).join(''), f: d.kropki.map((k) => kolko(k[0], k[1], k[2])).join('') };
}

const GLIFY = {
  koch() {
    let p: P[] = [0, 1, 2].map((i) => naPromien(1, -Math.PI / 2 + (i * TAU) / 3));
    for (let it = 0; it < 3; it++) {
      const n: P[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i]!;
        const b = p[(i + 1) % p.length]!;
        const dx = (b[0] - a[0]) / 3;
        const dy = (b[1] - a[1]) / 3;
        const p1: P = [a[0] + dx, a[1] + dy];
        const p3: P = [a[0] + 2 * dx, a[1] + 2 * dy];
        const c = Math.cos(-Math.PI / 3);
        const s = Math.sin(-Math.PI / 3);
        n.push(a, p1, [p1[0] + dx * c - dy * s, p1[1] + dx * s + dy * c], p3);
      }
      p = n;
    }
    return glif([p], [], [true]);
  },
  sierpinski() {
    const t: P[][] = [];
    const m = (u: P, v: P): P => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    const rek = (a: P, b: P, c: P, n: number) => {
      if (!n) {
        t.push([a, b, c]);
        return;
      }
      rek(a, m(a, b), m(a, c), n - 1);
      rek(m(a, b), b, m(b, c), n - 1);
      rek(m(a, c), m(b, c), c, n - 1);
    };
    rek([0, -1], [-1.1547, 1], [1.1547, 1], 3);
    return glif(t, [], t.map(() => true));
  },
  dwudziestoscian() {
    const H = [0, 1, 2, 3, 4, 5].map((j) => naPromien(1, -Math.PI / 2 + (j * Math.PI) / 3));
    const T = [0, 1, 2].map((k) => naPromien(0.5, -Math.PI / 2 + (k * TAU) / 3));
    const l: P[][] = [H.concat([H[0]!]), T.concat([T[0]!])];
    T.forEach((t, k) => {
      const j = 2 * k;
      [j + 5, j, j + 1].forEach((q) => l.push([t, H[q % 6]!]));
    });
    return glif(l, [...H, ...T].map((p): K => [...p, 0.9]));
  },
  epicykloida() {
    const k = 5;
    return glif([probki((t) => [(k + 1) * Math.cos(t) - Math.cos((k + 1) * t), (k + 1) * Math.sin(t) - Math.sin((k + 1) * t)], 260)], [], [true]);
  },
  reuleaux() {
    const V = [0, 1, 2].map((i) => naPromien(1, -Math.PI / 2 + (i * TAU) / 3));
    const luki: P[] = [];
    for (let i = 0; i < 3; i++) {
      const c = V[i]!;
      const a = V[(i + 1) % 3]!;
      const b = V[(i + 2) % 3]!;
      const r = Math.hypot(a[0] - c[0], a[1] - c[1]);
      const ka = Math.atan2(a[1] - c[1], a[0] - c[0]);
      let kb = Math.atan2(b[1] - c[1], b[0] - c[0]);
      if (kb < ka) kb += TAU;
      luki.push(...probki((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], 24, ka, kb));
    }
    return glif([luki, V.concat([V[0]!])], V.map((p): K => [...p, 0.8]), [true, false]);
  },
  mobius() {
    const w = 0.45;
    const kx = 0.8;
    const kz = 0;
    const rzut = ([x0, y0, z]: [number, number, number]): P => {
      const x = x0 * Math.cos(kz) - y0 * Math.sin(kz);
      const y = x0 * Math.sin(kz) + y0 * Math.cos(kz);
      return [x, y * Math.cos(kx) - z * Math.sin(kx)];
    };
    const pkt = (u: number, v: number): [number, number, number] => [(1 + v * Math.cos(u / 2)) * Math.cos(u), (1 + v * Math.cos(u / 2)) * Math.sin(u), v * Math.sin(u / 2)];
    const l: P[][] = [probki((u) => rzut(pkt(u, w)), 160, 0, 2 * TAU)];
    for (let i = 0; i < 28; i++) {
      const u = (i * TAU) / 28;
      l.push([rzut(pkt(u, -w)), rzut(pkt(u, w))]);
    }
    return glif(l);
  },
  koniczyna() {
    return glif([probki((t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t)], 220)], [], [true]);
  },
  lorenz() {
    let x = 1;
    let y = 1;
    let z = 1;
    const p: P[] = [];
    const dt = 0.006;
    for (let i = 0; i < 6000; i++) {
      const dx = 10 * (y - x);
      const dy = x * (28 - z) - y;
      const dz = x * y - (8 / 3) * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      if (i > 200 && i % 4 === 0) p.push([x, -z]);
    }
    return glif([p]);
  },
  lissajous() {
    return glif([probki((t) => [Math.sin(3 * t + Math.PI / 2), Math.sin(2 * t)], 200)], [], [true]);
  },
  punktStaly() {
    const X = (u: number) => -1 + (2 * u) / 1.3;
    const Y = (u: number) => 1 - (2 * u) / 1.3;
    const l: P[][] = [
      [
        [X(0), Y(1.3)],
        [X(0), Y(0)],
        [X(1.3), Y(0)],
      ],
      [
        [X(0), Y(0)],
        [X(1.3), Y(1.3)],
      ],
      probki((u) => [X(u), Y(Math.cos(u))], 40, 0, 1.3),
    ];
    let u = 0.12;
    const pajecz: P[] = [[X(u), Y(0)]];
    for (let i = 0; i < 7; i++) {
      const v = Math.cos(u);
      pajecz.push([X(u), Y(v)], [X(v), Y(v)]);
      u = v;
    }
    l.push(pajecz);
    return glif(l, [[X(0.739), Y(0.739), 1.1]]);
  },
  sito(): Ksztalt {
    const pierwsza = (n: number) => {
      if (n < 2) return false;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
      return true;
    };
    const k: K[] = [];
    for (let n = 1; n <= 25; n++) {
      const i = (n - 1) % 5;
      const j = Math.floor((n - 1) / 5);
      k.push([i, j, pierwsza(n) ? 0.085 : 0.03]);
    }
    return { s: '', f: k.map((q) => kolko((q[0] - 2) * 4, (q[1] - 2) * 4, (q[2] ?? 0) * 15)).join('') };
  },
  fibonacci() {
    let p: P = [0, 0];
    let h: P = [1, 0];
    const L = (v: P): P => [-v[1], v[0]];
    const luk: P[] = [];
    const kw: P[][] = [];
    for (const r of [1, 1, 2, 3, 5, 8]) {
      const lh = L(h);
      const c: P = [p[0] + r * lh[0], p[1] + r * lh[1]];
      const k0 = Math.atan2(p[1] - c[1], p[0] - c[0]);
      luk.push(...probki((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], 14, k0, k0 + Math.PI / 2));
      const e: P = [c[0] + r * h[0], c[1] + r * h[1]];
      kw.push([p, [p[0] + r * h[0], p[1] + r * h[1]], e, c, p]);
      p = e;
      h = lh;
    }
    const odbij = (l: P[]) => l.map((q): P => [q[0], -q[1]]);
    return glif([odbij(luk), ...kw.map(odbij)]);
  },
  eliptyczna() {
    const y = (x: number) => Math.sqrt(Math.max(0, x * x * x - x));
    const owal = probki(
      (s) => {
        const x = -1 + (1 - Math.cos(s)) / 2;
        return [x, -y(x)];
      },
      30,
      0,
      Math.PI,
    ).concat(
      probki(
        (s) => {
          const x = -1 + (1 - Math.cos(s)) / 2;
          return [x, y(x)];
        },
        30,
        Math.PI,
        0,
      ),
    );
    const ga = probki(
      (s) => {
        const x = 1 + 0.75 * s * s;
        return [x, -y(x)];
      },
      30,
      1,
      0,
    ).concat(
      probki(
        (s) => {
          const x = 1 + 0.75 * s * s;
          return [x, y(x)];
        },
        30,
        0,
        1,
      ),
    );
    return glif([
      owal,
      ga,
      [
        [-1.3, 0],
        [1.9, 0],
      ],
    ]);
  },
  pierwiastki() {
    const n = 7;
    const V: P[] = [];
    for (let i = 0; i < n; i++) V.push(naPromien(1, (-i * TAU) / n));
    return glif(
      [
        probki((t) => naPromien(1, t), 60),
        V.concat([V[0]!]),
        [
          [-1.15, 0],
          [1.15, 0],
        ],
        [
          [0, -1.15],
          [0, 1.15],
        ],
      ],
      V.map((v): K => [...v, 1.1]),
    );
  },
  petersen() {
    const O = [0, 1, 2, 3, 4].map((i) => naPromien(1, -Math.PI / 2 + (i * TAU) / 5));
    const W = [0, 1, 2, 3, 4].map((i) => naPromien(0.48, -Math.PI / 2 + (i * TAU) / 5));
    const l: P[][] = [O.concat([O[0]!])];
    for (let i = 0; i < 5; i++) {
      l.push([W[i]!, W[(i + 2) % 5]!]);
      l.push([O[i]!, W[i]!]);
    }
    return glif(l, [...O, ...W].map((p): K => [...p, 0.95]));
  },
  hiperkostka() {
    const v: P[] = [
      [1, 0],
      [0, 1],
      [0.5, 0.36],
      [-0.36, 0.5],
    ];
    const V: P[] = [];
    for (let m = 0; m < 16; m++) {
      let x = 0;
      let y = 0;
      for (let b = 0; b < 4; b++)
        if (m & (1 << b)) {
          x += v[b]![0];
          y += v[b]![1];
        }
      V.push([x, y]);
    }
    const l: P[][] = [];
    for (let m = 0; m < 16; m++) for (let b = 0; b < 4; b++) if (!(m & (1 << b))) l.push([V[m]!, V[m | (1 << b)]!]);
    return glif(l, V.map((p): K => [...p, 0.7]));
  },
  gauss() {
    return glif([
      [
        [-1, 0.62],
        [1, 0.62],
      ],
      probki((x) => [x, 0.62 - 1.3 * Math.exp((-x * x) / (2 * 0.27 * 0.27))], 60, -1, 1),
      [
        [0, 0.62],
        [0, -0.68],
      ],
    ]);
  },
  bladzenie() {
    const r = losowe(29);
    const p: P[] = [[0, 0]];
    const K4: P[] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let i = 0; i < 90; i++) {
      const k = K4[Math.floor(r() * 4)]!;
      const q = p[p.length - 1]!;
      p.push([q[0] + k[0], q[1] + k[1]]);
    }
    return glif([p], [
      [...p[0]!, 1.1],
      [...p[p.length - 1]!, 1.1],
    ]);
  },
  szescian() {
    const a = [0, 1, 2, 3, 4, 5].map((j) => naPromien(1, -Math.PI / 2 + (j * Math.PI) / 3));
    const c: P = [0, 0];
    return glif(
      [a.concat([a[0]!]), [a[5]!, c, a[1]!], [c, a[3]!]],
      [...a, c].map((p): K => [...p, 0.8]),
      [true],
    );
  },
  smok() {
    let s = [1];
    for (let i = 0; i < 9; i++)
      s = s.concat(
        [1],
        s
          .slice()
          .reverse()
          .map((t) => 1 - t),
      );
    const D: P[] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    let k = 0;
    const p: P[] = [
      [0, 0],
      [1, 0],
    ];
    for (const t of s) {
      k = (k + (t ? 1 : 3)) % 4;
      const q = p[p.length - 1]!;
      p.push([q[0] + D[k]![0], q[1] + D[k]![1]]);
    }
    return glif([p]);
  },
  krata() {
    const b1: P = [1, 0];
    const b2: P = [0.42, 0.86];
    const k: K[] = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = i * b1[0] + j * b2[0];
        const y = i * b1[1] + j * b2[1];
        if (Math.hypot(x, y) < 2.25) k.push([x, -y, 0.9]);
      }
    const O: P = [0, 0];
    const A: P = [b1[0], -b1[1]];
    const B: P = [b2[0], -b2[1]];
    const AB: P = [A[0] + B[0], A[1] + B[1]];
    return glif([[O, A, AB, B, O]], k.concat([[0, 0, 1.4]]), [true]);
  },
  torus() {
    const R = 1;
    const r = 0.42;
    const kx = 1.05;
    const rzut = (u: number, v: number): P => {
      const x = (R + r * Math.cos(v)) * Math.cos(u);
      const y = (R + r * Math.cos(v)) * Math.sin(u);
      const z = r * Math.sin(v);
      return [x, y * Math.cos(kx) - z * Math.sin(kx)];
    };
    const l: P[][] = [];
    for (const v of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) l.push(probki((u) => rzut(u, v), 90));
    for (let i = 0; i < 14; i++) {
      const u = (i * TAU) / 14;
      l.push(probki((v) => rzut(u, v), 28));
    }
    return glif(l);
  },
  osemka() {
    return glif([probki((t) => [(2 + Math.cos(2 * t)) * Math.cos(3 * t), (2 + Math.cos(2 * t)) * Math.sin(3 * t)], 300)], [], [true]);
  },
  mosty() {
    const N: P = [0, -1];
    const S: P = [0, 1];
    const A: P = [-0.35, 0];
    const E: P = [1, 0];
    const luk = (p: P, q: P, b: P) =>
      probki(
        (t) => {
          const mx = (p[0] + q[0]) / 2 + b[0];
          const my = (p[1] + q[1]) / 2 + b[1];
          const u = 1 - t;
          return [u * u * p[0] + 2 * u * t * mx + t * t * q[0], u * u * p[1] + 2 * u * t * my + t * t * q[1]];
        },
        16,
        0,
        1,
      );
    return glif(
      [luk(A, N, [-0.28, -0.12]), luk(A, N, [0.22, 0.1]), luk(A, S, [-0.28, 0.12]), luk(A, S, [0.22, -0.1]), luk(A, E, [0, 0]), luk(N, E, [0.12, -0.08]), luk(S, E, [0.12, 0.08])],
      [N, S, A, E].map((p): K => [...p, 1.3]),
    );
  },
  k5() {
    const V = [0, 1, 2, 3, 4].map((i) => naPromien(1, -Math.PI / 2 + (i * TAU) / 5));
    const l: P[][] = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) l.push([V[i]!, V[j]!]);
    return glif(l, V.map((p): K => [...p, 1.1]));
  },
  galton() {
    const k: K[] = [];
    for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) k.push([(i - r / 2) * 0.42, -1 + r * 0.3, 0.5]);
    const h = [1, 4, 6, 4, 1];
    const l: P[][] = [
      [
        [-1.05, 1],
        [1.05, 1],
      ],
    ];
    h.forEach((v, i) => {
      const x = (i - 2) * 0.42;
      const w = 0.17;
      const y = 1 - v * 0.105;
      l.push([
        [x - w, 1],
        [x - w, y],
        [x + w, y],
        [x + w, 1],
      ]);
    });
    return glif(l, k);
  },
  kardioida() {
    const n = 36;
    const pk = (i: number) => naPromien(1, -Math.PI / 2 + (i * TAU) / n);
    const l: P[][] = [probki((t) => naPromien(1, t), 72)];
    for (let i = 1; i < n; i++) l.push([pk(i), pk((2 * i) % n)]);
    return glif(l);
  },
} satisfies Record<string, () => Ksztalt>;

export type NazwaGlifu = keyof typeof GLIFY;

const KSZTALTY = new Map<NazwaGlifu, Ksztalt>();

/** Ścieżki glifu (liczone raz na build). */
export function ksztalt(nazwa: NazwaGlifu): Ksztalt {
  let k = KSZTALTY.get(nazwa);
  if (!k) {
    k = GLIFY[nazwa]();
    KSZTALTY.set(nazwa, k);
  }
  return k;
}

/** Punkt na rysunku: gwiazda albo – gdy ma glif – obiekt matematyczny. */
export interface GwiazdaRysunku {
  x: number;
  y: number;
  /** Glif w miejscu gwiazdy (brak – zwykła kropka). */
  g?: NazwaGlifu;
}

/**
 * Obiekt matematyczny w SVG: blask (gradient #blask z <defs> rysunku), przezroczyste tło, kontur,
 * kropki i jasny rdzeń. Bez glifu – kropka. `wnetrze` (np. grupa kontr-obrotu na mapie) owija
 * wszystko poza położeniem, żeby obiekt mógł stać poziomo, gdy mapa się obraca.
 */
export function gwiazdaSVG(p: GwiazdaRysunku, skala: number, klasa = '', kontra = false): string {
  if (!p.g) return `<circle class="kropka" cx="${f(p.x)}" cy="${f(p.y)}" r="${f(1.5 + skala * 0.5)}"/>`;
  const k = ksztalt(p.g);
  const srodek =
    `<circle class="ob__blask" r="${f(9 * skala)}"/>` +
    `<g transform="scale(${f(skala)})"><circle class="ob__tlo" r="13"/>${k.s ? `<path class="ob__s" d="${k.s}"/>` : ''}${k.f ? `<path class="ob__f" d="${k.f}"/>` : ''}</g>` +
    `<circle class="ob__rdzen" r="${f(1.9 * Math.sqrt(skala))}"/>`;
  return `<g class="ob${klasa ? ` ${klasa}` : ''}" transform="translate(${f(p.x)} ${f(p.y)})">${kontra ? `<g class="kontra">${srodek}</g>` : srodek}</g>`;
}

/** Gradient blasku obiektów – wstawiany raz do <defs> każdego rysunku (id unikalne na stronie). */
export const BLASK = (id: string) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".3" stop-color="#cfeaf8" stop-opacity=".22"/><stop offset="1" stop-color="#9fd8f0" stop-opacity="0"/></radialGradient>`;
