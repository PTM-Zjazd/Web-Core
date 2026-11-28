/**
 * Atrapa API (API_TRYB = 'mock'): wszystkie akcje kontraktu (schema/api.md) w przeglądarce, bez
 * backendu. Stan w localStorage pod `fmp-atrapa`, więc przechodzi między stronami i kartami
 * (dwie karty = dwa urządzenia, np. do sprawdzenia `konflikt`). Odpowiedź po 300–800 ms.
 *
 * Dane wyłącznie testowe: „Uczestnik testowy N”, „Uczelnia testowa N”, adresy @example.org.
 * Kod logowania zawsze 123456 (ważny 20 min, 5 prób). Konta na start:
 *   uczestnik.testowy.1@example.org   – zgłoszenie wysłane, jeden referat, opłata czeka;
 *   organizator.testowy.1@example.org – szkic zgłoszenia, organizator „Sesji testowej 1”.
 * Każdy inny adres zakłada nowe konto przy pierwszym poprawnym kodzie.
 *
 * Terminy: z Ważnych dat (Web-Tresci), wstawione przy buildzie w <html data-atrapa-terminy>.
 * Dzień „dziś” bierze pod uwagę ?teraz=RRRR-MM-DD, jak reszta strony.
 * ?atrapa=reset | tally | panel | oszczedny | zwykly (można łączyć przecinkiem) – czyści stan,
 * wyłącza i włącza panel, przełącza tryb oszczędny poczty. Ustawienie zostaje do następnej zmiany.
 */
import { dataPelna } from './czas';
import { dzisWarszawa } from '../scripts/wspolne';
import { formularz, normalizujEmail, poprawnyEmail, waliduj, type DefPola, type Osoba, type Wartosc } from './walidacja';
import type { Komunikat, Odpowiedz, Stan, StatusWystapienia, Terminy, Wystapienie, Zgody } from './api';

const KLUCZ = 'fmp-atrapa';
export const KOD_ATRAPY = '123456';
const WAZNOSC_KODU = 20 * 60 * 1000;
const PROBY = 5;
const WAZNOSC_SESJI = 30 * 24 * 3600 * 1000;
const LIMIT_WYSTAPIEN = 2;
const LIMIT_PROPOZYCJI = 3;

/* ---------------------------------------------------------------- stan */

interface Konto {
  id: string;
  email: string;
  status: Stan['status'];
  dane: Record<string, Wartosc>;
  zmieniono: string;
  zgody: Zgody;
  tytul_przelewu: string;
  oplacono_dnia: string | null;
}

interface WierszWystapienia extends Wystapienie {
  uczestnik_id: string;
  kolejnosc: number | null;
}

interface WierszPropozycji {
  id: string;
  uczestnik_id: string;
  tytul: string;
  status: 'proponowana' | 'zatwierdzona' | 'odrzucona';
}

interface Swiat {
  v: 1;
  tryb: 'panel' | 'tally';
  oszczedny: boolean;
  konta: Konto[];
  kody: Record<string, { wygasa: number; proby: number; uzyty: boolean }>;
  sesje: Record<string, { email: string; wygasa: number; urzadzenie: string }>;
  wystapienia: WierszWystapienia[];
  propozycje: WierszPropozycji[];
  role: { email: string; sesja_id: string }[];
}

const SESJE_TEMATYCZNE = Array.from({ length: 12 }, (_, i) => ({
  id: `S${String(i + 1).padStart(2, '0')}`,
  nazwa: `Sesja testowa ${i + 1}`,
  opis: `Opis testowy sesji ${i + 1}.`,
  msc: i === 11 ? '97' : String(10 + i * 5),
  status: 'zatwierdzona',
}));

const KOMUNIKATY: Komunikat[] = [
  {
    id: 'K02',
    data: '2026-11-20',
    tytul: 'Komunikat testowy 2: noclegi',
    tresc: 'To jest komunikat testowy.\nLista hoteli testowych jest na stronie Pobyt → Noclegi.\n\nKomitet organizacyjny (dane testowe)',
  },
  {
    id: 'K01',
    data: '2026-11-01',
    tytul: 'Komunikat testowy 1: ogłoszenie Forum',
    tresc: 'To jest komunikat testowy. Zapraszamy do Gdańska we wrześniu 2027 roku.',
  },
];

const osoba = (n: number, uczelnia = n): Osoba => ({ imie: 'Uczestnik', nazwisko: `testowy ${n}`, afiliacja: `Uczelnia testowa ${uczelnia}` });

