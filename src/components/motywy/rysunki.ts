/**
 * Rysunki liniowe motywów (SVG), liczone w czasie budowania.
 *
 * Każdy motyw to płótno 1600 × 320 (src/motywy.ts wybiera kadr 800 × 320). Kształty są proste:
 * ścieżki, okręgi i napisy z klasą wyglądu (kolory w Motyw.astro). Losowość ze stałym ziarnem,
 * więc rysunek jest zawsze taki sam.
 */
import { losowe, type Losowe } from '../../lib/losowe';
import type { NazwaMotywu } from '../../motywy';

export type Klasa = 'linia' | 'kontur' | 'bryla' | 'okno' | 'akcent' | 'gwiazda' | 'tekst';

export type Ksztalt =
  | { t: 'p'; d: string; k: Klasa; o?: number }
  | { t: 'c'; cx: number; cy: number; r: number; k: Klasa; o?: number }
  | { t: 't'; x: number; y: number; tekst: string; k: Klasa; o?: number }
  | { t: 'g'; transform: string; dzieci: Ksztalt[] };

export const PLOTNO = { szerokosc: 1600, wysokosc: 320, kadr: 800 } as const;

const z = (n: number) => Math.round(n * 10) / 10;
const prost = (x: number, y: number, w: number, h: number) => `M${z(x)} ${z(y)}h${z(w)}v${z(h)}h${z(-w)}Z`;
const luk = (x: number, dol: number, w: number, h: number) =>
  `M${z(x)} ${z(dol)}V${z(dol - h + w / 2)}A${z(w / 2)} ${z(w / 2)} 0 0 1 ${z(x + w)} ${z(dol - h + w / 2)}V${z(dol)}Z`;

/** Fala z łańcucha krzywych Q/T: półokres `pol`, amplituda `a`, przesunięcie `faza`. */
export function fala(y: number, a: number, pol: number, faza: number, od = -200, doX = 1800): string {
  let x = od - (faza % (2 * pol));
  let d = `M${z(x)} ${z(y)}Q${z(x + pol / 2)} ${z(y - a)} ${z(x + pol)} ${z(y)}`;
  for (x += pol; x < doX; x += pol) d += `T${z(x + pol)} ${z(y)}`;
  return d;
}

/** Rodzina sinusoid: coraz słabsze, coraz dłuższe fale. */
export function sinusoidy(y0: number, liczba = 6, odstep = 18, doX = 1800): Ksztalt[] {
  return Array.from({ length: liczba }, (_, i) => ({
    t: 'p' as const,
    d: fala(y0 + i * odstep, 16 - i * 1.6, 70 + i * 13, i * 41, -200, doX),
    k: 'linia' as const,
    o: z(1 - i * 0.14),
  }));
}

type Szczyt = 'trojkatny' | 'schodkowy' | 'wolutowy' | 'attyka';

