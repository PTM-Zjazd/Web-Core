/**
 * Klient API panelu uczestnika (kontrakt: schema/api.md).
 *
 * - POST z ciałem JSON jako text/plain (bez preflightu), redirect: follow, credentials: omit.
 * - Ciało zawsze {akcja, wersja, ...}; akcje z logowaniem dostają `sesja` z localStorage.
 *   Token jest tylko w ciele – nigdy w adresie, w logu ani w treści błędu.
 * - Błąd sieci, odpowiedź spoza kontraktu albo HTTP ≠ 200: 3 ponowienia po 1, 2 i 4 s.
 * - API_TRYB = 'mock' (src/config.ts): zamiast fetch atrapa w przeglądarce (src/lib/api-mock.ts),
 *   ładowana dopiero przy pierwszym wywołaniu.
 */
import { API_TRYB, API_URL } from '../config';
import { bledyApi } from '../i18n/pl';
// Nazwany import z JSON-a: do paczki trafia sama liczba, bez listy pól i komend LaTeX-a.
import { wersja } from '../../schema/pola.json';
import { token, wyczysc } from './sesja';
import type { Osoba, Wartosc } from './walidacja';

/** SCHEMA.wersja – rośnie przy każdej zmianie pól lub akcji (backend odpowiada wtedy stara_wersja). */
export const WERSJA_API: number = wersja;

/* ---------------------------------------------------------------- typy odpowiedzi */

export interface Terminy {
  sesje: string | null;
  rejestracja_od: string | null;
  abstrakty: string | null;
  oplata_nizsza: string | null;
  koniec: string | null;
}

export interface Stan {
  email: string;
  imie: string;
  status: 'konto' | 'szkic' | 'zgloszony' | 'wycofany';
  kroki: { zgloszenie: 'brak' | 'szkic' | 'wyslane'; referaty: number; oplata: 'nie_dotyczy' | 'oczekuje' | 'oplacono' };
  nastepny_krok: { tekst: string; termin: string | null; link: string | null };
  role: string[];
  terminy: Terminy;
  oszczedny: boolean;
}

export type StatusWystapienia = 'szkic' | 'zgloszone' | 'przyjete' | 'do_poprawy' | 'odrzucone' | 'wycofane';

export interface Wystapienie {
  id: string;
  tytul: string;
  autorzy: Osoba[];
  sesja_id: string;
  msc: string[];
  abstrakt_tex: string;
  email_w_abstrakcie: boolean;
  oswiadczenie_wspolautorzy?: boolean;
  status: StatusWystapienia;
  zmieniono: string;
}

export interface WystapienieSesji {
  id: string;
  tytul: string;
  autorzy: Osoba[];
  status: StatusWystapienia;
  kolejnosc: number | null;
  zmieniono: string;
}

export interface MojaSesja {
  sesja: { id: string; nazwa: string; opis: string; msc: string; status: string };
  wystapienia: WystapienieSesji[];
}

export interface Oplata {
  odbiorca: string;
  rachunek: string;
  tytul: string;
  /** grosze albo null (kwotę poda komitet) */
  kwota: number | null;
  kategoria: string | null;
  termin: string | null;
  status: 'oczekuje' | 'oplacono';
  oplacono_dnia: string | null;
}

export interface Komunikat {
  id: string;
  data: string | null;
  tytul: string;
  tresc: string;
}

export interface Propozycja {
  id: string;
  tytul: string;
  status: 'proponowana' | 'zatwierdzona' | 'odrzucona';
}

export interface Zgody {
  lista: boolean;
  komunikaty: boolean;
}

type Pusto = Record<string, never>;

/** Wejście i wyjście każdej akcji z frontu (bez `build` – ten woła tylko workflow). */
export interface Akcje {
  kod_wyslij: { we: { email: string; pulapka: string; czas_ms: number }; wy: Pusto };
  kod_sprawdz: { we: { email: string; kod: string; urzadzenie: string }; wy: { sesja: string; wygasa: string; nowe_konto: boolean } };
  zdrowie: { we: Pusto; wy: { tryb: 'panel' | 'tally'; oszczedny: boolean; wersja: number } };
  stan: { we: Pusto; wy: Stan };
  moje_dane: { we: Pusto; wy: { dane: Record<string, Wartosc>; zmieniono: string } };
  zapisz_dane: { we: { dane: Record<string, unknown>; zmieniono: string }; wy: { zmieniono: string } };
  wyslij_zgloszenie: { we: { zmieniono: string }; wy: { status: 'zgloszony'; tytul_przelewu: string; zmieniono: string } };
  moje_wystapienia: { we: Pusto; wy: Wystapienie[] };
  zapisz_wystapienie: {
    we: { wystapienie: Record<string, unknown> & { id?: string; status?: 'szkic' | 'zgloszone'; zmieniono?: string } };
    wy: { id: string; zmieniono: string };
  };
  wycofaj_wystapienie: { we: { id: string }; wy: { status: 'wycofane' } };
  sesje_lista: { we: Pusto; wy: { id: string; nazwa: string }[] };
  zaproponuj_sesje: { we: Record<string, unknown>; wy: { id: string } };
  moje_propozycje: { we: Pusto; wy: Propozycja[] };
  zgody: { we: Partial<Zgody>; wy: Zgody };
  oplata: { we: Pusto; wy: Oplata };
  komunikaty: { we: Pusto; wy: Komunikat[] };
  moja_sesja: { we: { sesja_id?: string }; wy: MojaSesja };
  ustaw_status: { we: { id: string; status: string; zmieniono: string }; wy: { id: string; status: StatusWystapienia; zmieniono: string } };
  ustaw_kolejnosc: { we: { ids: string[] }; wy: { ids: string[] } };
  wyloguj: { we: Pusto; wy: Pusto };
  wyloguj_wszedzie: { we: Pusto; wy: Pusto };
}
export type Akcja = keyof Akcje;

