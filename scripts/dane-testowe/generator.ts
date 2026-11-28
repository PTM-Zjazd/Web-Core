/**
 * Generator danych testowych w kształcie migawki „Publikacja” (src/data/publikacja.ts).
 *
 * Deterministyczny: to samo ziarno i te same daty dają zawsze identyczny wynik.
 * Wynik nie trafia do repozytorium (zasada: żadnych danych uczestników, także testowych) –
 * strona liczy go przy każdym buildzie, a `npm run dane-testowe` zapisuje go do dane/testowe/ do podglądu.
 *
 * Nazwy wprost testowe: Prelegent testowy N (zaproszeni 1–8, dalej bez powtórzeń), Uczelnia testowa N,
 * Temat testowy N, Sesja testowa 1–14, Organizator testowy N, Referat testowy N, Współautor testowy N,
 * Abstrakt testowy N (z prawdziwymi wzorami LaTeX), Wydarzenie testowe N.
 *
 * Skala: 5 dni, aula i 6 sal, 8 wykładów plenarnych, 14 sesji tematycznych – każda w jednej sali przez
 * kilka bloków po 2 godziny (6 referatów po 20 minut) – i 2 bloki referatów zgłoszonych spoza sesji.
 *
 * Przypadki brzegowe: bardzo długi tytuł, nazwisko i afiliacja, 6 współautorów z różnych uczelni,
 * referat odwołany, referat przeniesiony do innej sali, sesja z jednym referatem, abstrakt z błędem LaTeX.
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
const LICZBA_PLENARNYCH = 8;
const LICZBA_UCZELNI = 20;
const MIEJSCE_PRZERW = 'Hol główny';
const MIEJSCE_OBIADU = 'Stołówka (miejsce testowe)';
const MIEJSCE_WYDARZEN = 'miejsce testowe';

const sale: Sala[] = [
  { id: 'aula', nazwa: 'Aula główna', opis: 'parter' },
  { id: 'sala-1', nazwa: 'Sala 1', opis: 'parter' },
  { id: 'sala-2', nazwa: 'Sala 2', opis: 'parter' },
  { id: 'sala-3', nazwa: 'Sala 3', opis: '1. piętro' },
  { id: 'sala-4', nazwa: 'Sala 4', opis: '1. piętro' },
  { id: 'sala-5', nazwa: 'Sala 5', opis: '2. piętro' },
  { id: 'sala-6', nazwa: 'Sala 6', opis: '2. piętro' },
];

/**
 * Sesje w salach: [sala, liczba bloków] w kolejności. Sesja zajmuje kolejne bloki w swojej sali.
 * Każda sala ma 8 bloków w tygodniu; w sali 6 ostatnie 2 bloki to referaty zgłoszone spoza sesji.
 */