/** Kamienica: bryła ze szczytem, okna, drzwi. */
function kamienica(x: number, szer: number, wys: number, ziemia: number, szczyt: Szczyt): Ksztalt[] {
  const gora = ziemia - wys;
  const g = szer * 0.55;
  let obrys = `M${z(x)} ${z(ziemia)}V${z(gora)}`;
  if (szczyt === 'trojkatny') obrys += `L${z(x + szer / 2)} ${z(gora - g)}L${z(x + szer)} ${z(gora)}`;
  if (szczyt === 'schodkowy') {
    const s = z(szer / 6);
    const h = z(g / 3);
    obrys += `h${s}v${-h}h${s}v${-h}h${s}v${-h}h${s}v${h}h${s}v${h}`;
    obrys += `H${z(x + szer)}V${z(gora)}`;
  }
  if (szczyt === 'wolutowy') {
    obrys += `C${z(x)} ${z(gora - g * 0.9)} ${z(x + szer * 0.3)} ${z(gora - g * 0.5)} ${z(x + szer * 0.36)} ${z(gora - g)}`;
    obrys += `H${z(x + szer * 0.64)}C${z(x + szer * 0.7)} ${z(gora - g * 0.5)} ${z(x + szer)} ${z(gora - g * 0.9)} ${z(x + szer)} ${z(gora)}`;
  }
  if (szczyt === 'attyka') obrys += `V${z(gora - 16)}H${z(x + szer)}V${z(gora)}`;
  obrys += `V${z(ziemia)}Z`;

  const kolumny = Math.max(2, Math.floor(szer / 26));
  const rzedy = Math.max(1, Math.floor((wys - 56) / 40));
  let okna = '';
  for (let r = 0; r < rzedy; r++) {
    for (let c = 0; c < kolumny; c++) {
      okna += prost(x + (szer / kolumny) * (c + 0.5) - 5, gora + 16 + r * 40, 10, 18);
    }
  }
  const srodek = x + szer / 2;
  const ksztalty: Ksztalt[] = [
    { t: 'p', d: obrys, k: 'bryla' },
    { t: 'p', d: `M${z(x)} ${z(gora)}H${z(x + szer)}`, k: 'kontur', o: 0.6 },
    { t: 'p', d: okna + luk(srodek - 8, ziemia, 16, 28), k: 'okno' },
  ];
  if (szczyt === 'trojkatny' || szczyt === 'wolutowy') {
    ksztalty.push({ t: 'c', cx: z(srodek), cy: z(gora - g * 0.42), r: 5, k: 'okno' });
  }
  if (szczyt === 'attyka') {
    let slupki = '';
    for (let sx = x + 6; sx < x + szer - 4; sx += 10) slupki += `M${z(sx)} ${z(gora - 16)}v-8`;
    ksztalty.push({ t: 'p', d: `${slupki}M${z(x)} ${z(gora - 24)}H${z(x + szer)}`, k: 'kontur' });
  }
  return ksztalty;
}

/** Żuraw w układzie lokalnym: środek podstawy w (0, 0), oś y w górę jako wartości ujemne. */
function zuraw(): Ksztalt[] {
  const wieza = (x: number) => [
    { t: 'p' as const, d: `${prost(x, -170, 70, 170)}M${x - 4} -170L${x + 35} -196L${x + 74} -170Z`, k: 'bryla' as const },
    { t: 'p' as const, d: prost(x + 32, -150, 6, 14) + prost(x + 32, -100, 6, 14) + prost(x + 32, -50, 6, 14), k: 'okno' as const },
  ];
  let deski = '';
  for (let x = -50; x < 70; x += 10) deski += `M${x} -126V-206`;
  return [
    ...wieza(-125),
    ...wieza(55),
    { t: 'p', d: prost(-55, -118, 110, 118), k: 'bryla' },
    { t: 'p', d: luk(-22, 0, 44, 72), k: 'okno' },
    { t: 'p', d: prost(-62, -210, 134, 90), k: 'bryla' },
    { t: 'p', d: deski, k: 'kontur', o: 0.45 },
    { t: 'p', d: 'M-78 -208L4 -292L86 -208Z', k: 'bryla' },
    { t: 'c', cx: 4, cy: -246, r: 9, k: 'okno' },
    { t: 'p', d: 'M72 -196H114M108 -196V-150M108 -150v6a5 5 0 1 1 -8 4', k: 'akcent' },
  ];
}

/** Główna ilustracja hero: Żuraw i kamienice (płótno 560 × 420, podstawa na dole). */
export function panoramaGlowna(): Ksztalt[] {
  return [
    ...kamienica(6, 70, 150, 420, 'trojkatny'),
    ...kamienica(82, 74, 210, 420, 'schodkowy'),
    { t: 'g', transform: 'translate(282 420) scale(1.32)', dzieci: zuraw() },
    ...kamienica(410, 68, 190, 420, 'wolutowy'),
    ...kamienica(482, 74, 160, 420, 'attyka'),
  ];
}