const ABSTRAKT =
  'Badamy rozwiązania równania $u_t = \\Delta u + f(u)$ w obszarze ograniczonym $\\Omega \\subset \\mathbb{R}^n$.\n\n' +
  'Pokazujemy, że energia jest ograniczona: $$\\int_\\Omega |\\nabla u|^2 \\, dx \\le C.$$ Abstrakt testowy.';

function swiatPoczatkowy(): Swiat {
  const czas = '2026-11-01T10:00:00.000Z';
  const wyst = (id: string, kto: string, autor: number, sesja: string, status: StatusWystapienia, kolejnosc: number | null): WierszWystapienia => ({
    id,
    uczestnik_id: kto,
    tytul: `Referat testowy ${Number(id.slice(1))}`,
    autorzy: [{ ...osoba(autor), kolejnosc: 1 }, { ...osoba(autor + 20, autor + 1), kolejnosc: 2 }],
    sesja_id: sesja,
    msc: ['35K57'],
    abstrakt_tex: ABSTRAKT,
    email_w_abstrakcie: false,
    oswiadczenie_wspolautorzy: true,
    status,
    zmieniono: czas,
    kolejnosc,
  });
  return {
    v: 1,
    tryb: 'panel',
    oszczedny: false,
    konta: [
      {
        id: 'U0001',
        email: 'uczestnik.testowy.1@example.org',
        status: 'zgloszony',
        dane: {
          imie: 'Uczestnik',
          nazwisko: 'testowy 1',
          afiliacja: 'Uczelnia testowa 1',
          email: 'uczestnik.testowy.1@example.org',
          stopien: 'dr',
          kategoria_oplaty: 'Kategoria I',
          oswiadczenie_kategoria: true,
          platnik: 'ja',
          kontakt_dostepnosc: false,
          regulamin: true,
          faktura: 'nie',
          dni: ['2027-09-06', '2027-09-07', '2027-09-08'],
          menu: 'standardowe',
          inne_potrzeby: false,
          kolacja: true,
          towarzyszace_kolacja: 0,
          wycieczka: 'brak',
        },
        zmieniono: czas,
        zgody: { lista: false, komunikaty: false },
        tytul_przelewu: 'FMP2027 · Uczestnik testowy 1 · U0001',
        oplacono_dnia: null,
      },
      {
        id: 'U0002',
        email: 'organizator.testowy.1@example.org',
        status: 'szkic',
        dane: { imie: 'Uczestnik', nazwisko: 'testowy 2', afiliacja: 'Uczelnia testowa 2', email: 'organizator.testowy.1@example.org' },
        zmieniono: czas,
        zgody: { lista: false, komunikaty: false },
        tytul_przelewu: '',
        oplacono_dnia: null,
      },
    ],
    kody: {},
    sesje: {},
    wystapienia: [
      wyst('W0001', 'U0001', 1, 'S02', 'zgloszone', null),
      wyst('W0002', 'U0003', 3, 'S01', 'przyjete', 1),
      wyst('W0003', 'U0004', 4, 'S01', 'zgloszone', 2),
      wyst('W0004', 'U0005', 5, 'S01', 'do_poprawy', 3),
      wyst('W0005', 'U0006', 6, 'S01', 'zgloszone', null),
      wyst('W0006', 'U0007', 7, 'S01', 'szkic', null),
    ],
    propozycje: [],
    role: [{ email: 'organizator.testowy.1@example.org', sesja_id: 'S01' }],
  };
}

function wczytaj(): Swiat {
  try {
    const s = JSON.parse(localStorage.getItem(KLUCZ) ?? 'null') as Swiat | null;
    if (s && s.v === 1) return s;
  } catch {
    /* zepsuty albo niedostępny stan – zaczynamy od nowa */
  }
  return swiatPoczatkowy();
}

function zapisz(s: Swiat): void {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify(s));
  } catch {
    /* tryb prywatny – atrapa działa do odświeżenia strony */
  }
}

// Przełączniki z adresu – raz przy wczytaniu strony; potem znikają z adresu, żeby przekierowanie
// logowanie → panel (które przenosi ?teraz=) nie wyczyściło stanu drugi raz.
{
  const adres = new URL(location.href);
  const flagi = adres.searchParams.get('atrapa')?.split(',') ?? [];
  if (flagi.length) {
    adres.searchParams.delete('atrapa');
    history.replaceState(history.state, '', adres);
    if (flagi.includes('reset')) localStorage.removeItem(KLUCZ);
    const s = wczytaj();
    if (flagi.includes('tally')) s.tryb = 'tally';
    if (flagi.includes('panel')) s.tryb = 'panel';
    if (flagi.includes('oszczedny')) s.oszczedny = true;
    if (flagi.includes('zwykly')) s.oszczedny = false;
    zapisz(s);
  }
}

