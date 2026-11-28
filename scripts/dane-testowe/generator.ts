/**
 * Generator danych testowych w kształcie migawki „Publikacja” (src/data/publikacja.ts).
 *
 * Deterministyczny: to samo ziarno i te same daty dają zawsze identyczny wynik.
 * Wynik nie trafia do repozytorium (zasada: żadnych danych uczestników, także testowych) –
 * strona liczy go przy każdym buildzie, a `npm run dane-testowe` zapisuje go do dane/testowe/ do podglądu.
 *
 * Nazwy wprost testowe: Prelegent testowy N (plenarni 1–5, w sesjach dalej bez powtórzeń), Uczelnia
 * testowa N, Temat testowy N, Laureat testowy 1–4, Nagroda testowa N, Sesja testowa 1–12 (sesja 12
 * to sesja edukacyjna), Organizator testowy N, Referat testowy N, Współautor testowy N, Abstrakt
 * testowy N (z prawdziwymi wzorami LaTeX), Uczestnik testowy 1–64, Wydarzenie testowe N.
 * Kody MSC prawdziwe, przypisanie testowe.
 *
 * Skala (jak w makiecie): 5 dni, aula i 6 sal, 5 wykładów plenarnych (codziennie 9:45), wykłady
 * laureatów we wtorek o 17:00 (po 15 minut), 12 sesji w dwóch grupach po 6 sal; grupy na zmianę
 * zajmują bloki sesji równoległych (rano 9:00–9:45, 11:15–13:15, 14:30–16:30), referaty po 20 minut.
 *
 * Przypadki brzegowe: bardzo długi tytuł, nazwisko i afiliacja, 6 współautorów z różnych uczelni,
 * referat odwołany, referat przeniesiony do innej sali, długi abstrakt, abstrakt z błędem LaTeX.
 */
import { losowe, type Losowe } from '../../src/lib/losowe.ts';
import type { Autor, Osoba, Publikacja, RodzajWydarzenia, Sala, Sesja, TypWystapienia, Wydarzenie, Wystapienie } from '../../src/data/publikacja.ts';
import * as S from './slowniki.ts';

export interface Ustawienia {
  ziarno: number;
  /** Pierwszy i ostatni dzień Forum (RRRR-MM-DD). */
  od: string;
  do: string;
}

/** Stała chwila „wygenerowania”, żeby wynik był powtarzalny. */
const WYGENEROWANO = '2026-11-28T12:00:00+01:00';
const MINUTY_REFERATU = 20;
const MINUTY_LAUREATA = 15;
const LICZBA_SESJI = 12;
const SESJA_EDUKACYJNA = 12;
const LICZBA_UCZELNI = 20;
const LICZBA_UCZESTNIKOW = 64;
const MIEJSCE_PRZERW = 'Hol główny';
const MIEJSCE_OBIADU = 'Stołówka (miejsce testowe)';
const MIEJSCE_WYDARZEN = 'miejsce testowe';

const sale: Sala[] = [
  { id: 'aula', nazwa: 'Aula główna', opis: 'parter' },
  { id: 'sala-1', nazwa: 'Sala 1', opis: '1. piętro' },
  { id: 'sala-2', nazwa: 'Sala 2', opis: '1. piętro' },
  { id: 'sala-3', nazwa: 'Sala 3', opis: '1. piętro' },
  { id: 'sala-4', nazwa: 'Sala 4', opis: '2. piętro' },
  { id: 'sala-5', nazwa: 'Sala 5', opis: '2. piętro' },
  { id: 'sala-6', nazwa: 'Sala 6', opis: '2. piętro' },
];

/** Laureaci (jak w Web-Tresci/prelegenci): uczelnia, nagroda, temat wykładu. */
const LAUREACI = [
  { uczelnia: 'Uczelnia testowa 3', nagroda: 'Międzynarodowa Nagroda im. Stefana Banacha', temat: 'Temat testowy 6' },
  { uczelnia: 'Uczelnia testowa 5', nagroda: 'Nagroda testowa 1', temat: 'Temat testowy 7' },
  { uczelnia: 'Uczelnia testowa 2', nagroda: 'Nagroda testowa 2', temat: 'Temat testowy 8' },
  { uczelnia: 'Uczelnia testowa 7', nagroda: 'Nagroda testowa 3', temat: 'Temat testowy 9' },
];

