/**
 * Generator danych testowych w kształcie migawki „Publikacja” (src/data/publikacja.ts).
 *
 * Deterministyczny: to samo ziarno i te same daty dają zawsze identyczny wynik.
 * Wynik nie trafia do repozytorium (zasada: żadnych danych uczestników, także testowych) –
 * strona liczy go przy każdym buildzie, a `npm run dane-testowe` zapisuje go do dane/testowe/ do podglądu.
 *
 * Skala jak na prawdziwym Forum: 5 dni, 6 sal, 14 sesji tematycznych (4–10 wystąpień po 20 minut),
 * 20 wystąpień zgłoszonych spoza sesji, 8 wykładów plenarnych, 3 wykłady laureatów, przerwy, obiady,
 * bankiet, wycieczka, otwarcie i zamknięcie, 250 uczestników (ok. 70% ze zgodą na publiczną listę).
 *
 * Przypadki brzegowe: bardzo długi tytuł i nazwisko, 6 współautorów z różnych uczelni, wystąpienie
 * odwołane, wystąpienie przeniesione do innej sali, sesja z jednym wystąpieniem, abstrakt z błędem LaTeX.
 */
import { losowe, type Losowe } from '../../src/lib/losowe.ts';
import { liczba } from '../../src/lib/odmiana.ts';
import type {
  Autor,
  Osoba,
  Publikacja,
  RodzajWydarzenia,
  Sala,
  Sesja,
  TypWystapienia,
  Wydarzenie,
  Wystapienie,
} from '../../src/data/publikacja.ts';
import * as S from './slowniki.ts';

export interface Ustawienia {
  ziarno: number;
  /** Pierwszy i ostatni dzień Forum (RRRR-MM-DD). */
  od: string;
  do: string;
}

/** Stała chwila „wygenerowania”, żeby wynik był powtarzalny. */
const WYGENEROWANO = '2026-11-28T12:00:00+01:00';
const LICZBA_UCZESTNIKOW = 250;
const UDZIAL_ZGOD = 0.7;
const LICZBY_WYSTAPIEN_W_SESJACH = [10, 4, 7, 9, 5, 6, 8, 5, 6, 4, 7, 5, 9, 6];
/** Blok równoległy trwa 100 minut: 5 wystąpień po 20 minut. Tyle też ma grupa zgłoszonych. */
const WYSTAPIEN_W_BLOKU = 5;
const MINUTY_WYSTAPIENIA = 20;
const MIEJSCE_PRZERW = 'Hol główny';
const MIEJSCE_OBIADU = 'Stołówka (miejsce testowe)';