/* ---------------------------------------------------------------- pomocnicze */

class Blad {
  constructor(
    readonly kod: string,
    readonly dane?: Record<string, unknown>,
    readonly komunikat?: string,
  ) {}
}

function terminy(): Terminy {
  const domyslne: Terminy = { sesje: null, rejestracja_od: null, abstrakty: null, oplata_nizsza: null, koniec: null };
  try {
    return { ...domyslne, ...(JSON.parse(document.documentElement.dataset.atrapaTerminy ?? '{}') as Partial<Terminy>) };
  } catch {
    return domyslne;
  }
}

/** Dni RRRR-MM-DD do końca dnia, jak w backendzie (Czas.minal / Czas.nastal). */
const minal = (termin: string | null, dzis: string) => !!termin && dzis > termin;
const nastal = (termin: string | null, dzis: string) => !termin || dzis >= termin;
const slownie = (d: string | null, bezRoku = false) => (d ? (bezRoku ? dataPelna(d).replace(/\s\d{4}$/, '') : dataPelna(d)) : '');

function nowyZnacznik(poprzedni?: string): string {
  const p = poprzedni ? Date.parse(poprzedni) : NaN;
  const teraz = Date.now();
  return new Date(!Number.isNaN(p) && teraz <= p ? p + 1 : teraz).toISOString();
}

function noweId(prefiks: string, istniejace: string[], cyfry: number): string {
  const max = istniejace.filter((x) => x.startsWith(prefiks)).reduce((m, x) => Math.max(m, Number(x.slice(prefiks.length)) || 0), 0);
  return prefiks + String(max + 1).padStart(cyfry, '0');
}