function motywZuraw(los: Losowe): Ksztalt[] {
  const ziemia = 252;
  const ksztalty: Ksztalt[] = [];
  const typy: Szczyt[] = ['trojkatny', 'schodkowy', 'wolutowy', 'attyka'];
  for (const [od, doX] of [[0, 650], [950, 1600]] as const) {
    for (let x = od; x < doX - 50; ) {
      const szer = Math.min(los.calkowita(60, 96), doX - x);
      ksztalty.push(...kamienica(x, szer, los.calkowita(110, 170), ziemia, los.wybierz(typy)));
      x += szer + 4;
    }
  }
  ksztalty.push({ t: 'g', transform: `translate(800 ${ziemia}) scale(0.82)`, dzieci: zuraw() });
  ksztalty.push(...sinusoidy(266, 4, 16));
  return ksztalty;
}

/** Gwiazdka-rozbłysk o promieniu r. */
const rozblysk = (x: number, y: number, r: number) =>
  `M${z(x)} ${z(y - r)}Q${z(x)} ${z(y)} ${z(x + r)} ${z(y)}Q${z(x)} ${z(y)} ${z(x)} ${z(y + r)}Q${z(x)} ${z(y)} ${z(x - r)} ${z(y)}Q${z(x)} ${z(y)} ${z(x)} ${z(y - r)}Z`;

function motywGwiazdy(los: Losowe): Ksztalt[] {
  const ksztalty: Ksztalt[] = [];
  for (let i = 0; i < 4; i++) {
    ksztalty.push({ t: 'p', d: `M-60 ${340 - i * 64}Q800 ${110 - i * 74} 1660 ${340 - i * 64}`, k: 'linia', o: 0.2 });
  }
  ksztalty.push({ t: 'p', d: 'M300 -20Q420 160 360 340M1240 -20Q1140 160 1220 340', k: 'linia', o: 0.2 });
  let drobne = '';
  let jasne = '';
  for (let i = 0; i < 170; i++) {
    const x = los() * 1600;
    const y = 6 + los() * 308;
    const j = los();
    if (j > 0.93) jasne += rozblysk(x, y, 5 + los() * 4);
    else {
      const r = 0.8 + j * 1.2;
      drobne += `M${z(x - r)} ${z(y)}a${z(r)} ${z(r)} 0 1 0 ${z(2 * r)} 0a${z(r)} ${z(r)} 0 1 0 ${z(-2 * r)} 0`;
    }
  }
  ksztalty.push({ t: 'p', d: drobne, k: 'gwiazda', o: 0.8 });
  ksztalty.push({ t: 'p', d: jasne, k: 'gwiazda' });
  for (let c = 0; c < 7; c++) {
    const srodekX = 110 + c * 230 + los() * 40;
    const srodekY = 90 + los() * 140;
    const punkty = Array.from({ length: los.calkowita(4, 6) }, () => [
      srodekX + (los() - 0.5) * 180,
      Math.min(300, Math.max(20, srodekY + (los() - 0.5) * 150)),
    ]).sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
    const d = punkty.map(([x, y], i) => `${i ? 'L' : 'M'}${z(x ?? 0)} ${z(y ?? 0)}`).join('');
    ksztalty.push({ t: 'p', d, k: 'linia', o: 0.75 });
    ksztalty.push({ t: 'p', d: punkty.map(([x, y]) => rozblysk(x ?? 0, y ?? 0, 6)).join(''), k: 'gwiazda' });
  }
  return ksztalty;
}

/** Tarcza herbowa o górnej krawędzi w y. */
const tarcza = (cx: number, y: number) =>
  `M${cx - 14} ${y}V${y + 14}Q${cx - 14} ${y + 30} ${cx} ${y + 36}Q${cx + 14} ${y + 30} ${cx + 14} ${y + 14}V${y}Z`;