const ROZKLAD_SAL: { sala: string; sesje: number[] }[] = [
  { sala: 'sala-1', sesje: [6, 2] },
  { sala: 'sala-2', sesje: [5, 3] },
  { sala: 'sala-3', sesje: [5, 3] },
  { sala: 'sala-4', sesje: [4, 4] },
  { sala: 'sala-5', sesje: [3, 3, 2] },
  { sala: 'sala-6', sesje: [3, 2, 1] },
];
/** Numery sesji w kolejności z ROZKLAD_SAL: rano w poniedziałek startują sesje 1–6. */
const NUMERY_SESJI = [
  [1, 11],
  [2, 7],
  [3, 8],
  [4, 9],
  [5, 10, 12],
  [6, 13, 14],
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

// Szablony dni: wydarzenia, wykłady plenarne (P) i bloki równoległe (R). Oś programu: 9:00–21:00.
type Punkt =
  | { t: 'wyd'; rodzaj: RodzajWydarzenia; nazwa: string; od: string; do: string; sala: string | null; miejsce: string | null }
  | { t: 'P' | 'R'; od: string; do: string };

const wyd = (rodzaj: RodzajWydarzenia, nazwa: string, od: string, doG: string, sala: string | null, miejsce: string | null): Punkt => ({
  t: 'wyd', rodzaj, nazwa, od, do: doG, sala, miejsce,
});
const przerwa = (od: string, doG: string) => wyd('przerwa', 'Przerwa kawowa', od, doG, null, MIEJSCE_PRZERW);
const obiad = (od: string, doG: string) => wyd('obiad', 'Obiad', od, doG, null, MIEJSCE_OBIADU);
const P = (od: string, doG: string): Punkt => ({ t: 'P', od, do: doG });
const R = (od: string, doG: string): Punkt => ({ t: 'R', od, do: doG });
/** Wydarzenia towarzyszące dostają numery „Wydarzenie testowe N” w kolejności programu. */
const TOW = 'towarzyszące';

const SZABLONY: Punkt[][] = [
  [
    wyd('otwarcie', 'Otwarcie Forum', '09:00', '09:45', 'aula', null), P('09:45', '10:45'), przerwa('10:45', '11:15'),
    R('11:15', '13:15'), obiad('13:15', '14:30'), R('14:30', '16:30'), przerwa('16:30', '17:00'),
    wyd('towarzyszace', TOW, '19:00', '21:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    P('09:00', '10:00'), przerwa('10:00', '10:30'), R('10:30', '12:30'), obiad('12:30', '14:00'), R('14:00', '16:00'),
    przerwa('16:00', '16:30'), P('16:30', '17:30'), wyd('towarzyszace', TOW, '18:00', '20:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    P('09:00', '10:00'), przerwa('10:00', '10:30'), R('10:30', '12:30'), obiad('12:30', '14:00'),
    wyd('wycieczka', TOW, '14:30', '18:30', null, MIEJSCE_WYDARZEN),
  ],
  [
    P('09:00', '10:00'), przerwa('10:00', '10:30'), R('10:30', '12:30'), obiad('12:30', '14:00'), R('14:00', '16:00'),
    przerwa('16:00', '16:30'), P('16:30', '17:30'), wyd('bankiet', TOW, '19:30', '21:00', null, MIEJSCE_WYDARZEN),
  ],
  [
    P('09:00', '10:00'), przerwa('10:00', '10:30'), R('10:30', '12:30'), obiad('12:30', '13:30'), P('13:30', '14:30'),
    wyd('zamkniecie', 'Zamknięcie Forum', '14:30', '15:00', 'aula', null),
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
}

export function generujPublikacje(u: Ustawienia): Publikacja {
  const los = losowe(u.ziarno);
  const dni = dniForum(u.od, u.do);
  const uczelnia = () => `Uczelnia testowa ${los.calkowita(1, LICZBA_UCZELNI)}`;
  const dziedzinaSesji = (i: number) => (i === 13 ? S.dziedzinaHistoria : (S.dziedziny[i % S.dziedziny.length] ?? S.dziedzinaHistoria));

  // Plan dni: wydarzenia, sloty plenarne i bloki równoległe.
  const wydarzenia: Wydarzenie[] = [];
  const slotyPlenarne: { dzien: string; od: string; do: string }[] = [];
  const bloki: { dzien: string; od: string; do: string }[] = [];
  let nrWydarzenia = 0;
  dni.forEach((dzien, i) => {
    const szablon = SZABLONY[Math.min(i, SZABLONY.length - 1)] ?? [];
    for (const p of szablon) {
      if (p.t === 'wyd') {
        const nazwa = p.nazwa === TOW ? `Wydarzenie testowe ${++nrWydarzenia}` : p.nazwa;
        wydarzenia.push({ id: '', rodzaj: p.rodzaj, nazwa, dzien, od: p.od, do: p.do, sala: p.sala, miejsce: p.miejsce });
      } else if (p.t === 'R') bloki.push({ dzien, od: p.od, do: p.do });
      else slotyPlenarne.push({ dzien, od: p.od, do: p.do });
    }
  });
  wydarzenia.forEach((w, i) => (w.id = `e${String(i + 1).padStart(2, '0')}`));

  const szkice: Szkic[] = [];

  // Wykłady plenarne: Prelegent testowy 1–8, Uczelnia testowa 1–8, Temat testowy 1–8 (jak w Web-Tresci).
  const plenarneId = new Map<Szkic, string>();
  slotyPlenarne.slice(0, LICZBA_PLENARNYCH).forEach((s, i) => {
    const n = i + 1;
    const dz = S.dziedziny[i % S.dziedziny.length] ?? S.dziedzinaHistoria;
    const szkic: Szkic = {
      typ: 'plenarny',
      tytul: `Temat testowy ${n}`,
      autorzy: [{ imie: 'Prelegent', nazwisko: `testowy ${n}`, afiliacja: `Uczelnia testowa ${n}`, prezentuje: true }],
      sesja: null,
      msc: [...dz.msc],
      abstrakt: '',
      nagroda: null,
      dzien: s.dzien,
      od: s.od,
      do: s.do,
      sala: 'aula',
      status: 'planowane',
      poprzedniaSala: null,
      dziedzina: dz,
    };
    szkice.push(szkic);
    plenarneId.set(szkic, `p${n}`);
  });

  // Sesje tematyczne: każda w jednej sali przez kolejne bloki.
  const sesje: Sesja[] = [];
  const referatySesji = new Map<number, Szkic[]>();
  let nrOrganizatora = 0;
  const referaty = (n: number, blok: number, sala: string, sesja: string | null, dz: S.Dziedzina, typ: TypWystapienia): Szkic[] => {
    const b = bloki[blok];
    if (!b) throw new Error(`Brak bloku ${blok}`);
    return Array.from({ length: n }, (_, k) => {
      const od = naMinuty(b.od) + k * MINUTY_REFERATU;
      return {
        typ,
        tytul: '',
        autorzy: [],
        sesja,
        msc: [los.wybierz(dz.msc)],
        abstrakt: '',
        nagroda: null,
        dzien: b.dzien,
        od: naGodzine(od),
        do: naGodzine(od + MINUTY_REFERATU),
        sala,
        status: 'planowane',
        poprzedniaSala: null,
        dziedzina: dz,
      };
    });
  };
  const naBlok = (blok: number) => (naMinuty(bloki[blok]?.do ?? '00:00') - naMinuty(bloki[blok]?.od ?? '00:00')) / MINUTY_REFERATU;

  ROZKLAD_SAL.forEach(({ sala, sesje: dlugosci }, r) => {
    let blok = 0;
    dlugosci.forEach((ileBlokow, j) => {
      const numer = NUMERY_SESJI[r]?.[j];
      if (!numer) throw new Error('Brak numeru sesji');
      const id = `s${String(numer).padStart(2, '0')}`;
      const dz = dziedzinaSesji(numer - 1);
      const lista: Szkic[] = [];
      for (let k = 0; k < ileBlokow; k++, blok++) {
        const ostatni = k === ileBlokow - 1;
        // Ostatni blok sesji bywa niepełny; sesja 14 to przypadek brzegowy z jednym referatem.
        const n = numer === 14 ? 1 : ostatni ? los.calkowita(3, naBlok(blok)) : naBlok(blok);
        lista.push(...referaty(n, blok, sala, id, dz, 'referat'));
      }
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
        opis: `Opis sesji testowej ${numer}. Tu organizatorzy opiszą zakres sesji i to, kogo zapraszają.`,
        msc: dz.msc,
        organizatorzy,
      });
    });
    // Wolne bloki sali: referaty zgłoszone spoza sesji.
    for (; blok < bloki.length; blok++) {
      const dz = S.dziedziny[(blok + r) % S.dziedziny.length] ?? S.dziedzinaHistoria;
      szkice.push(...referaty(naBlok(blok), blok, sala, null, dz, 'zgloszony'));
    }
  });
  sesje.sort((a, b) => a.id.localeCompare(b.id));

  // Kolejność programu: dzień, godzina, sala. Numery referatów, prelegentów i współautorów rosną w tej kolejności.
  const kolejnoscSal = new Map(sale.map((s, i) => [s.id, i]));
  const posortowane = [...szkice].sort(
    (a, b) =>
      a.dzien.localeCompare(b.dzien) ||
      naMinuty(a.od) - naMinuty(b.od) ||
      (kolejnoscSal.get(a.sala) ?? 0) - (kolejnoscSal.get(b.sala) ?? 0),
  );
  let nrReferatu = 0;
  let nrPrelegenta = LICZBA_PLENARNYCH;
  let nrWspolautora = 0;
  const numerReferatu = new Map<Szkic, number>();
  for (const sz of posortowane) {
    if (sz.typ === 'plenarny') {
      sz.abstrakt = abstrakt(los, Number(plenarneId.get(sz)?.slice(1)), sz.dziedzina);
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
  const przeniesione = wSesji(7, 1);
  przeniesione.poprzedniaSala = przeniesione.sala;
  przeniesione.sala = 'aula';

  // Identyfikatory: plenarne p1–p8, pozostałe w001… w kolejności programu.
  let nr = 0;
  const wystapienia: Wystapienie[] = posortowane.map((sz) => {
    const { dziedzina: _, ...reszta } = sz;
    return { id: plenarneId.get(sz) ?? `w${String(++nr).padStart(3, '0')}`, ...reszta };
  });

  // Publiczna lista uczestników (na później): prelegenci, współautorzy i organizatorzy.
  const uczestnicy = new Map<string, Osoba>();
  for (const w of wystapienia) for (const a of w.autorzy) uczestnicy.set(`${a.imie} ${a.nazwisko}`, { imie: a.imie, nazwisko: a.nazwisko, afiliacja: a.afiliacja });
  for (const s of sesje) for (const o of s.organizatorzy) uczestnicy.set(`${o.imie} ${o.nazwisko}`, o);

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
    uczestnicy: [...uczestnicy.values()],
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
    sesjaJednoWystapienie: p.sesje.find((s) => p.wystapienia.filter((w) => w.sesja === s.id).length === 1)?.id,
  };
}