function losowyToken(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const tytulPrzelewu = (k: Konto) => `FMP2027 · ${String(k.dane.imie ?? '').trim()} ${String(k.dane.nazwisko ?? '').trim()} · ${k.id}`;

/** Pola zgłoszenia (Uczestnicy): zgłoszenie, faktura, dodatki. E-mail zmienia tylko komitet. */
const polaUczestnika = (): DefPola[] => [...formularz('uczestnik').pola, ...formularz('faktura').pola, ...formularz('dodatki').pola];

function wartosciKonta(k: Konto): Record<string, Wartosc> {
  const o: Record<string, Wartosc> = {};
  for (const d of polaUczestnika()) {
    const v = k.dane[d.id];
    o[d.id] =
      v !== undefined ? v : d.typ === 'zgoda' || d.typ === 'tak-nie' ? false : d.typ === 'wybor-wiele' || d.typ === 'msc' || d.typ === 'osoby' ? [] : '';
  }
  return o;
}

function wystapienieDoApi(w: WierszWystapienia): Wystapienie {
  return {
    id: w.id,
    tytul: w.tytul,
    autorzy: w.autorzy,
    sesja_id: w.sesja_id,
    msc: w.msc,
    abstrakt_tex: w.abstrakt_tex,
    email_w_abstrakcie: w.email_w_abstrakcie,
    oswiadczenie_wspolautorzy: w.oswiadczenie_wspolautorzy ?? false,
    status: w.status,
    zmieniono: w.zmieniono,
  };
}

/* ---------------------------------------------------------------- kroki (port Web-Backend/src/czyste/Kroki.js) */

const ZGLOSZONE_REFERATY: StatusWystapienia[] = ['zgloszone', 'przyjete', 'do_poprawy'];

function kroki(k: Konto, wyst: WierszWystapienia[]): Stan['kroki'] {
  return {
    zgloszenie: k.status === 'zgloszony' ? 'wyslane' : k.status === 'szkic' ? 'szkic' : 'brak',
    referaty: wyst.filter((w) => ZGLOSZONE_REFERATY.includes(w.status)).length,
    oplata: k.status !== 'zgloszony' ? 'nie_dotyczy' : k.oplacono_dnia ? 'oplacono' : 'oczekuje',
  };
}

function nastepnyKrok(k: Konto, wyst: WierszWystapienia[], t: Terminy, dzis: string): Stan['nastepny_krok'] {
  const krok = (tekst: string, termin: string | null = null, link: string | null = null) => ({ tekst, termin, link });
  const poKoncu = minal(t.koniec, dzis);
  if (k.status === 'wycofany') return krok('Zgłoszenie wycofane. W sprawie udziału napisz do komitetu.');
  if (k.status !== 'zgloszony') {
    if (poKoncu) return krok('Rejestracja jest zamknięta.');
    if (!nastal(t.rejestracja_od, dzis)) {
      return krok(`Uzupełnij dane. Zgłoszenia przyjmujemy od ${slownie(t.rejestracja_od)}.`, t.rejestracja_od, '#zgloszenie');
    }
    return krok('Wyślij zgłoszenie udziału', t.koniec, '#zgloszenie');
  }
  if (!poKoncu && wyst.some((w) => w.status === 'do_poprawy')) {
    return krok('Popraw referat zgodnie z uwagami organizatora sesji', t.koniec, '#referaty');
  }
  const kandydaci: ReturnType<typeof krok>[] = [];
  if (wyst.some((w) => w.status === 'szkic') && !minal(t.abstrakty, dzis)) {
    kandydaci.push(krok(`Dokończ i wyślij referat do ${slownie(t.abstrakty, true)}`, t.abstrakty, '#referaty'));
  }
  if (!k.oplacono_dnia) {
    if (t.oplata_nizsza && !minal(t.oplata_nizsza, dzis)) kandydaci.push(krok(`Opłata w niższej stawce do ${slownie(t.oplata_nizsza, true)}`, t.oplata_nizsza, '#oplata'));
    else if (!poKoncu) kandydaci.push(krok(`Opłata do ${slownie(t.koniec, true)}`, t.koniec, '#oplata'));
    else kandydaci.push(krok('Termin opłaty minął. Napisz do komitetu.', null, '#oplata'));
  }
  if (kandydaci.length) return kandydaci.sort((a, b) => (a.termin ?? '9999').localeCompare(b.termin ?? '9999'))[0]!;
  return krok('Wszystko gotowe – do zobaczenia w Gdańsku');
}

/* ---------------------------------------------------------------- akcje */

type Cialo = Record<string, unknown>;
interface Ktos {
  konto: Konto;
  token: string;
  sesje: string[];
}

function emailZ(c: Cialo): string {
  const e = normalizujEmail(c.email);
  if (!poprawnyEmail(e)) throw new Blad('zle_dane', { pola: { email: 'Niepoprawny adres e-mail.' } });
  return e;
}

function zalogowany(s: Swiat, c: Cialo): Ktos {
  const t = c.sesja;
  if (typeof t !== 'string' || !t) throw new Blad('brak_sesji');
  const sesja = s.sesje[t];
  if (!sesja || sesja.wygasa <= Date.now()) throw new Blad('sesja_wygasla');
  const konto = s.konta.find((k) => k.email === sesja.email);
  if (!konto) throw new Blad('sesja_wygasla');
  return { konto, token: t, sesje: s.role.filter((r) => r.email === konto.email).map((r) => r.sesja_id) };
}

const zatwierdzone = () => SESJE_TEMATYCZNE.filter((x) => x.status === 'zatwierdzona');

type Akcja = (s: Swiat, c: Cialo, ktos: Ktos) => unknown;

const BEZ_LOGOWANIA: Record<string, (s: Swiat, c: Cialo) => unknown> = {
  kod_wyslij(s, c) {
    const email = emailZ(c);
    if ((c.pulapka !== undefined && c.pulapka !== null && c.pulapka !== '') || !(Number(c.czas_ms) >= 3000)) return {};
    s.kody[email] = { wygasa: Date.now() + WAZNOSC_KODU, proby: 0, uzyty: false };
    return {};
  },

  kod_sprawdz(s, c) {
    const email = emailZ(c);
    const kod = String(c.kod ?? '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(kod)) throw new Blad('zle_dane', { pola: { kod: 'Kod to 6 cyfr.' } });
    const k = s.kody[email];
    const martwy = () =>
      new Blad('zle_dane', { kod_niewazny: true, pozostalo_prob: 0, pola: { kod: 'Kod wygasł albo został już użyty. Wyślij nowy.' } });
    if (!k || k.uzyty || k.wygasa <= Date.now()) throw martwy();
    if (kod !== KOD_ATRAPY) {
      k.proby += 1;
      if (k.proby >= PROBY) {
        k.uzyty = true;
        throw martwy();
      }
      const pozostalo = PROBY - k.proby;
      throw new Blad('zle_dane', { pozostalo_prob: pozostalo, pola: { kod: `Zły kod. Pozostało prób: ${pozostalo}.` } });
    }
    k.uzyty = true;
    let konto = s.konta.find((x) => x.email === email);
    const nowe = !konto;
    if (!konto) {
      konto = {
        id: noweId('U', ['U0007', ...s.konta.map((x) => x.id)], 4),
        email,
        status: 'konto',
        dane: { email },
        zmieniono: new Date().toISOString(),
        zgody: { lista: false, komunikaty: false },
        tytul_przelewu: '',
        oplacono_dnia: null,
      };
      s.konta.push(konto);
    }
    const token = losowyToken();
    const wygasa = Date.now() + WAZNOSC_SESJI;
    s.sesje[token] = { email, wygasa, urzadzenie: String(c.urzadzenie ?? '').slice(0, 60) };
    return { sesja: token, wygasa: new Date(wygasa).toISOString(), nowe_konto: nowe };
  },
};

const Z_LOGOWANIEM: Record<string, Akcja> = {
  stan(s, _c, { konto, sesje }) {
    const wyst = s.wystapienia.filter((w) => w.uczestnik_id === konto.id);
    const t = terminy();
    return {
      email: konto.email,
      imie: String(konto.dane.imie ?? ''),
      status: konto.status,
      kroki: kroki(konto, wyst),
      nastepny_krok: nastepnyKrok(konto, wyst, t, dzisWarszawa()),
      role: sesje.length ? ['organizator'] : [],
      terminy: t,
      oszczedny: s.oszczedny,
    } satisfies Stan;
  },

  moje_dane(_s, _c, { konto }) {
    return { dane: wartosciKonta(konto), zmieniono: konto.zmieniono };
  },

  zapisz_dane(_s, c, { konto }) {
    const dane = c.dane;
    if (!dane || typeof dane !== 'object' || Array.isArray(dane)) throw new Blad('zle_dane', undefined, 'Brak danych do zapisu.');
    const t = terminy();
    if (minal(t.koniec, dzisWarszawa())) throw new Blad('po_terminie', { termin: t.koniec }, 'Rejestracja zakończona – dane są tylko do odczytu.');
    if (konto.status === 'wycofany') throw new Blad('brak_uprawnien', undefined, 'Zgłoszenie jest wycofane. Napisz do komitetu.');
    if (konto.zmieniono !== c.zmieniono) throw new Blad('konflikt', { zmieniono: konto.zmieniono });
    const w = waliduj(polaUczestnika(), dane as Record<string, unknown>, { pelna: konto.status === 'zgloszony', zapisane: wartosciKonta(konto) });
    if (!w.ok) throw new Blad('zle_dane', { pola: w.pola });
    Object.assign(konto.dane, w.wartosci);
    if (konto.status === 'konto') konto.status = 'szkic';
    if (konto.status === 'zgloszony' && ('imie' in w.wartosci || 'nazwisko' in w.wartosci)) konto.tytul_przelewu = tytulPrzelewu(konto);
    konto.zmieniono = nowyZnacznik(konto.zmieniono);
    return { zmieniono: konto.zmieniono };
  },

  wyslij_zgloszenie(_s, c, { konto }) {
    const t = terminy();
    const dzis = dzisWarszawa();
    if (!nastal(t.rejestracja_od, dzis)) {
      throw new Blad('po_terminie', { termin: t.rejestracja_od, przed_terminem: true }, `Zgłoszenia przyjmujemy od ${slownie(t.rejestracja_od)}.`);
    }
    if (minal(t.koniec, dzis)) throw new Blad('po_terminie', { termin: t.koniec }, 'Rejestracja zakończona.');
    if (konto.status === 'wycofany') throw new Blad('brak_uprawnien', undefined, 'Zgłoszenie jest wycofane. Napisz do komitetu.');
    if (konto.status === 'zgloszony') return { status: 'zgloszony', tytul_przelewu: konto.tytul_przelewu, zmieniono: konto.zmieniono };
    if (konto.zmieniono !== c.zmieniono) throw new Blad('konflikt', { zmieniono: konto.zmieniono });
    const w = waliduj(polaUczestnika(), {}, { pelna: true, zapisane: wartosciKonta(konto) });
    if (!w.ok) throw new Blad('zle_dane', { pola: w.pola });
    konto.status = 'zgloszony';
    konto.tytul_przelewu = tytulPrzelewu(konto);
    konto.zmieniono = nowyZnacznik(konto.zmieniono);
    return { status: 'zgloszony', tytul_przelewu: konto.tytul_przelewu, zmieniono: konto.zmieniono };
  },

  moje_wystapienia(s, _c, { konto }) {
    return s.wystapienia
      .filter((w) => w.uczestnik_id === konto.id)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(wystapienieDoApi);
  },

  zapisz_wystapienie(s, c, { konto }) {
    const we = c.wystapienie as Record<string, unknown> | undefined;
    if (!we || typeof we !== 'object' || Array.isArray(we)) throw new Blad('zle_dane', undefined, 'Brak wystąpienia.');
    if (we.status !== undefined && we.status !== 'szkic' && we.status !== 'zgloszone') {
      throw new Blad('zle_dane', { pola: { status: 'Status to szkic albo zgloszone.' } });
    }
    const dane = Object.fromEntries(Object.entries(we).filter(([k]) => k !== 'id' && k !== 'status' && k !== 'zmieniono'));
    const t = terminy();
    const dzis = dzisWarszawa();
    let istn: WierszWystapienia | undefined;
    if (we.id !== undefined && we.id !== null && we.id !== '') {
      istn = s.wystapienia.find((w) => w.id === String(we.id));
      if (!istn || istn.uczestnik_id !== konto.id) throw new Blad('brak_uprawnien', undefined, 'To nie jest Twoje wystąpienie.');
      if (istn.zmieniono !== we.zmieniono) throw new Blad('konflikt', { zmieniono: istn.zmieniono });
      if (istn.status === 'szkic' || istn.status === 'zgloszone') {
        if (minal(t.abstrakty, dzis)) throw new Blad('po_terminie', { termin: t.abstrakty }, 'Termin zgłaszania referatów minął.');
      } else if (istn.status === 'do_poprawy') {
        if (minal(t.koniec, dzis)) throw new Blad('po_terminie', { termin: t.koniec });
      } else throw new Blad('brak_uprawnien', undefined, 'Tego wystąpienia nie można już zmienić.');
    } else {
      if (minal(t.abstrakty, dzis)) throw new Blad('po_terminie', { termin: t.abstrakty }, 'Termin zgłaszania referatów minął.');
      const moje = s.wystapienia.filter((w) => w.uczestnik_id === konto.id && w.status !== 'wycofane');
      if (moje.length >= LIMIT_WYSTAPIEN) {
        throw new Blad('brak_uprawnien', { limit: LIMIT_WYSTAPIEN }, `Można zgłosić najwyżej ${LIMIT_WYSTAPIEN} wystąpienia.`);
      }
    }
    let status: StatusWystapienia = we.status === 'zgloszone' ? 'zgloszone' : istn && (istn.status === 'zgloszone' || istn.status === 'do_poprawy') ? istn.status : 'szkic';
    if (status === 'zgloszone' && konto.status !== 'zgloszony') {
      throw new Blad('brak_uprawnien', undefined, 'Najpierw wyślij zgłoszenie udziału – referat zgłasza zarejestrowany uczestnik.');
    }
    const defs = formularz('wystapienie').pola;
    const zapisane = istn ? (wystapienieDoApi(istn) as unknown as Record<string, unknown>) : {};
    const w = waliduj(defs, dane, {
      pelna: status === 'zgloszone' || (we.status === 'zgloszone' && status === 'do_poprawy'),
      zapisane,
      kontekst: { sesje: zatwierdzone().map((x) => x.id) },
    });
    if (!w.ok) throw new Blad('zle_dane', { pola: w.pola });
    if (istn && istn.status === 'do_poprawy' && we.status === 'zgloszone') status = 'zgloszone';
    const zmieniono = nowyZnacznik(istn?.zmieniono);
    const wiersz: WierszWystapienia = istn ?? {
      id: noweId('W', s.wystapienia.map((x) => x.id), 4),
      uczestnik_id: konto.id,
      tytul: '',
      autorzy: [],
      sesja_id: '',
      msc: [],
      abstrakt_tex: '',
      email_w_abstrakcie: false,
      oswiadczenie_wspolautorzy: false,
      status: 'szkic',
      zmieniono,
      kolejnosc: null,
    };
    Object.assign(wiersz, w.wartosci, { status, zmieniono });
    if (!istn) s.wystapienia.push(wiersz);
    return { id: wiersz.id, zmieniono };
  },

  wycofaj_wystapienie(s, c, { konto }) {
    const w = s.wystapienia.find((x) => x.id === String(c.id ?? ''));
    if (!w || w.uczestnik_id !== konto.id) throw new Blad('brak_uprawnien', undefined, 'To nie jest Twoje wystąpienie.');
    if (w.status === 'odrzucone') throw new Blad('brak_uprawnien', undefined, 'Odrzuconego wystąpienia nie trzeba wycofywać.');
    if (w.status !== 'wycofane') {
      w.status = 'wycofane';
      w.zmieniono = nowyZnacznik(w.zmieniono);
    }
    return { status: 'wycofane' };
  },

  sesje_lista() {
    return zatwierdzone().map((x) => ({ id: x.id, nazwa: x.nazwa }));
  },

  zaproponuj_sesje(s, c, { konto }) {
    const t = terminy();
    if (minal(t.sesje, dzisWarszawa())) throw new Blad('po_terminie', { termin: t.sesje }, 'Termin propozycji sesji minął.');
    const dane = Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'akcja' && k !== 'wersja' && k !== 'sesja'));
    const w = waliduj(formularz('propozycja').pola, dane, { pelna: true });
    if (!w.ok) throw new Blad('zle_dane', { pola: w.pola });
    const org = w.wartosci.organizatorzy as Osoba[];
    if (!org.some((o) => o.email === konto.email)) {
      throw new Blad('zle_dane', { pola: { organizatorzy: `Wpisz siebie (${konto.email}) jako jednego z organizatorów.` } });
    }
    if (s.propozycje.filter((p) => p.uczestnik_id === konto.id).length >= LIMIT_PROPOZYCJI) {
      throw new Blad('brak_uprawnien', { limit: LIMIT_PROPOZYCJI }, `Można zaproponować najwyżej ${LIMIT_PROPOZYCJI} sesje.`);
    }
    const id = noweId('S', [...SESJE_TEMATYCZNE.map((x) => x.id), ...s.propozycje.map((p) => p.id)], 2);
    s.propozycje.push({ id, uczestnik_id: konto.id, tytul: String(w.wartosci.tytul), status: 'proponowana' });
    return { id };
  },

  moje_propozycje(s, _c, { konto }) {
    return s.propozycje.filter((p) => p.uczestnik_id === konto.id).map(({ id, tytul, status }) => ({ id, tytul, status }));
  },

  zgody(_s, c, { konto }) {
    for (const k of ['lista', 'komunikaty'] as const) {
      if (c[k] === undefined || c[k] === null) continue;
      if (typeof c[k] !== 'boolean') throw new Blad('zle_dane', { pola: { [k]: 'Oczekiwano tak albo nie.' } });
      konto.zgody[k] = c[k];
    }
    return { ...konto.zgody };
  },

  oplata(_s, _c, { konto }) {
    if (konto.status !== 'zgloszony') throw new Blad('brak_uprawnien', undefined, 'Dane do przelewu pojawią się po wysłaniu zgłoszenia.');
    const t = terminy();
    const nizsza = !!t.oplata_nizsza && !minal(t.oplata_nizsza, dzisWarszawa());
    return {
      odbiorca: 'Polskie Towarzystwo Matematyczne',
      // Numer testowy (same zera) – prawdziwy poda komitet w Ustawieniach.
      rachunek: '00 0000 0000 0000 0000 0000 0000',
      tytul: konto.tytul_przelewu || tytulPrzelewu(konto),
      kwota: null,
      kategoria: typeof konto.dane.kategoria_oplaty === 'string' && konto.dane.kategoria_oplaty ? konto.dane.kategoria_oplaty : null,
      termin: nizsza ? t.oplata_nizsza : t.koniec,
      status: konto.oplacono_dnia ? 'oplacono' : 'oczekuje',
      oplacono_dnia: konto.oplacono_dnia,
    };
  },

  komunikaty() {
    return KOMUNIKATY;
  },

  moja_sesja(s, c, { sesje }) {
    if (!sesje.length) throw new Blad('brak_uprawnien', undefined, 'Ta część panelu jest dla organizatorów sesji.');
    const sid = c.sesja_id ? String(c.sesja_id) : sesje[0]!;
    if (!sesje.includes(sid)) throw new Blad('brak_uprawnien', undefined, 'To nie jest Twoja sesja.');
    const x = SESJE_TEMATYCZNE.find((y) => y.id === sid);
    if (!x) throw new Blad('brak_uprawnien', undefined, 'Nie ma takiej sesji.');
    const wystapienia = s.wystapienia
      .filter((w) => w.sesja_id === sid && w.status !== 'szkic')
      .map((w) => ({ id: w.id, tytul: w.tytul, autorzy: w.autorzy, status: w.status, kolejnosc: w.kolejnosc, zmieniono: w.zmieniono, msc: w.msc, abstrakt_tex: w.abstrakt_tex }))
      .sort((a, b) => (a.kolejnosc ?? Infinity) - (b.kolejnosc ?? Infinity) || a.id.localeCompare(b.id));
    return { sesja: { id: x.id, nazwa: x.nazwa, opis: x.opis, msc: x.msc, status: x.status }, wystapienia, moje_sesje: sesje };
  },

  ustaw_status(s, c, { sesje }) {
    if (!sesje.length) throw new Blad('brak_uprawnien', undefined, 'Ta część panelu jest dla organizatorów sesji.');
    const dozwolone = ['zgloszone', 'przyjete', 'do_poprawy', 'odrzucone'];
    if (typeof c.status !== 'string' || !dozwolone.includes(c.status)) throw new Blad('zle_dane', { pola: { status: `Status: ${dozwolone.join(', ')}.` } });
    const w = s.wystapienia.find((x) => x.id === String(c.id ?? ''));
    if (!w || !sesje.includes(w.sesja_id)) throw new Blad('brak_uprawnien', undefined, 'To wystąpienie nie należy do Twojej sesji.');
    if (w.status === 'szkic' || w.status === 'wycofane') throw new Blad('brak_uprawnien', undefined, 'Autor nie zgłosił tego wystąpienia albo je wycofał.');
    if (w.zmieniono !== c.zmieniono) throw new Blad('konflikt', { zmieniono: w.zmieniono });
    w.status = c.status as StatusWystapienia;
    w.zmieniono = nowyZnacznik(w.zmieniono);
    return { id: w.id, status: w.status, zmieniono: w.zmieniono };
  },

  ustaw_kolejnosc(s, c, { sesje }) {
    if (!sesje.length) throw new Blad('brak_uprawnien', undefined, 'Ta część panelu jest dla organizatorów sesji.');
    const ids = Array.isArray(c.ids) ? c.ids.map(String) : [];
    if (!ids.length || ids.length > 200) throw new Blad('zle_dane', { pola: { ids: 'Podaj listę wystąpień.' } });
    if (new Set(ids).size !== ids.length) throw new Blad('zle_dane', { pola: { ids: 'Wystąpienia powtarzają się.' } });
    const wiersze = ids.map((id) => s.wystapienia.find((w) => w.id === id));
    const sesja = wiersze[0]?.sesja_id;
    if (wiersze.some((w) => !w || !sesje.includes(w.sesja_id) || w.sesja_id !== sesja)) {
      throw new Blad('brak_uprawnien', undefined, 'Lista zawiera wystąpienie spoza Twojej sesji.');
    }
    wiersze.forEach((w, i) => {
      w!.kolejnosc = i + 1;
    });
    return { ids };
  },

  wyloguj(s, _c, { token }) {
    delete s.sesje[token];
    return {};
  },

  wyloguj_wszedzie(s, _c, { konto }) {
    for (const [t, x] of Object.entries(s.sesje)) if (x.email === konto.email) delete s.sesje[t];
    return {};
  },
};

