/**
 * Walidacja według schematu pól (schema/pola.json) – te same reguły i komunikaty co w Apps Script
 * (Web-Backend/src/czyste/Walidacja.js). W przeglądarce tylko podpowiada; wiąże walidacja na serwerze.
 * Bez DOM – testowana w Node (scripts/test-walidacja.mjs porównuje wyniki z backendem).
 *
 * Typy: tekst, tekst-dlugi, email, wybor, wybor-wiele, zgoda, tak-nie, liczba, data, nip, msc,
 *       msc-dzial, osoby, sesja. Nieznany typ = tekst. Wersja 3 schematu: bez LaTeX-a – abstrakt to PDF
 *       (sprawdzPdf, limity w pola.json → abstrakt).
 * warunek: {pole, rowne} | {pole, jedenZ: [...]} | {pole, niepuste: true} – pole obowiązuje tylko,
 *          gdy warunek jest spełniony.
 */
import schemat from '../../schema/pola.json';
import { normalizujEmail, poprawnyEmail } from './email';

export { normalizujEmail, poprawnyEmail };

export type Wartosc = string | number | boolean | string[] | Osoba[];
export interface Osoba {
  imie: string;
  nazwisko: string;
  afiliacja: string;
  email?: string;
  kolejnosc?: number;
}
export interface Warunek {
  pole: string;
  rowne?: string | boolean;
  jedenZ?: string[];
  niepuste?: boolean;
}
export interface Opcja {
  wartosc: string;
  etykieta: string;
}
export interface DefPola {
  id: string;
  etykieta: string;
  typ: string;
  wymagane?: boolean;
  maksDlugosc?: number;
  opcje?: Opcja[];
  min?: number;
  maks?: number;
  edytuje?: 'uczestnik' | 'komitet' | 'wszyscy';
  warunek?: Warunek;
  zEmailem?: boolean;
  kolejnosc?: boolean;
  podpowiedz?: string;
  autouzupelnianie?: string;
  /** Pole ustawia strona, nie uczestnik (np. jezyk) – bez kontrolki w formularzu. */
  ukryte?: boolean;
}
export interface Formularz {
  etykieta: string;
  arkusz: string;
  pola: DefPola[];
}
export type IdFormularza = 'uczestnik' | 'wystapienie' | 'propozycja';

export const SCHEMAT = schemat as unknown as {
  wersja: number;
  abstrakt: { typ: string; maksBajtow: number; strony: number };
  formularze: Record<IdFormularza, Formularz>;
};
export const WERSJA = SCHEMAT.wersja;
export const formularz = (id: IdFormularza): Formularz => SCHEMAT.formularze[id];

/** Definicja jednego pola (np. do maxlength i required w formularzu). Brak pola = błąd budowy. */
export function defPola(formularzId: IdFormularza, id: string): DefPola {
  const d = formularz(formularzId).pola.find((x) => x.id === id);
  if (!d) throw new Error(`Brak pola „${id}” w schema/pola.json (${formularzId}).`);
  return d;
}

const K_PL = {
  wymagane: 'To pole jest wymagane.',
  zaDlugie: (n: number) => `Najwyżej ${n} znaków.`,
  email: 'Niepoprawny adres e-mail.',
  opcja: 'Wybierz jedną z podanych możliwości.',
  zgoda: 'To oświadczenie jest wymagane.',
  liczba: 'Podaj liczbę.',
  calkowita: 'Podaj liczbę całkowitą.',
  min: (n: number) => `Najmniej ${n}.`,
  maks: (n: number) => `Najwięcej ${n}.`,
  data: 'Podaj datę w formacie RRRR-MM-DD.',
  nip: 'Niepoprawny NIP (10 cyfr z poprawną sumą kontrolną).',
  msc: 'Kody MSC 2020, np. 35K57 (co najmniej jeden pełny).',
  mscPelny: 'Podaj co najmniej jeden pełny kod MSC 2020, np. 35K57.',
  mscDzial: 'Dział MSC 2020 to dwie cyfry, np. 35.',
  osobyMin: (n: number) => `Podaj co najmniej ${n}${n === 1 ? ' osobę.' : ' osoby.'}`,
  osobyMaks: (n: number) => `Najwyżej ${n}${n === 1 ? ' osoba.' : n < 5 ? ' osoby.' : ' osób.'}`,
  osobaDuplikat: 'Ten adres e-mail powtarza się.',
  sesja: 'Wybierz sesję z listy.',
  nieznane: 'Nieznane pole.',
  tylkoKomitet: 'To pole zmienia tylko komitet.',
  lista: 'Oczekiwano listy.',
  takNie: 'Oczekiwano tak albo nie.',
  tekst: 'Oczekiwano tekstu.',
  dataZakres: (od: string, d: string) => `Wybierz dzień od ${od} do ${d}.`,
  wyjazdPrzedPrzyjazdem: 'Wyjazd nie może być wcześniej niż przyjazd.',
  pdfTyp: 'To nie jest plik PDF.',
  pdfRozmiar: (mb: number) => `Plik jest większy niż ${mb} MB.`,
  pdfStrony: (n: number) => `Plik ma więcej niż jedną stronę (stron: ${n}). Zmieść abstrakt na jednej stronie A4.`,
  pdfPusty: 'Plik jest pusty.',
};