export const naMinuty = (g: string): number => {
  const [h = 0, m = 0] = g.split(':').map(Number);
  return h * 60 + m;
};
export const naGodzine = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function dniForum(od: string, doDnia: string): string[] {
  const dni: string[] = [];
  const koniec = new Date(`${doDnia}T12:00:00Z`);
  for (let d = new Date(`${od}T12:00:00Z`); d <= koniec; d.setUTCDate(d.getUTCDate() + 1)) {
    dni.push(d.toISOString().slice(0, 10));
  }
  if (dni.length === 0) throw new Error(`Pusty termin Forum: ${od}–${doDnia}`);
  return dni;
}

// Szablony dni: wydarzenia, wykład plenarny (P), wykłady laureatów (L) i bloki równoległe (R) grupy
// sesji 0 (sesje 1–6) albo 1 (sesje 7–12). Oś programu: 9:00–21:00.
type Punkt =
  | { t: 'wyd'; rodzaj: RodzajWydarzenia; nazwa: string; od: string; do: string; sala: string | null; miejsce: string | null }
  | { t: 'P' | 'L'; od: string; do: string }
  | { t: 'R'; od: string; do: string; grupa: 0 | 1 };

const wyd = (rodzaj: RodzajWydarzenia, nazwa: string, od: string, doG: string, sala: string | null, miejsce: string | null): Punkt => ({
  t: 'wyd', rodzaj, nazwa, od, do: doG, sala, miejsce,
});
const przerwa = (od: string, doG: string) => wyd('przerwa', 'Przerwa kawowa', od, doG, null, MIEJSCE_PRZERW);
const obiad = (od: string, doG: string) => wyd('obiad', 'Obiad', od, doG, null, MIEJSCE_OBIADU);
const plakaty = () => wyd('plakaty', 'Sesja plakatowa', '17:00', '18:00', null, MIEJSCE_PRZERW);
const P = (): Punkt => ({ t: 'P', od: '09:45', do: '10:45' });
const R = (od: string, doG: string, grupa: 0 | 1): Punkt => ({ t: 'R', od, do: doG, grupa });
/** Wydarzenia towarzyszące dostają numery „Wydarzenie testowe N” w kolejności programu. */
const TOW = 'towarzyszące';