/* ---------------------------------------------------------------- wejście */

const czekaj = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Jedno żądanie jak do Apps Script: ciało → {ok, dane} | {ok: false, blad, komunikat?, dane?}. */
export async function obsluz(c: Cialo): Promise<Odpowiedz> {
  await czekaj(300 + Math.random() * 500);
  const s = wczytaj();
  const akcja = typeof c.akcja === 'string' ? c.akcja : '';
  try {
    if (akcja === 'zdrowie') return { ok: true, dane: { tryb: s.tryb, oszczedny: s.oszczedny, wersja: Number(c.wersja) } };
    const bez = BEZ_LOGOWANIA[akcja];
    const z = Z_LOGOWANIEM[akcja];
    if (!bez && !z) throw new Blad('zle_dane', { pola: { akcja: 'Nieznana akcja.' } }, 'Nieznana akcja.');
    if (s.tryb === 'tally') throw new Blad('panel_wylaczony');
    const dane = bez ? bez(s, c) : z!(s, c, zalogowany(s, c));
    zapisz(s);
    return { ok: true, dane: dane ?? {} };
  } catch (e) {
    if (!(e instanceof Blad)) return { ok: false, blad: 'blad_serwera' };
    zapisz(s); // np. licznik złych prób kodu
    return { ok: false, blad: e.kod, ...(e.komunikat ? { komunikat: e.komunikat } : {}), ...(e.dane ? { dane: e.dane } : {}) };
  }
}