type Komunikaty = typeof K_PL;

/** Te same komunikaty po angielsku (formularze na /en/). */
const K_EN: Komunikaty = {
  wymagane: 'This field is required.',
  zaDlugie: (n: number) => `At most ${n} characters.`,
  email: 'Invalid e-mail address.',
  opcja: 'Choose one of the options.',
  zgoda: 'This statement is required.',
  liczba: 'Enter a number.',
  calkowita: 'Enter a whole number.',
  min: (n: number) => `At least ${n}.`,
  maks: (n: number) => `At most ${n}.`,
  data: 'Enter the date as YYYY-MM-DD.',
  nip: 'Invalid tax ID (10 digits with a correct checksum).',
  msc: 'MSC 2020 codes, e.g. 35K57 (at least one full code).',
  mscPelny: 'Enter at least one full MSC 2020 code, e.g. 35K57.',
  mscDzial: 'An MSC 2020 section is two digits, e.g. 35.',
  osobyMin: (n: number) => `Enter at least ${n} ${n === 1 ? 'person' : 'people'}.`,
  osobyMaks: (n: number) => `At most ${n} ${n === 1 ? 'person' : 'people'}.`,
  osobaDuplikat: 'This e-mail address is repeated.',
  sesja: 'Choose a session from the list.',
  nieznane: 'Unknown field.',
  tylkoKomitet: 'Only the committee can change this field.',
  lista: 'A list was expected.',
  takNie: 'Yes or no was expected.',
  tekst: 'Text was expected.',
  dataZakres: (od: string, d: string) => `Choose a day from ${od} to ${d}.`,
  wyjazdPrzedPrzyjazdem: 'Departure cannot be earlier than arrival.',
  pdfTyp: 'This is not a PDF file.',
  pdfRozmiar: (mb: number) => `The file is larger than ${mb} MB.`,
  pdfStrony: (n: number) => `The file has more than one page (pages: ${n}). Fit the abstract on one A4 page.`,
  pdfPusty: 'The file is empty.',
};

/**
 * Komunikaty błędów w bieżącym języku. Domyślnie po polsku (jak Walidacja.js w backendzie);
 * skrypt formularza na /en/ przełącza je raz, na starcie: jezykKomunikatow('en').
 */
export const K: Komunikaty = { ...K_PL };

export function jezykKomunikatow(jezyk: string | undefined): void {
  Object.assign(K, jezyk === 'en' ? K_EN : K_PL);
}

/* ------------------------------------------------ tekst (jak Tekst.js w backendzie) */

// eslint-disable-next-line no-control-regex
const STEROWANIE_JEDNA_LINIA = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const STEROWANIE_WIELE_LINII = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function oczysc(v: unknown, wieleLinii = false): string {
  let s = String(v ?? '');
  if (wieleLinii) {
    s = s.replace(/\r\n?/g, '\n').replace(STEROWANIE_WIELE_LINII, '');
    return s.replace(/[ \t]+\n/g, '\n').trim();
  }
  return s.replace(STEROWANIE_JEDNA_LINIA, ' ').replace(/\s+/g, ' ').trim();
}