const BEZ_LOGOWANIA: ReadonlySet<Akcja> = new Set(['kod_wyslij', 'kod_sprawdz', 'zdrowie']);

/** Odpowiedź z sieci (albo z atrapy) – zawsze w tym kształcie. */
export type Odpowiedz = { ok: true; dane: unknown } | { ok: false; blad: string; komunikat?: string; dane?: Record<string, unknown> };

/* ---------------------------------------------------------------- błędy */

export type KodBledu = Exclude<keyof typeof bledyApi, 'siec'> | 'siec';

/** Kody, przy których komunikat serwera jest bardziej konkretny niż ogólny (np. limit wystąpień). */
const KOMUNIKAT_Z_SERWERA: ReadonlySet<string> = new Set(['brak_uprawnien', 'po_terminie']);

export function komunikatBledu(kod: string, dane: Record<string, unknown> = {}): string {
  if (kod === 'limit') {
    const s = Number(dane.za_sekund);
    return bledyApi.limit.replace('{s}', String(Number.isFinite(s) && s > 0 ? Math.ceil(s) : 60));
  }
  return (bledyApi as Record<string, string>)[kod] ?? bledyApi.blad_serwera;
}

export class BladApi extends Error {
  readonly kod: KodBledu;
  readonly dane: Record<string, unknown>;

  constructor(kod: string, dane: Record<string, unknown> = {}, komunikatSerwera?: string) {
    const znany = kod in bledyApi ? (kod as KodBledu) : 'blad_serwera';
    const zSerwera =
      KOMUNIKAT_Z_SERWERA.has(znany) && typeof komunikatSerwera === 'string' && komunikatSerwera.trim() && komunikatSerwera.length <= 300
        ? komunikatSerwera.trim()
        : '';
    super(zSerwera || komunikatBledu(znany, dane));
    this.name = 'BladApi';
    this.kod = znany;
    this.dane = dane;
  }

  /** Błędy przy polach z `dane.pola` ({klucz: komunikat}) – tylko teksty. */
  get pola(): Record<string, string> {
    const p = this.dane.pola;
    if (!p || typeof p !== 'object') return {};
    return Object.fromEntries(Object.entries(p as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string'));
  }
}

/** Sieć, CORS, HTTP ≠ 200, odpowiedź spoza kontraktu – do ponowienia. */
class BladPolaczenia extends Error {}

/* ---------------------------------------------------------------- transport */

const PONOWIENIA_MS = [1000, 2000, 4000];
const LIMIT_CZASU_MS = 30_000;
const czekaj = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function poprawnaOdpowiedz(o: unknown): o is Odpowiedz {
  if (!o || typeof o !== 'object') return false;
  const r = o as Record<string, unknown>;
  return r.ok === true ? 'dane' in r : r.ok === false && typeof r.blad === 'string';
}

async function wyslijRaz(cialo: Record<string, unknown>): Promise<Odpowiedz> {
  if (API_TRYB === 'mock') {
    const { obsluz } = await import('./api-mock');
    // Przez JSON, jak w sieci – panel nie dostaje referencji do stanu atrapy.
    return JSON.parse(JSON.stringify(await obsluz(JSON.parse(JSON.stringify(cialo))))) as Odpowiedz;
  }
  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), LIMIT_CZASU_MS);
  try {
    const r = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify(cialo),
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store',
      signal: przerwij.signal,
    });
    if (!r.ok) throw new BladPolaczenia();
    const o: unknown = await r.json();
    if (!poprawnaOdpowiedz(o)) throw new BladPolaczenia();
    return o;
  } catch {
    // Bez szczegółów: komunikat przeglądarki mógłby zawierać adres, a tu nic więcej nie wnosi.
    throw new BladPolaczenia();
  } finally {
    clearTimeout(zegar);
  }
}

/**
 * Wywołuje akcję. Zwraca `dane` albo rzuca BladApi (kod z kontraktu albo 'siec').
 * brak_sesji / sesja_wygasla czyszczą token i stan zapisany w przeglądarce.
 */
export async function api<A extends Akcja>(akcja: A, we: Akcje[A]['we'] = {} as Akcje[A]['we']): Promise<Akcje[A]['wy']> {
  const cialo: Record<string, unknown> = { ...we, akcja, wersja: WERSJA_API };
  if (!BEZ_LOGOWANIA.has(akcja)) {
    const t = token();
    if (!t) throw new BladApi('brak_sesji');
    cialo.sesja = t;
  }
  let odp: Odpowiedz | undefined;
  for (let proba = 0; proba <= PONOWIENIA_MS.length; proba++) {
    try {
      odp = await wyslijRaz(cialo);
      break;
    } catch (e) {
      if (!(e instanceof BladPolaczenia)) throw e;
      const przerwa = PONOWIENIA_MS[proba];
      if (przerwa === undefined) throw new BladApi('siec');
      await czekaj(przerwa);
    }
  }
  if (!odp) throw new BladApi('siec');
  if (odp.ok) return odp.dane as Akcje[A]['wy'];
  if (odp.blad === 'brak_sesji' || odp.blad === 'sesja_wygasla') wyczysc();
  throw new BladApi(odp.blad, odp.dane ?? {}, odp.komunikat);
}

/** Dla testów i zrzutów: czy działa atrapa. */
export const atrapa = API_TRYB === 'mock';