const sale: Sala[] = [
  { id: 'aula', nazwa: 'Aula', opis: 'parter' },
  { id: 'sala-101', nazwa: 'Sala 101', opis: 'parter' },
  { id: 'sala-102', nazwa: 'Sala 102', opis: 'parter' },
  { id: 'sala-103', nazwa: 'Sala 103', opis: '1. piętro' },
  { id: 'sala-201', nazwa: 'Sala 201', opis: '2. piętro' },
  { id: 'sala-202', nazwa: 'Sala 202', opis: '2. piętro' },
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

// Szablony dni: wydarzenia, wykłady plenarne (P), wykłady laureatów (L) i bloki równoległe (R).
type Punkt =
  | { t: 'wyd'; rodzaj: RodzajWydarzenia; nazwa: string; od: string; do: string; sala: string | null; miejsce: string | null }
  | { t: 'P' | 'L' | 'R'; od: string; do: string };

const przerwa = (od: string, doG: string): Punkt => ({ t: 'wyd', rodzaj: 'przerwa', nazwa: 'Przerwa kawowa', od, do: doG, sala: null, miejsce: MIEJSCE_PRZERW });
const obiad = (od: string, doG: string): Punkt => ({ t: 'wyd', rodzaj: 'obiad', nazwa: 'Przerwa obiadowa', od, do: doG, sala: null, miejsce: MIEJSCE_OBIADU });
const punkt = (t: 'P' | 'L' | 'R', od: string, doG: string): Punkt => ({ t, od, do: doG });

const szablonPierwszy: Punkt[] = [
  { t: 'wyd', rodzaj: 'otwarcie', nazwa: 'Otwarcie 11. Forum Matematyków Polskich', od: '09:00', do: '09:30', sala: 'aula', miejsce: null },
  punkt('P', '09:30', '10:30'), przerwa('10:30', '11:00'), punkt('R', '11:00', '12:40'), obiad('12:40', '14:00'),
  punkt('P', '14:00', '15:00'), przerwa('15:00', '15:30'), punkt('R', '15:30', '17:10'),
  { t: 'wyd', rodzaj: 'towarzyszace', nazwa: 'Spotkanie powitalne', od: '18:30', do: '20:00', sala: null, miejsce: '[miejsce spotkania]' },
];
const szablonyKolejne: Punkt[][] = [
  [
    punkt('P', '09:00', '10:00'), przerwa('10:00', '10:30'), punkt('R', '10:30', '12:10'), obiad('12:10', '13:30'),
    punkt('L', '13:30', '14:20'), punkt('L', '14:20', '15:10'), przerwa('15:10', '15:40'), punkt('R', '15:40', '17:20'),
    { t: 'wyd', rodzaj: 'towarzyszace', nazwa: 'Spacer po Głównym Mieście (trasa testowa)', od: '18:00', do: '19:30', sala: null, miejsce: 'zbiórka przed budynkiem obrad' },
  ],
  [
    punkt('P', '09:00', '10:00'), przerwa('10:00', '10:30'), punkt('R', '10:30', '12:10'), obiad('12:10', '13:30'),
    { t: 'wyd', rodzaj: 'wycieczka', nazwa: 'Wycieczka (trasa testowa)', od: '14:00', do: '19:00', sala: null, miejsce: 'zbiórka przed budynkiem obrad' },
  ],
  [
    punkt('P', '09:00', '10:00'), przerwa('10:00', '10:30'), punkt('R', '10:30', '12:10'), obiad('12:10', '13:30'),
    punkt('L', '13:30', '14:20'), punkt('P', '14:20', '15:20'), przerwa('15:20', '15:50'), punkt('R', '15:50', '17:30'),
    { t: 'wyd', rodzaj: 'bankiet', nazwa: 'Bankiet', od: '19:00', do: '23:00', sala: null, miejsce: '[miejsce bankietu]' },
  ],
];
const szablonOstatni: Punkt[] = [
  punkt('P', '09:00', '10:00'), przerwa('10:00', '10:30'), punkt('R', '10:30', '12:10'), obiad('12:10', '13:30'),
  punkt('P', '13:30', '14:30'),
  { t: 'wyd', rodzaj: 'zamkniecie', nazwa: 'Zamknięcie Forum', od: '14:30', do: '15:00', sala: 'aula', miejsce: null },
];

function szablonDnia(i: number, liczbaDni: number): Punkt[] {
  if (i === 0) return szablonPierwszy;
  if (i === liczbaDni - 1) return szablonOstatni;
  return szablonyKolejne[(i - 1) % szablonyKolejne.length] ?? szablonOstatni;
}

class Ludzie {
  private uzyte = new Set<string>();
  private los: Losowe;
  constructor(los: Losowe) {
    this.los = los;
  }

  zarezerwuj(o: Osoba): Osoba {
    this.uzyte.add(`${o.imie} ${o.nazwisko}`);
    return o;
  }

  afiliacja(): string {
    return this.los() < 0.82 ? this.los.wybierz(S.uczelniePolskie) : this.los.wybierz(S.uczelnieZagraniczne);
  }

  nowa(afiliacja?: string): Osoba {
    for (;;) {
      const kobieta = this.los() < 0.5;
      const imie = this.los.wybierz(kobieta ? S.imionaKobiet : S.imionaMezczyzn);
      const [m, k] = this.los.wybierz(S.nazwiska);
      const osoba = { imie, nazwisko: kobieta ? k : m, afiliacja: afiliacja ?? this.afiliacja() };
      if (!this.uzyte.has(`${osoba.imie} ${osoba.nazwisko}`)) return this.zarezerwuj(osoba);
    }
  }
}

/** Abstrakt 400–1500 znaków: najpierw zdania z dziedziny (wzory), potem ogólne; akapity po 3 zdania. */
function abstrakt(los: Losowe, dz: S.Dziedzina, cel = los.calkowita(420, 1350)): string {
  const sklej = (zdania: string[]) => {
    const akapity: string[] = [];
    for (let i = 0; i < zdania.length; i += 3) akapity.push(zdania.slice(i, i + 3).join(' '));
    return akapity.join('\n\n');
  };
  const wybrane: string[] = [];
  for (const zdanie of [...los.potasuj(dz.zdania), ...los.potasuj(S.zdaniaOgolne)]) {
    if (sklej(wybrane).length >= cel) break;
    wybrane.push(zdanie);
  }
  while (sklej(wybrane).length > 1500) wybrane.pop();
  return sklej(wybrane);
}

const ABSTRAKT_Z_BLEDEM =
  'Rozważamy macierz $$\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix}$$ oraz ułamek $\\frac{1}{2$, ' +
  'w których autor nie domknął zapisu. Pozostała część abstraktu jest poprawna: ' +
  '$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$ oraz $$\\sum_{k=0}^{n} \\binom{n}{k} = 2^n.$$';

interface Szkic {
  typ: TypWystapienia;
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
}

export function generujPublikacje(u: Ustawienia): Publikacja {
  const los = losowe(u.ziarno);
  const ludzie = new Ludzie(los);
  const dni = dniForum(u.od, u.do);

  // Uczestnicy: najpierw prelegenci plenarni, laureaci i osoba o bardzo długim nazwisku (wszyscy ze zgodą).
  const uczestnicy: { osoba: Osoba; zgoda: boolean }[] = [];
  for (const p of [...S.plenarne, ...S.laureaci]) {
    uczestnicy.push({ osoba: ludzie.zarezerwuj({ imie: p.imie, nazwisko: p.nazwisko, afiliacja: p.afiliacja }), zgoda: true });
  }
  const dlugie = ludzie.zarezerwuj({ ...S.DLUGIE_NAZWISKO, afiliacja: S.DLUGA_AFILIACJA });
  uczestnicy.push({ osoba: dlugie, zgoda: true });
  while (uczestnicy.length < LICZBA_UCZESTNIKOW) uczestnicy.push({ osoba: ludzie.nowa(), zgoda: los() < UDZIAL_ZGOD });

  const kandydaci = los.potasuj(uczestnicy.slice(S.plenarne.length + S.laureaci.length + 1).map((x) => x.osoba));
  let nastepny = 0;
  const prelegent = (): Osoba => {
    const o = kandydaci[nastepny++ % kandydaci.length];
    if (!o) throw new Error('Brak kandydatów na prelegentów');
    return o;
  };
  const autorzy = (prezenter: Osoba, wspolautorzy: Osoba[]): Autor[] => {
    const lista: Autor[] = wspolautorzy.map((o) => ({ ...o, prezentuje: false }));
    lista.splice(los.calkowita(0, lista.length), 0, { ...prezenter, prezentuje: true });
    return lista;
  };
  const wspolautorzy = (): Osoba[] => {
    const r = los();
    const ile = r < 0.4 ? 0 : r < 0.7 ? 1 : r < 0.9 ? 2 : 3;
    return Array.from({ length: ile }, () => ludzie.nowa());
  };

  // Plan dni: wydarzenia, sloty plenarne i bloki równoległe.
  const wydarzenia: Wydarzenie[] = [];
  const slotyPlenarne: { t: 'P' | 'L'; dzien: string; od: string; do: string }[] = [];
  const bloki: { dzien: string; od: string; do: string }[] = [];
  dni.forEach((dzien, i) => {
    for (const p of szablonDnia(i, dni.length)) {
      if (p.t === 'wyd') {
        wydarzenia.push({ id: '', rodzaj: p.rodzaj, nazwa: p.nazwa, dzien, od: p.od, do: p.do, sala: p.sala, miejsce: p.miejsce });
      } else if (p.t === 'R') bloki.push({ dzien, od: p.od, do: p.do });
      else slotyPlenarne.push({ t: p.t, dzien, od: p.od, do: p.do });
    }
  });
  wydarzenia.forEach((w, i) => (w.id = `e${String(i + 1).padStart(2, '0')}`));

  const szkice: Szkic[] = [];

  // Wykłady plenarne i laureatów w kolejności slotów.
  let iP = 0;
  let iL = 0;
  const plenarneId = new Map<Szkic, string>();
  for (const s of slotyPlenarne) {
    const dane = s.t === 'P' ? S.plenarne[iP++] : S.laureaci[iL++];
    if (!dane) continue;
    const osoba = { imie: dane.imie, nazwisko: dane.nazwisko, afiliacja: dane.afiliacja };
    const szkic: Szkic = {
      typ: s.t === 'P' ? 'plenarny' : 'laureata',
      tytul: dane.tytul,
      autorzy: autorzy(osoba, []),
      sesja: null,
      msc: [...dane.msc],
      abstrakt: abstrakt(los, S.dziedziny[(iP + iL) % S.dziedziny.length] ?? S.dziedzinaHistoria),
      nagroda: 'nagroda' in dane ? dane.nagroda : null,
      dzien: s.dzien,
      od: s.od,
      do: s.do,
      sala: 'aula',
      status: 'planowane',
      poprzedniaSala: null,
    };
    szkice.push(szkic);
    plenarneId.set(szkic, s.t === 'P' ? `p${iP}` : `l${iL}`);
  }

  // Rozkład bloków: komórka (blok, sala) jest zajęta przez jedną sesję lub grupę zgłoszonych.
  const zajete = new Set<string>();
  const klucz = (b: number, sala: string) => `${b}|${sala}`;
  const znajdzMiejsce = (ileBlokow: number, start: number, przesuniecieSal: number): { blok: number; sala: string } => {
    const kolejnosc = sale.map((_, i) => sale[(i + przesuniecieSal) % sale.length]?.id ?? 'aula');
    for (let k = 0; k < bloki.length; k++) {
      const b = (start + k) % bloki.length;
      const ostatni = bloki[b + ileBlokow - 1];
      if (!ostatni || ostatni.dzien !== bloki[b]?.dzien) continue;
      for (const sala of kolejnosc) {
        const wolne = Array.from({ length: ileBlokow }, (_, j) => !zajete.has(klucz(b + j, sala))).every(Boolean);
        if (wolne) {
          for (let j = 0; j < ileBlokow; j++) zajete.add(klucz(b + j, sala));
          return { blok: b, sala };
        }
      }
    }
    throw new Error('Za mało miejsca w blokach równoległych');
  };

  const uzyteTytuly = new Set<string>();
  const tytulZ = (dz: S.Dziedzina): string => {
    const pary = los.potasuj(dz.tematy.flatMap((t) => dz.konteksty.map((k) => `${t} ${k}`)));
    const tytul = pary.find((p) => !uzyteTytuly.has(p)) ?? `${dz.tematy[0]} – część ${uzyteTytuly.size}`;
    uzyteTytuly.add(tytul);
    return tytul;
  };

  const rozplanuj = (n: number, start: number, przesuniecie: number, utworz: (dzien: string, od: string, sala: string) => Szkic) => {
    const ileBlokow = Math.ceil(n / WYSTAPIEN_W_BLOKU);
    const { blok, sala } = znajdzMiejsce(ileBlokow, start, przesuniecie);
    const naBlok = Math.ceil(n / ileBlokow);
    const wynik: Szkic[] = [];
    for (let i = 0; i < n; i++) {
      const b = bloki[blok + Math.floor(i / naBlok)];
      if (!b) throw new Error('Brak bloku');
      const od = naMinuty(b.od) + (i % naBlok) * MINUTY_WYSTAPIENIA;
      wynik.push(utworz(b.dzien, naGodzine(od), sala));
    }
    return wynik;
  };

  // Sesje tematyczne (14) i sesja z jednym wystąpieniem.
  const sesje: Sesja[] = [];
  const wystapieniaSesji: Szkic[][] = [];
  const dziedzinySesji = [...S.dziedziny, S.dziedzinaHistoria];
  dziedzinySesji.forEach((dz, i) => {
    const id = `s${String(i + 1).padStart(2, '0')}`;
    const n = LICZBY_WYSTAPIEN_W_SESJACH[i] ?? 1;
    const organizatorzy = Array.from({ length: los.calkowita(2, 3) }, () => los.wybierz(uczestnicy).osoba);
    sesje.push({
      id,
      tytul: dz.tytul,
      skrot: dz.skrot,
      opis:
        `Sesja poświęcona ${dz.opis}. ` +
        `W programie ${n === 1 ? 'jedno wystąpienie' : liczba(n, ['wystąpienie', 'wystąpienia', 'wystąpień'])} po ${MINUTY_WYSTAPIENIA} minut. ` +
        'Zapraszamy także doktorantów i studentów.',
      msc: dz.msc,
      organizatorzy: [...new Map(organizatorzy.map((o) => [`${o.imie} ${o.nazwisko}`, o])).values()],
    });
    const lista = rozplanuj(n, (i * 3) % bloki.length, i, (dzien, od, sala) => ({
      typ: 'referat',
      tytul: tytulZ(dz),
      autorzy: autorzy(prelegent(), wspolautorzy()),
      sesja: id,
      msc: [los.wybierz(dz.msc)],
      abstrakt: abstrakt(los, dz),
      nagroda: null,
      dzien,
      od,
      do: naGodzine(naMinuty(od) + MINUTY_WYSTAPIENIA),
      sala,
      status: 'planowane',
      poprzedniaSala: null,
    }));
    wystapieniaSesji.push(lista);
    szkice.push(...lista);
  });

  // Wystąpienia zgłoszone spoza sesji: grupy po 5 według kodów MSC.
  const zgloszone: Szkic[] = [];
  S.grupyZgloszone.forEach((g, i) => {
    const dz = S.dziedziny[g.dziedzina] ?? S.dziedzinaHistoria;
    const lista = rozplanuj(WYSTAPIEN_W_BLOKU, (i * 2 + 1) % bloki.length, i + 3, (dzien, od, sala) => ({
      typ: 'zgloszony',
      tytul: tytulZ(dz),
      autorzy: autorzy(prelegent(), wspolautorzy()),
      sesja: null,
      msc: [g.msc],
      abstrakt: abstrakt(los, dz),
      nagroda: null,
      dzien,
      od,
      do: naGodzine(naMinuty(od) + MINUTY_WYSTAPIENIA),
      sala,
      status: 'planowane',
      poprzedniaSala: null,
    }));
    zgloszone.push(...lista);
    szkice.push(...lista);
  });

  // Przypadki brzegowe.
  const wSesji = (s: number, w: number): Szkic => {
    const sz = wystapieniaSesji[s]?.[w];
    if (!sz) throw new Error(`Brak wystąpienia ${w} w sesji ${s}`);
    return sz;
  };
  wSesji(0, 0).tytul = S.DLUGI_TYTUL;
  wSesji(1, 0).abstrakt = `${ABSTRAKT_Z_BLEDEM}\n\n${abstrakt(los, S.dziedziny[1] ?? S.dziedzinaHistoria, 500)}`;
  wSesji(2, 0).autorzy = autorzy(dlugie, wspolautorzy());
  const uczelnie = los.potasuj([...S.uczelniePolskie, ...S.uczelnieZagraniczne]);
  const szesciu = wSesji(3, 0);
  szesciu.autorzy = autorzy(
    { ...prelegent(), afiliacja: uczelnie[0] ?? '' },
    uczelnie.slice(1, 6).map((afiliacja) => ludzie.nowa(afiliacja)),
  );
  wSesji(4, 2).status = 'odwolane';
  wSesji(6, 0).abstrakt = abstrakt(los, S.dziedziny[6] ?? S.dziedzinaHistoria, 1480);
  const krotki = zgloszone[0];
  if (krotki) krotki.abstrakt = abstrakt(los, S.dziedziny[S.grupyZgloszone[0]?.dziedzina ?? 0] ?? S.dziedzinaHistoria, 400);
  // Przeniesienie: do sali wolnej w tym samym bloku.
  const przeniesione = wSesji(5, 1);
  const blokPrzeniesionego = bloki.findIndex(
    (b) => b.dzien === przeniesione.dzien && naMinuty(b.od) <= naMinuty(przeniesione.od) && naMinuty(przeniesione.od) < naMinuty(b.do),
  );
  const wolnaSala = sale.find((s) => !zajete.has(klucz(blokPrzeniesionego, s.id)));
  if (wolnaSala) {
    przeniesione.poprzedniaSala = przeniesione.sala;
    przeniesione.sala = wolnaSala.id;
  }

  // Identyfikatory: plenarne p1–p8, laureaci l1–l3, pozostałe w001… w kolejności programu.
  const kolejnoscSal = new Map(sale.map((s, i) => [s.id, i]));
  const posortowane = [...szkice].sort(
    (a, b) =>
      a.dzien.localeCompare(b.dzien) ||
      naMinuty(a.od) - naMinuty(b.od) ||
      (kolejnoscSal.get(a.sala) ?? 0) - (kolejnoscSal.get(b.sala) ?? 0),
  );
  let nr = 0;
  const wystapienia: Wystapienie[] = posortowane.map((sz) => ({
    id: plenarneId.get(sz) ?? `w${String(++nr).padStart(3, '0')}`,
    ...sz,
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
    uczestnicy: uczestnicy.filter((x) => x.zgoda).map((x) => x.osoba),
  };
}

/** Identyfikatory wystąpień z przypadkami brzegowymi (do testów dostępności i raportu). */
export function przypadkiBrzegowe(p: Publikacja): Record<string, string | undefined> {
  return {
    bladLatex: p.wystapienia.find((w) => w.abstrakt.includes('\\end{bmatrix}'))?.id,
    dlugiTytul: p.wystapienia.find((w) => w.tytul === S.DLUGI_TYTUL)?.id,
    szesciuAutorow: p.wystapienia.find((w) => w.autorzy.length === 6)?.id,
    dlugieNazwisko: p.wystapienia.find((w) => w.autorzy.some((a) => a.nazwisko === S.DLUGIE_NAZWISKO.nazwisko))?.id,
    odwolane: p.wystapienia.find((w) => w.status === 'odwolane')?.id,
    przeniesione: p.wystapienia.find((w) => w.poprzedniaSala !== null)?.id,
    sesjaJednoWystapienie: p.sesje.find((s) => p.wystapienia.filter((w) => w.sesja === s.id).length === 1)?.id,
  };
}