/** Długość w znakach (punktach kodowych), nie w jednostkach UTF-16. */
export const dlugosc = (s: string): number => Array.from(s).length;

/* ------------------------------------------------ pojedyncze pola */
const MSC_PELNY = /^\d{2}[A-Z]\d{2}$/;
const MSC_DOWOLNY = /^\d{2}([A-Z-](\d{2}|xx))?$/;

export const pusta = (v: unknown): boolean =>
  v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && v.length === 0);

export function nipPoprawny(s: string): boolean {
  if (!/^\d{10}$/.test(s)) return false;
  const wagi = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  let suma = 0;
  for (let i = 0; i < 9; i++) suma += wagi[i]! * Number(s.charAt(i));
  return suma % 11 === Number(s.charAt(9));
}

export function warunekSpelniony(w: Warunek | undefined, dane: Record<string, unknown>): boolean {
  if (!w?.pole) return true;
  const v = dane[w.pole];
  if (w.rowne !== undefined) return String(v) === String(w.rowne) || v === w.rowne;
  if (Array.isArray(w.jedenZ)) return w.jedenZ.map(String).includes(String(v));
  if (w.niepuste) return !pusta(v);
  return true;
}

type Wynik = { wartosc: Wartosc } | { blad: string } | { bledyZagniezdzone: Record<string, string> };

function sprawdzTekst(def: DefPola, v: unknown, wieleLinii: boolean): Wynik {
  if (typeof v !== 'string' && typeof v !== 'number') return { blad: K.tekst };
  const s = oczysc(v, wieleLinii);
  if (def.maksDlugosc && dlugosc(s) > def.maksDlugosc) return { blad: K.zaDlugie(def.maksDlugosc) };
  return { wartosc: s };
}

function sprawdzOsoby(def: DefPola, v: unknown): Wynik {
  if (!Array.isArray(v)) return { blad: K.lista };
  const min = def.min ?? 1;
  const maks = def.maks ?? 10;
  if (v.length < min) return { blad: K.osobyMin(min) };
  if (v.length > maks) return { blad: K.osobyMaks(maks) };
  const bledy: Record<string, string> = {};
  let wynik: Osoba[] = [];
  const adresy = new Set<string>();
  v.forEach((surowa: Record<string, unknown> | null, i) => {
    const o = surowa ?? {};
    const w: Osoba = { imie: '', nazwisko: '', afiliacja: '' };
    for (const [klucz, limit] of [
      ['imie', 100],
      ['nazwisko', 100],
      ['afiliacja', 200],
    ] as const) {
      const s = oczysc(typeof o[klucz] === 'string' ? o[klucz] : '');
      if (!s) bledy[`${i}.${klucz}`] = K.wymagane;
      else if (dlugosc(s) > limit) bledy[`${i}.${klucz}`] = K.zaDlugie(limit);
      w[klucz] = s;
    }
    if (def.zEmailem) {
      const e = normalizujEmail(o.email);
      if (!poprawnyEmail(e)) bledy[`${i}.email`] = K.email;
      else if (adresy.has(e)) bledy[`${i}.email`] = K.osobaDuplikat;
      adresy.add(e);
      w.email = e;
    }
    if (def.kolejnosc) {
      const k = Number(o.kolejnosc);
      w.kolejnosc = Number.isFinite(k) ? k : i + 1;
    }
    wynik.push(w);
  });
  if (def.kolejnosc) {
    wynik = wynik
      .map((o, i) => ({ o, i }))
      .sort((a, b) => a.o.kolejnosc! - b.o.kolejnosc! || a.i - b.i)
      .map((x, i) => ({ ...x.o, kolejnosc: i + 1 }));
  }
  if (Object.keys(bledy).length) return { bledyZagniezdzone: bledy };
  return { wartosc: wynik };
}

/** Kody MSC z tekstu („35K57, 35J60”) albo z listy. */
export const kodyMsc = (v: unknown): string[] =>
  (Array.isArray(v) ? v : String(v ?? '').split(/[\s,;]+/)).map((x) => String(x).trim()).filter(Boolean);