function motywBramy(): Ksztalt[] {
  const ziemia = 304;
  const k: Ksztalt[] = [{ t: 'p', d: `M-20 ${ziemia}H1620`, k: 'kontur' }];

  // Brama Wyżynna: szeroka fasada, trzy przejścia, tarcze herbowe.
  k.push({ t: 'p', d: prost(40, ziemia - 170, 430, 170), k: 'bryla' });
  k.push({ t: 'p', d: luk(90, ziemia, 70, 110) + luk(205, ziemia, 100, 140) + luk(350, ziemia, 70, 110), k: 'okno' });
  k.push({ t: 'p', d: `M40 ${ziemia - 150}H470M40 ${ziemia - 160}H470M70 ${ziemia}V${ziemia - 150}M180 ${ziemia}V${ziemia - 150}M330 ${ziemia}V${ziemia - 150}M440 ${ziemia}V${ziemia - 150}`, k: 'kontur', o: 0.6 });
  k.push({ t: 'p', d: `M30 ${ziemia - 170}H480V${ziemia - 186}H30Z`, k: 'bryla' });
  k.push({ t: 'p', d: tarcza(150, ziemia - 232) + tarcza(255, ziemia - 240) + tarcza(360, ziemia - 232), k: 'bryla' });
  k.push({ t: 'p', d: `M241 ${ziemia - 222}h28M150 ${ziemia - 214}v14M360 ${ziemia - 214}v14`, k: 'akcent' });

  // Złota Brama: dwie kondygnacje, attyka z posągami.
  k.push({ t: 'p', d: prost(600, ziemia - 230, 290, 230), k: 'bryla' });
  k.push({ t: 'p', d: luk(640, ziemia, 80, 130) + luk(770, ziemia, 80, 130) + luk(650, ziemia - 150, 50, 66) + luk(790, ziemia - 150, 50, 66), k: 'okno' });
  k.push({ t: 'p', d: `M600 ${ziemia - 140}H890M600 ${ziemia - 150}H890M745 ${ziemia}V${ziemia - 230}`, k: 'kontur', o: 0.6 });
  k.push({ t: 'p', d: `M590 ${ziemia - 230}H900V${ziemia - 244}H590Z`, k: 'bryla' });
  let posagi = '';
  for (let i = 0; i < 8; i++) {
    const x = 612 + i * 38;
    posagi += `${prost(x - 6, ziemia - 254, 12, 10)}M${x - 4} ${ziemia - 254}V${ziemia - 278}H${x + 4}V${ziemia - 254}`;
    posagi += `M${x - 4} ${ziemia - 284}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`;
  }
  k.push({ t: 'p', d: posagi, k: 'kontur' });

  // Brama Zielona: długa fasada, cztery przejścia, szczyty schodkowe.
  k.push({ t: 'p', d: prost(1000, ziemia - 160, 560, 160), k: 'bryla' });
  k.push({ t: 'p', d: [1050, 1170, 1330, 1450].map((x) => luk(x, ziemia, 64, 96)).join(''), k: 'okno' });
  let okna = '';
  for (let x = 1030; x < 1540; x += 42) okna += prost(x, ziemia - 148, 14, 24);
  k.push({ t: 'p', d: okna, k: 'okno' });
  for (let i = 0; i < 4; i++) k.push(...kamienica(1006 + i * 138, 132, 0, ziemia - 160, 'schodkowy').slice(0, 1));
  return k;
}

