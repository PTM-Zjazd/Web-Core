/**
 * Sesja uczestnika w przeglądarce: token w localStorage pod `fmp-sesja` i zapamiętany stan
 * `fmp-stan` ({email, nastepny_krok, oszczedny, zapisano}) – tylko do lekkiego pokazania
 * „Mój panel” i „Twój następny krok” na stronach publicznych bez wołania API.
 *
 * Token trafia wyłącznie do ciała żądań (src/lib/api.ts); nigdy do adresu, logu ani komunikatów.
 * Każdy dostęp do localStorage w try/catch (tryb prywatny, zablokowane ciasteczka).
 */
export const KLUCZ_SESJI = 'fmp-sesja';
export const KLUCZ_STANU = 'fmp-stan';

export interface NastepnyKrok {
  tekst: string;
  termin: string | null;
  link: string | null;
}

export interface ZapisanyStan {
  email: string;
  nastepny_krok: NastepnyKrok | null;
  oszczedny: boolean;
  /** ms od epoki – kiedy stan pobrano z API */
  zapisano: number;
}

function czytaj(klucz: string): string | null {
  try {
    return localStorage.getItem(klucz);
  } catch {
    return null;
  }
}

function zapisz(klucz: string, wartosc: string): boolean {
  try {
    localStorage.setItem(klucz, wartosc);
    return true;
  } catch {
    return false;
  }
}

function usun(klucz: string): void {
  try {
    localStorage.removeItem(klucz);
  } catch {
    /* brak dostępu – nic do usunięcia */
  }
}

/** Token sesji albo null. */
export const token = (): string | null => {
  const t = czytaj(KLUCZ_SESJI);
  return t && /^[\w-]{8,200}$/.test(t) ? t : null;
};

export const zapiszToken = (t: string): boolean => zapisz(KLUCZ_SESJI, t);

export function stanZapisany(): ZapisanyStan | null {
  const surowy = czytaj(KLUCZ_STANU);
  if (!surowy) return null;
  try {
    const s = JSON.parse(surowy) as Partial<ZapisanyStan>;
    if (typeof s.email !== 'string' || typeof s.zapisano !== 'number') return null;
    const k = s.nastepny_krok;
    return {
      email: s.email,
      nastepny_krok:
        k && typeof k.tekst === 'string'
          ? { tekst: k.tekst, termin: typeof k.termin === 'string' ? k.termin : null, link: typeof k.link === 'string' ? k.link : null }
          : null,
      oszczedny: s.oszczedny === true,
      zapisano: s.zapisano,
    };
  } catch {
    return null;
  }
}

/** Zdarzenie na window po zmianie sesji albo stanu w tej karcie („storage” przychodzi tylko z innych kart). */
export const ZDARZENIE_KONTA = 'fmp:konto';
const ogloszZmiane = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ZDARZENIE_KONTA));
};

export function zapiszStan(s: Omit<ZapisanyStan, 'zapisano'>): void {
  zapisz(KLUCZ_STANU, JSON.stringify({ ...s, zapisano: Date.now() }));
  ogloszZmiane();
}

/** Powód przejścia z panelu do logowania: 'sesja_wygasla' | 'brak_sesji' | 'wylogowano' (sessionStorage, jednorazowo). */
export const KLUCZ_POWODU = 'fmp-powod';
/** Nowe konto: panel wita zdaniem, że konto to jeszcze nie rejestracja (sessionStorage, jednorazowo). */
export const KLUCZ_NOWEGO_KONTA = 'fmp-nowe-konto';

export function ustawJednorazowo(klucz: string, wartosc: string): void {
  try {
    sessionStorage.setItem(klucz, wartosc);
  } catch {
    /* tylko uprzejmość – bez sessionStorage nic się nie psuje */
  }
}

export function wezJednorazowo(klucz: string): string | null {
  try {
    const v = sessionStorage.getItem(klucz);
    sessionStorage.removeItem(klucz);
    return v;
  } catch {
    return null;
  }
}

/** Wylogowanie albo wygasła sesja: oba klucze znikają. */
export function wyczysc(): void {
  usun(KLUCZ_SESJI);
  usun(KLUCZ_STANU);
  ogloszZmiane();
}

/** Krótka etykieta urządzenia do listy sesji w Arkuszu, np. „Chrome, Android”. Bez wersji i bez szczegółów. */
export function etykietaUrzadzenia(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  const przegladarka = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Chrome\//.test(ua)
          ? 'Chrome'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'przeglądarka';
  const system = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'inny system';
  return `${przegladarka}, ${system}`;
}