function sprawdzMsc(def: DefPola, v: unknown): Wynik {
  const lista = kodyMsc(v);
  const maks = def.maks ?? 5;
  if (lista.length > maks) return { blad: K.maks(maks) };
  if (lista.some((x) => !MSC_DOWOLNY.test(x))) return { blad: K.msc };
  const unikalne = lista.filter((x, i) => lista.indexOf(x) === i);
  if (unikalne.length && !unikalne.some((x) => MSC_PELNY.test(x))) return { blad: K.mscPelny };
  return { wartosc: unikalne };
}

export interface Kontekst {
  /** Identyfikatory sesji do wyboru (sesje_lista). */
  sesje?: string[];
}

export function walidujPole(def: DefPola, v: unknown, kontekst?: Kontekst): Wynik {
  switch (def.typ) {
    case 'tekst-dlugi':
      return sprawdzTekst(def, v, true);
    case 'email': {
      const e = normalizujEmail(v);
      if (def.maksDlugosc && e.length > def.maksDlugosc) return { blad: K.zaDlugie(def.maksDlugosc) };
      return poprawnyEmail(e) ? { wartosc: e } : { blad: K.email };
    }
    case 'wybor': {
      const s = String(v);
      if (def.opcje && !def.opcje.some((o) => o.wartosc === s)) return { blad: K.opcja };
      return { wartosc: s };
    }
    case 'wybor-wiele': {
      if (!Array.isArray(v)) return { blad: K.lista };
      const lista = v.map(String);
      if (def.opcje && lista.some((x) => !def.opcje!.some((o) => o.wartosc === x))) return { blad: K.opcja };
      return { wartosc: lista.filter((x, i) => lista.indexOf(x) === i) };
    }
    case 'zgoda':
    case 'tak-nie':
      return typeof v === 'boolean' ? { wartosc: v } : { blad: K.takNie };
    case 'liczba': {
      const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
      if (String(v).trim() === '' || !Number.isFinite(n)) return { blad: K.liczba };
      if (Math.floor(n) !== n) return { blad: K.calkowita };
      if (def.min !== undefined && n < def.min) return { blad: K.min(def.min) };
      if (def.maks !== undefined && n > def.maks) return { blad: K.maks(def.maks) };
      return { wartosc: n };
    }
    case 'data': {
      const d = typeof v === 'string' ? v.trim() : '';
      return /^\d{4}-\d{2}-\d{2}$/.test(d) ? { wartosc: d } : { blad: K.data };
    }
    case 'nip': {
      const nip = String(v).replace(/[\s-]/g, '').replace(/^PL/i, '');
      return nipPoprawny(nip) ? { wartosc: nip } : { blad: K.nip };
    }
    case 'msc':
      return sprawdzMsc(def, v);
    case 'msc-dzial': {
      const dz = String(v).trim();
      return /^\d{2}$/.test(dz) ? { wartosc: dz } : { blad: K.mscDzial };
    }
    case 'osoby':
      return sprawdzOsoby(def, v);
    case 'sesja': {
      const id = String(v);
      return (kontekst?.sesje ?? []).includes(id) ? { wartosc: id } : { blad: K.sesja };
    }
    default:
      return sprawdzTekst(def, v, false);
  }
}

export interface WynikWalidacji {
  ok: boolean;
  /** id pola (albo „id.n.klucz” dla osób) → komunikat */
  pola: Record<string, string>;
  wartosci: Record<string, Wartosc>;
}

/**
 * pelna – sprawdza też pola wymagane (wysłanie), inaczej tylko podane (szkic);
 * zapisane – obecne wartości (do warunków i pełnej walidacji).
 */