function motywKolumna(): Ksztalt[] {
  const k: Ksztalt[] = [];
  const xF = (f: number) => 70 + f * 6.6;
  // Termometr ze skalą Fahrenheita.
  k.push({ t: 'p', d: 'M70 30H1530A8 8 0 0 1 1530 46H70', k: 'kontur' });
  k.push({ t: 'c', cx: 52, cy: 38, r: 16, k: 'kontur' });
  k.push({ t: 'p', d: `M52 38H${xF(68)}`, k: 'akcent' });
  let kreski = 'M60 74H1530';
  for (let f = 0; f <= 220; f += 2) kreski += `M${z(xF(f))} 74v${f % 10 === 0 ? -16 : -7}`;
  k.push({ t: 'p', d: kreski, k: 'kontur' });
  for (let f = 0; f <= 220; f += 20) k.push({ t: 't', x: z(xF(f)), y: 96, tekst: String(f), k: 'tekst' });
  k.push({ t: 'p', d: `M${xF(32)} 74v-26M${xF(212)} 74v-26`, k: 'akcent' });
  k.push({ t: 't', x: z(xF(32)), y: 116, tekst: '32 °F', k: 'tekst' });
  k.push({ t: 't', x: z(xF(212)), y: 116, tekst: '212 °F', k: 'tekst' });

  // Kolumny jońskie.
  const ziemia = 314;
  for (const x of [190, 560, 1010, 1390]) {
    let zlobki = '';
    for (let i = -18; i <= 18; i += 9) zlobki += `M${x + i} ${ziemia - 34}V${ziemia - 166}`;
    k.push({ t: 'p', d: prost(x - 40, ziemia - 14, 80, 14) + prost(x - 32, ziemia - 24, 64, 10), k: 'bryla' });
    k.push({ t: 'p', d: prost(x - 24, ziemia - 170, 48, 146), k: 'bryla' });
    k.push({ t: 'p', d: zlobki, k: 'kontur', o: 0.5 });
    k.push({ t: 'p', d: prost(x - 34, ziemia - 180, 68, 10) + prost(x - 42, ziemia - 192, 84, 12), k: 'bryla' });
    k.push({ t: 'c', cx: x - 34, cy: ziemia - 174, r: 7, k: 'kontur' });
    k.push({ t: 'c', cx: x + 34, cy: ziemia - 174, r: 7, k: 'kontur' });
  }
  k.push({ t: 'p', d: `M-20 ${ziemia}H1620`, k: 'kontur' });
  return k;
}

function motywFale(los: Losowe): Ksztalt[] {
  const k: Ksztalt[] = [];
  for (let i = 0; i < 11; i++) {
    const y = 34 + i * 27;
    k.push({ t: 'p', d: fala(y, 4 + los() * 10, 60 + los() * 80, los() * 300), k: 'linia', o: z(0.3 + (i / 10) * 0.6) });
  }
  let blyski = '';
  for (let i = 0; i < 40; i++) blyski += `M${z(los() * 1600)} ${z(40 + los() * 270)}h${z(8 + los() * 30)}`;
  k.push({ t: 'p', d: blyski, k: 'kontur', o: 0.5 });
  return k;
}

function motywSzczyty(los: Losowe): Ksztalt[] {
  const k: Ksztalt[] = [];
  const typy: Szczyt[] = ['schodkowy', 'wolutowy', 'trojkatny', 'wolutowy', 'attyka', 'schodkowy'];
  let i = 0;
  for (let x = -10; x < 1610; i++) {
    const szer = los.calkowita(72, 118);
    k.push(...kamienica(x, szer, los.calkowita(130, 196), 316, typy[i % typy.length] ?? 'trojkatny'));
    x += szer;
  }
  return k;
}

function tarczaZegara(cx: number, cy: number, r: number, podzialki: number, sektory: number): Ksztalt[] {
  let kreski = '';
  for (let i = 0; i < podzialki; i++) {
    const a = (i / podzialki) * 2 * Math.PI;
    kreski += `M${z(cx + Math.cos(a) * (r - 10))} ${z(cy + Math.sin(a) * (r - 10))}L${z(cx + Math.cos(a) * r)} ${z(cy + Math.sin(a) * r)}`;
  }
  let promienie = '';
  for (let i = 0; i < sektory; i++) {
    const a = (i / sektory) * 2 * Math.PI;
    promienie += `M${z(cx + Math.cos(a) * r * 0.55)} ${z(cy + Math.sin(a) * r * 0.55)}L${z(cx + Math.cos(a) * (r - 12))} ${z(cy + Math.sin(a) * (r - 12))}`;
  }
  return [
    { t: 'c', cx, cy, r, k: 'kontur' },
    { t: 'c', cx, cy, r: r - 12, k: 'kontur' },
    { t: 'c', cx, cy, r: z(r * 0.55), k: 'kontur' },
    { t: 'p', d: kreski, k: 'kontur' },
    { t: 'p', d: promienie, k: 'kontur', o: 0.55 },
  ];
}

