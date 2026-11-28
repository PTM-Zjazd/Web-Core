/**
 * „Mój plan”: identyfikatory wybranych wystąpień w localStorage tej przeglądarki.
 * Bez logowania i bez wysyłania danych. Gdy przeglądarka nie pozwala zapisać (tryb prywatny,
 * zablokowane ciasteczka), plan działa w pamięci do zamknięcia karty.
 */
const KLUCZ = 'fmp11-moj-plan';
const ZDARZENIE = 'plan:zmiana';
const WZOR_ID = /^[a-z0-9][a-z0-9-]*$/;

let wPamieci: string[] = [];
let pamiecDziala: boolean | undefined;

export function pamiecDostepna(): boolean {
  if (pamiecDziala === undefined) {
    try {
      const probny = `${KLUCZ}-test`;
      localStorage.setItem(probny, '1');
      localStorage.removeItem(probny);
      pamiecDziala = true;
    } catch {
      pamiecDziala = false;
    }
  }
  return pamiecDziala;
}

/** Oczyszcza listę: tylko poprawne identyfikatory, bez powtórzeń. */
export function oczysc(lista: unknown): string[] {
  if (!Array.isArray(lista)) return [];
  return [...new Set(lista.filter((x): x is string => typeof x === 'string' && WZOR_ID.test(x)))];
}

export function wczytajPlan(): string[] {
  if (!pamiecDostepna()) return [...wPamieci];
  try {
    return oczysc(JSON.parse(localStorage.getItem(KLUCZ) ?? '[]'));
  } catch {
    return [];
  }
}

export function zapiszPlan(lista: string[]): void {
  const czysta = oczysc(lista);
  wPamieci = czysta;
  if (pamiecDostepna()) {
    try {
      localStorage.setItem(KLUCZ, JSON.stringify(czysta));
    } catch {
      pamiecDziala = false;
    }
  }
  document.dispatchEvent(new CustomEvent(ZDARZENIE));
}

export function wPlanie(id: string): boolean {
  return wczytajPlan().includes(id);
}

export function przelacz(id: string): boolean {
  const plan = wczytajPlan();
  const jest = plan.includes(id);
  zapiszPlan(jest ? plan.filter((x) => x !== id) : [...plan, id]);
  return !jest;
}

/** Wywołuje funkcję po każdej zmianie planu (także w innej karcie). */
export function poZmianie(funkcja: () => void): void {
  document.addEventListener(ZDARZENIE, funkcja);
  window.addEventListener('storage', (e) => {
    if (e.key === KLUCZ) funkcja();
  });
}