export function waliduj(
  defs: DefPola[],
  dane: Record<string, unknown>,
  opcje: { pelna?: boolean; zapisane?: Record<string, unknown>; kontekst?: Kontekst } = {},
): WynikWalidacji {
  const poId = new Map(defs.map((d) => [d.id, d]));
  const pola: Record<string, string> = {};
  const wartosci: Record<string, Wartosc> = {};

  for (const k of Object.keys(dane)) {
    const d = poId.get(k);
    if (!d) pola[k] = K.nieznane;
    else if ((d.edytuje ?? 'uczestnik') !== 'uczestnik' && d.edytuje !== 'wszyscy') pola[k] = K.tylkoKomitet;
  }

  const razem: Record<string, unknown> = { ...(opcje.zapisane ?? {}) };
  for (const d of defs) {
    if (pola[d.id] || !Object.prototype.hasOwnProperty.call(dane, d.id)) continue;
    const v = dane[d.id];
    if (pusta(v) && d.typ !== 'zgoda' && d.typ !== 'tak-nie') {
      wartosci[d.id] = d.typ === 'wybor-wiele' || d.typ === 'msc' || d.typ === 'osoby' ? [] : '';
      razem[d.id] = wartosci[d.id];
      continue;
    }
    const w = walidujPole(d, v, opcje.kontekst);
    if ('blad' in w) pola[d.id] = w.blad;
    else if ('bledyZagniezdzone' in w) {
      for (const [k, kom] of Object.entries(w.bledyZagniezdzone)) pola[`${d.id}.${k}`] = kom;
    } else {
      wartosci[d.id] = w.wartosc;
      razem[d.id] = w.wartosc;
    }
  }

  for (const d of defs) {
    const aktywne = warunekSpelniony(d.warunek, razem);
    if (!aktywne && Object.prototype.hasOwnProperty.call(wartosci, d.id)) {
      wartosci[d.id] = d.typ === 'zgoda' || d.typ === 'tak-nie' ? false : '';
    }
    if (!opcje.pelna || !aktywne || !d.wymagane || pola[d.id]) continue;
    if (Object.keys(pola).some((k) => k.startsWith(`${d.id}.`))) continue;
    const v = razem[d.id];
    if (d.typ === 'zgoda' ? v !== true : pusta(v)) pola[d.id] = d.typ === 'zgoda' ? K.zgoda : K.wymagane;
  }

  return { ok: Object.keys(pola).length === 0, pola, wartosci };
}

/* ------------------------------------------------ pobyt i abstrakt (kontrakt v3) */

/**
 * Daty pobytu: obie w zakresie od…do (Ustawienia.pobyt_od, pobyt_do), wyjazd nie przed przyjazdem.
 * Daty RRRR-MM-DD porównują się jak tekst. Zwraca błędy po id pól (puste = dobrze).
 */
export function sprawdzPobyt(
  przyjazd: string,
  wyjazd: string,
  zakres: { od: string; do: string; etykietaOd: string; etykietaDo: string },
): Record<string, string> {
  const bledy: Record<string, string> = {};
  const poza = (d: string) => d !== '' && (d < zakres.od || d > zakres.do);
  if (poza(przyjazd)) bledy.przyjazd = K.dataZakres(zakres.etykietaOd, zakres.etykietaDo);
  if (poza(wyjazd)) bledy.wyjazd = K.dataZakres(zakres.etykietaOd, zakres.etykietaDo);
  if (!bledy.wyjazd && przyjazd && wyjazd && wyjazd < przyjazd) bledy.wyjazd = K.wyjazdPrzedPrzyjazdem;
  return bledy;
}

/**
 * Liczba stron PDF-u: wystąpienia „/Type /Page” (bez „/Pages”) – tak samo liczy serwer. 0 = nie wiadomo
 * (np. strony w strumieniach obiektów); wtedy plik przechodzi, a liczbę sprawdzi komitet.
 */
export function stronyPdf(tekst: string): number {
  return (tekst.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}

/**
 * Abstrakt w PDF (tylko podpowiedź w przeglądarce; wiąże sprawdzenie na serwerze). `poczatek` – pierwsze
 * bajty pliku jako tekst (nagłówek %PDF-), `tekst` – cały plik jako tekst latin1 (do liczenia stron).
 */
export function sprawdzPdf(plik: { rozmiar: number; poczatek: string; tekst: string }): string | null {
  const { maksBajtow, strony } = SCHEMAT.abstrakt;
  if (plik.rozmiar === 0) return K.pdfPusty;
  if (!plik.poczatek.startsWith('%PDF-')) return K.pdfTyp;
  if (plik.rozmiar > maksBajtow) return K.pdfRozmiar(Math.round(maksBajtow / 1048576));
  const n = stronyPdf(plik.tekst);
  if (n > strony) return K.pdfStrony(n);
  return null;
}