function motywZegar(): Ksztalt[] {
  const k: Ksztalt[] = [{ t: 'p', d: 'M-20 18H1620M-20 302H1620', k: 'kontur', o: 0.35 }];
  k.push(...tarczaZegara(360, 160, 120, 31, 12), ...tarczaZegara(1240, 160, 120, 31, 12));
  k.push({ t: 'p', d: 'M636 4H964V316H636Z', k: 'kontur', o: 0.5 });
  for (const [x, y] of [[636, 4], [964, 4], [636, 316], [964, 316]] as const) k.push({ t: 'c', cx: x, cy: y, r: 12, k: 'kontur' });
  k.push(...tarczaZegara(800, 160, 150, 24, 12));
  k.push({ t: 'c', cx: 800, cy: 160, r: 112, k: 'linia', o: 0.8 });
  k.push({ t: 'c', cx: 800, cy: 160, r: 40, k: 'kontur' });
  let znaki = '';
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * 2 * Math.PI;
    const x = 800 + Math.cos(a) * 98;
    const y = 160 + Math.sin(a) * 98;
    znaki += `M${z(x - 3)} ${z(y)}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`;
  }
  k.push({ t: 'p', d: znaki, k: 'gwiazda' });
  // Wskazówka słońca i księżyca.
  const sA = (205 / 180) * Math.PI;
  const sx = 800 + Math.cos(sA) * 118;
  const sy = 160 + Math.sin(sA) * 118;
  let promienie = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    promienie += `M${z(sx + Math.cos(a) * 13)} ${z(sy + Math.sin(a) * 13)}L${z(sx + Math.cos(a) * 19)} ${z(sy + Math.sin(a) * 19)}`;
  }
  k.push({ t: 'p', d: `M800 160L${z(sx)} ${z(sy)}${promienie}`, k: 'akcent' });
  k.push({ t: 'c', cx: z(sx), cy: z(sy), r: 9, k: 'akcent' });
  const kA = (320 / 180) * Math.PI;
  const kx = 800 + Math.cos(kA) * 96;
  const ky = 160 + Math.sin(kA) * 96;
  k.push({ t: 'p', d: `M800 160L${z(kx)} ${z(ky)}M${z(kx - 6)} ${z(ky - 8)}a10 10 0 1 0 12 12a8 8 0 1 1 -12 -12`, k: 'linia' });
  k.push({ t: 'c', cx: 800, cy: 160, r: 6, k: 'akcent' });
  return k;
}

const ziarna: Record<NazwaMotywu, number> = {
  zuraw: 11,
  gwiazdy: 1611,
  bramy: 1612,
  kolumna: 1686,
  fale: 1724,
  szczyty: 1550,
  zegar: 1464,
};

/** Kształty motywu na płótnie 1600 × 320. */
export function rysunek(nazwa: NazwaMotywu): Ksztalt[] {
  const los = losowe(ziarna[nazwa]);
  switch (nazwa) {
    case 'zuraw':
      return motywZuraw(los);
    case 'gwiazdy':
      return motywGwiazdy(los);
    case 'bramy':
      return motywBramy();
    case 'kolumna':
      return motywKolumna();
    case 'fale':
      return motywFale(los);
    case 'szczyty':
      return motywSzczyty(los);
    case 'zegar':
      return motywZegar();
  }
}