const SZABLONY: Punkt[][] = [
  [
    wyd('otwarcie', 'Otwarcie Forum', '09:00', '09:45', 'aula', null), P(), przerwa('10:45', '11:15'),
    R('11:15', '13:15', 0), obiad('13:15', '14:30'), R('14:30', '16:30', 1), przerwa('16:30', '17:00'), plakaty(),
    wyd('towarzyszace', TOW, '19:00', '21:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    R('09:00', '09:45', 0), P(), przerwa('10:45', '11:15'), R('11:15', '13:15', 1), obiad('13:15', '14:30'),
    R('14:30', '16:30', 0), przerwa('16:30', '17:00'), { t: 'L', od: '17:00', do: '18:00' },
    wyd('towarzyszace', TOW, '18:30', '20:30', null, MIEJSCE_WYDARZEN),
  ],
  [
    R('09:00', '09:45', 1), P(), przerwa('10:45', '11:15'), R('11:15', '13:15', 0), obiad('13:15', '14:30'),
    R('14:30', '16:30', 1), przerwa('16:30', '17:00'), plakaty(), wyd('wycieczka', TOW, '18:15', '21:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    R('09:00', '09:45', 0), P(), przerwa('10:45', '11:15'), R('11:15', '13:15', 1), obiad('13:15', '14:30'),
    R('14:30', '16:30', 0), przerwa('16:30', '17:00'), plakaty(), wyd('bankiet', TOW, '19:30', '21:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    R('09:00', '09:45', 1), P(), przerwa('10:45', '11:15'), R('11:15', '13:15', 0), obiad('13:15', '14:30'),
    wyd('zamkniecie', 'Zamknięcie Forum', '14:30', '15:30', 'aula', null),
  ],
];

const ABSTRAKT_Z_BLEDEM =
  'W tym abstrakcie autor nie domknął zapisu: macierz $$\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix}$$ i ułamek $\\frac{1}{2$. ' +
  'Pozostała część jest poprawna: $\\int_0^1 x^2 \\, dx = \\frac{1}{3}$ oraz $$\\sum_{k=0}^{n} \\binom{n}{k} = 2^n.$$';

/** Abstrakt: „Abstrakt testowy N.”, potem zdania ze wzorami z dziedziny i ogólne; akapity po 3 zdania. */
function abstrakt(los: Losowe, n: number, dz: S.Dziedzina, cel = los.calkowita(300, 700)): string {
  const zdania = [`Abstrakt testowy ${n}.`];
  for (const zdanie of [...los.potasuj(dz.zdania), ...los.potasuj(S.zdaniaOgolne)]) {
    if (zdania.join(' ').length >= cel) break;
    zdania.push(zdanie);
  }
  const akapity: string[] = [];
  for (let i = 0; i < zdania.length; i += 3) akapity.push(zdania.slice(i, i + 3).join(' '));
  return akapity.join('\n\n');
}

interface Szkic {
  typ: TypWystapienia;
  /** Numer „Referat testowy N” nadajemy dopiero po ułożeniu programu. */
  tytul: string;
  autorzy: Autor[];
  sesja: string | null;
  msc: string[];
  abstrakt: string;
  nagroda: string | null;
  dzien: string;
  od: string;
  do: string;
  sala: string;
  status: Wystapienie['status'];
  poprzedniaSala: string | null;
  dziedzina: S.Dziedzina;
  /** Stały identyfikator (plenarne p1–p5, laureaci l1–l4); referaty dostają w001… po ułożeniu. */
  id?: string;
}

/** Dziedziny sesji 1–11 (bez dydaktyki); sesja 12 – dydaktyka matematyki. */
const dziedzinyNaukowe = S.dziedziny.filter((d) => !d.msc.some((k) => k.startsWith('97')));
const dydaktyka = S.dziedziny.find((d) => d.msc.some((k) => k.startsWith('97'))) ?? S.dziedzinaHistoria;
const dziedzinaSesji = (numer: number) => (numer === SESJA_EDUKACYJNA ? dydaktyka : (dziedzinyNaukowe[(numer - 1) % dziedzinyNaukowe.length] ?? S.dziedzinaHistoria));
export const idSesji = (numer: number) => `sesja-testowa-${numer}`;

export function generujPublikacje(u: Ustawienia): Publikacja {
  const los = losowe(u.ziarno);
  const dni = dniForum(u.od, u.do);
  const uczelnia = () => `Uczelnia testowa ${los.calkowita(1, LICZBA_UCZELNI)}`;

  // Plan dni: wydarzenia, sloty wykładów i bloki równoległe.
  const wydarzenia: Wydarzenie[] = [];
  const slotyPlenarne: { dzien: string; od: string; do: string }[] = [];
  const slotyLaureatow: { dzien: string; od: string; do: string }[] = [];
  const bloki: { dzien: string; od: string; do: string; grupa: 0 | 1 }[] = [];
  let nrWydarzenia = 0;
  dni.forEach((dzien, i) => {
    const szablon = SZABLONY[Math.min(i, SZABLONY.length - 1)] ?? [];
    for (const p of szablon) {
      if (p.t === 'wyd') {
        const nazwa = p.nazwa === TOW ? `Wydarzenie testowe ${++nrWydarzenia}` : p.nazwa;
        wydarzenia.push({ id: '', rodzaj: p.rodzaj, nazwa, dzien, od: p.od, do: p.do, sala: p.sala, miejsce: p.miejsce });
      } else if (p.t === 'R') bloki.push({ dzien, od: p.od, do: p.do, grupa: p.grupa });
      else if (p.t === 'L') slotyLaureatow.push({ dzien, od: p.od, do: p.do });
      else slotyPlenarne.push({ dzien, od: p.od, do: p.do });
    }
  });
  wydarzenia.forEach((w, i) => (w.id = `e${String(i + 1).padStart(2, '0')}`));

  const szkice: Szkic[] = [];
  const wyklad = (typ: TypWystapienia, id: string, osoba: Osoba, tytul: string, nagroda: string | null, dzien: string, od: string, doG: string, dz: S.Dziedzina): Szkic => ({
    typ, id, tytul, autorzy: [{ ...osoba, prezentuje: true }], sesja: null, msc: [dz.msc[0] ?? '00A05'], abstrakt: '', nagroda,
    dzien, od, do: doG, sala: 'aula', status: 'planowane', poprzedniaSala: null, dziedzina: dz,
  });

  // Wykłady plenarne: Prelegent testowy 1–5, Uczelnia testowa 1–5, Temat testowy 1–5 (jak w Web-Tresci).
  slotyPlenarne.slice(0, 5).forEach((s, i) => {
    const n = i + 1;
    const dz = dziedzinyNaukowe[i] ?? S.dziedzinaHistoria;
    szkice.push(wyklad('plenarny', `p${n}`, { imie: 'Prelegent', nazwisko: `testowy ${n}`, afiliacja: `Uczelnia testowa ${n}` }, `Temat testowy ${n}`, null, s.dzien, s.od, s.do, dz));
  });

  // Wykłady laureatów: we wtorek od 17:00, po 15 minut, Laureat testowy 1–4.
  const slotL = slotyLaureatow[0];
  if (slotL) {
    LAUREACI.forEach((l, i) => {
      const od = naMinuty(slotL.od) + i * MINUTY_LAUREATA;
      const dz = dziedzinyNaukowe[(i + 5) % dziedzinyNaukowe.length] ?? S.dziedzinaHistoria;
      szkice.push(
        wyklad('laureata', `l${i + 1}`, { imie: 'Laureat', nazwisko: `testowy ${i + 1}`, afiliacja: l.uczelnia }, l.temat, l.nagroda, slotL.dzien, naGodzine(od), naGodzine(od + MINUTY_LAUREATA), dz),
      );
    });
  }

  // Sesje tematyczne: grupa 0 (sesje 1–6) i grupa 1 (sesje 7–12), sesja k w sali k (k = 1…6).
  const sesje: Sesja[] = [];
  const referatySesji = new Map<number, Szkic[]>();
  let nrOrganizatora = 0;
  for (let numer = 1; numer <= LICZBA_SESJI; numer++) {
    const grupa = numer <= 6 ? 0 : 1;
    const sala = `sala-${((numer - 1) % 6) + 1}`;
    const dz = dziedzinaSesji(numer);
    const id = idSesji(numer);
    const blokiGrupy = bloki.filter((b) => b.grupa === grupa);
    const lista: Szkic[] = [];
    blokiGrupy.forEach((b, k) => {
      const miejsc = Math.floor((naMinuty(b.do) - naMinuty(b.od)) / MINUTY_REFERATU);
      // Ostatni blok sesji bywa niepełny.
      const n = k === blokiGrupy.length - 1 && miejsc > 3 ? los.calkowita(3, miejsc) : miejsc;
      for (let q = 0; q < n; q++) {
        const od = naMinuty(b.od) + q * MINUTY_REFERATU;
        lista.push({
          typ: 'referat', tytul: '', autorzy: [], sesja: id, msc: [los.wybierz(dz.msc)], abstrakt: '', nagroda: null,
          dzien: b.dzien, od: naGodzine(od), do: naGodzine(od + MINUTY_REFERATU), sala, status: 'planowane', poprzedniaSala: null, dziedzina: dz,
        });
      }
    });
    referatySesji.set(numer, lista);
    szkice.push(...lista);
    const organizatorzy = Array.from({ length: numer % 5 === 0 ? 3 : 2 }, () => ({
      imie: 'Organizator',
      nazwisko: `testowy ${++nrOrganizatora}`,
      afiliacja: uczelnia(),
    }));
    sesje.push({
      id,
      tytul: `Sesja testowa ${numer}`,
      skrot: `Sesja testowa ${numer}`,
      opis:
        numer === SESJA_EDUKACYJNA
          ? `Opis sesji testowej ${numer} – sesji edukacyjnej, otwartej także dla nauczycieli. Tu organizatorzy opiszą zakres sesji i to, kogo zapraszają.`
          : `Opis sesji testowej ${numer}. Tu organizatorzy opiszą zakres sesji i to, kogo zapraszają.`,
      msc: dz.msc,
      organizatorzy,
    });
  }

  // Kolejność programu: dzień, godzina, sala. Numery referatów, prelegentów i współautorów rosną w tej kolejności.
  const kolejnoscSal = new Map(sale.map((s, i) => [s.id, i]));
  const posortowane = [...szkice].sort(
    (a, b) =>
      a.dzien.localeCompare(b.dzien) ||
      naMinuty(a.od) - naMinuty(b.od) ||
      (kolejnoscSal.get(a.sala) ?? 0) - (kolejnoscSal.get(b.sala) ?? 0),
  );
  let nrReferatu = 0;
  let nrPrelegenta = 5;
  let nrWspolautora = 0;
  let nrAbstraktuWykladu = 0;
  const numerReferatu = new Map<Szkic, number>();
  for (const sz of posortowane) {
    if (sz.typ === 'plenarny' || sz.typ === 'laureata') {
      sz.abstrakt = abstrakt(los, ++nrAbstraktuWykladu, sz.dziedzina).replace(/^Abstrakt testowy \d+\./, `Streszczenie testowe ${nrAbstraktuWykladu}.`);
      continue;
    }
    const n = ++nrReferatu;
    numerReferatu.set(sz, n);
    sz.tytul = `Referat testowy ${n}`;
    const r = los();
    const ileWspolautorow = r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3;
    const lista: Autor[] = Array.from({ length: ileWspolautorow }, () => ({
      imie: 'Współautor',
      nazwisko: `testowy ${++nrWspolautora}`,
      afiliacja: uczelnia(),
      prezentuje: false,
    }));
    lista.splice(los.calkowita(0, lista.length), 0, { imie: 'Prelegent', nazwisko: `testowy ${++nrPrelegenta}`, afiliacja: uczelnia(), prezentuje: true });
    sz.autorzy = lista;
    sz.abstrakt = abstrakt(los, n, sz.dziedzina);
  }

  // Przypadki brzegowe (w sesjach 1–7, żeby łatwo je znaleźć na stronie).
  const wSesji = (s: number, w: number): Szkic => {
    const sz = referatySesji.get(s)?.[w];
    if (!sz) throw new Error(`Brak referatu ${w} w sesji ${s}`);
    return sz;
  };
  const dlugi = wSesji(1, 1);
  dlugi.tytul += S.DLUGI_TYTUL_DOPISEK;
  const zBledem = wSesji(2, 0);
  zBledem.abstrakt = `Abstrakt testowy ${numerReferatu.get(zBledem)}. ${ABSTRAKT_Z_BLEDEM}`;
  const dlugieNazwisko = wSesji(3, 0);
  for (const a of dlugieNazwisko.autorzy) {
    if (a.prezentuje) {
      a.nazwisko += S.DLUGIE_NAZWISKO_DOPISEK;
      a.afiliacja += S.DLUGA_AFILIACJA_DOPISEK;
    }
  }
  const szesciu = wSesji(4, 0);
  const prezenter = szesciu.autorzy.find((a) => a.prezentuje);
  if (prezenter) {
    szesciu.autorzy = [
      prezenter,
      ...Array.from({ length: 5 }, (_, k) => ({ imie: 'Współautor', nazwisko: `testowy ${++nrWspolautora}`, afiliacja: `Uczelnia testowa ${k + 2}`, prezentuje: false })),
    ];
    prezenter.afiliacja = 'Uczelnia testowa 1';
  }
  wSesji(5, 2).status = 'odwolane';
  const dlugiAbstrakt = wSesji(6, 0);
  dlugiAbstrakt.abstrakt = abstrakt(los, numerReferatu.get(dlugiAbstrakt) ?? 0, dlugiAbstrakt.dziedzina, 1400);
  // Przeniesienie: w blokach równoległych wolna jest tylko aula.
  const przeniesione = wSesji(7, 2);
  przeniesione.poprzedniaSala = przeniesione.sala;
  przeniesione.sala = 'aula';

  // Identyfikatory: plenarne p1–p5, laureaci l1–l4, referaty w001… w kolejności programu.
  let nr = 0;
  const wystapienia: Wystapienie[] = posortowane.map((sz) => {
    const { dziedzina: _, id, ...reszta } = sz;
    return { id: id ?? `w${String(++nr).padStart(3, '0')}`, ...reszta };
  });

  // Publiczna lista uczestników (testowa): osoby, które wysłały zgłoszenie i zgodziły się na listę.
  const uczestnicy: Osoba[] = Array.from({ length: LICZBA_UCZESTNIKOW }, (_, i) => ({
    imie: 'Uczestnik',
    nazwisko: `testowy ${i + 1}`,
    afiliacja: `Uczelnia testowa ${(((i + 1) * 5) % 8) + 1}`,
  }));

  return {
    wersja: 1,
    wygenerowano: WYGENEROWANO,
    testowe: true,
    strefaCzasowa: 'Europe/Warsaw',
    dni,
    sale,
    sesje,
    wystapienia,
    wydarzenia,
    uczestnicy,
  };
}

/** Identyfikatory wystąpień z przypadkami brzegowymi (do testów dostępności i raportu). */
export function przypadkiBrzegowe(p: Publikacja): Record<string, string | undefined> {
  return {
    bladLatex: p.wystapienia.find((w) => w.abstrakt.includes('\\end{bmatrix}'))?.id,
    dlugiTytul: p.wystapienia.find((w) => w.tytul.includes(S.DLUGI_TYTUL_DOPISEK))?.id,
    szesciuAutorow: p.wystapienia.find((w) => w.autorzy.length === 6)?.id,
    dlugieNazwisko: p.wystapienia.find((w) => w.autorzy.some((a) => a.nazwisko.endsWith(S.DLUGIE_NAZWISKO_DOPISEK)))?.id,
    odwolane: p.wystapienia.find((w) => w.status === 'odwolane')?.id,
    przeniesione: p.wystapienia.find((w) => w.poprzedniaSala !== null)?.id,
    sesjaEdukacyjna: p.sesje.find((s) => s.msc.some((k) => k.startsWith('97')))?.id,
  };
}
