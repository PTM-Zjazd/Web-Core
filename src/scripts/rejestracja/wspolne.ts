/**
 * Wspólne dla skryptów Rejestracji i panelu (frontend v4 – sam interfejs, bez API): pamięć podglądu
 * w przeglądarce, „Kopiuj”, błędy pól i komunikat „podgląd” przy akcjach bez strony.
 */
import { KLUCZ_PODGLADU, KLUCZ_SZKICU, type StanPodgladu } from '../../lib/podglad';

/* ---------------------------------------------------------------- pamięć */
function czytaj<T>(magazyn: Storage, klucz: string): T | null {
  try {
    const s = magazyn.getItem(klucz);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

function zapisz(magazyn: Storage, klucz: string, wartosc: unknown): void {
  try {
    magazyn.setItem(klucz, JSON.stringify(wartosc));
  } catch {
    // Pamięć zablokowana (np. tryb prywatny z blokadą) – podgląd działa dalej, tylko bez pamięci.
  }
}

export const czytajPodglad = (): StanPodgladu => czytaj<StanPodgladu>(sessionStorage, KLUCZ_PODGLADU) ?? {};

export function zapiszPodglad(zmiana: Partial<StanPodgladu>): void {
  zapisz(sessionStorage, KLUCZ_PODGLADU, { ...czytajPodglad(), ...zmiana });
}

export function wyczyscPodglad(): void {
  try {
    sessionStorage.removeItem(KLUCZ_PODGLADU);
  } catch {
    /* jw. */
  }
}

export type Szkic = Record<string, string | boolean>;
export const czytajSzkic = (): Szkic | null => czytaj<Szkic>(localStorage, KLUCZ_SZKICU);
export const zapiszSzkic = (s: Szkic): void => zapisz(localStorage, KLUCZ_SZKICU, s);

export function usunSzkic(): void {
  try {
    localStorage.removeItem(KLUCZ_SZKICU);
  } catch {
    /* jw. */
  }
}

/* ---------------------------------------------------------------- kod z e-maila */
/** Kod: 6 cyfr (spacje i myślniki z wklejenia pomijamy). */
export const kodPoprawny = (s: string): boolean => /^\d{6}$/.test(s.replace(/[\s-]/g, ''));

/* ---------------------------------------------------------------- błędy pól */
/**
 * Pokazuje błędy pod polami (element [data-blad=id], kontrolka [data-pole=id] albo grupa
 * [data-grupa=id]) i podsumowanie [data-podsumowanie]; fokus na pierwsze złe pole. Puste – czyści.
 */
export function pokazBledy(formularz: HTMLFormElement, bledy: Record<string, string>, podsumowanie?: string): void {
  formularz.querySelectorAll<HTMLElement>('[data-blad]').forEach((el) => {
    el.textContent = bledy[el.dataset.blad ?? ''] ?? '';
  });
  formularz.querySelectorAll<HTMLElement>('[data-pole], [data-grupa] input').forEach((el) => {
    const id = el.dataset.pole ?? el.closest<HTMLElement>('[data-grupa]')?.dataset.grupa ?? '';
    if (bledy[id]) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  });
  const ile = Object.keys(bledy).length;
  const zbiorczy = formularz.querySelector<HTMLElement>('[data-podsumowanie]');
  if (zbiorczy) {
    zbiorczy.hidden = ile === 0 || !podsumowanie;
    zbiorczy.textContent = ile && podsumowanie ? podsumowanie.replace('{n}', String(ile)) : '';
  }
  if (!ile) return;
  const pierwszy = formularz.querySelector<HTMLElement>('[aria-invalid="true"]');
  pierwszy?.focus();
}

/* ---------------------------------------------------------------- kopiuj */
/** Przyciski [data-kopiuj=id] kopiują tekst elementu #id; napis „Skopiowano” na 2 s i komunikat dla czytników. */
export function podepnijKopiowanie(korzen: ParentNode = document): void {
  const status = korzen.querySelector<HTMLElement>('[data-kopiuj-status]');
  korzen.querySelectorAll<HTMLButtonElement>('[data-kopiuj]').forEach((przycisk) => {
    const napis = przycisk.textContent ?? '';
    let zegar = 0;
    przycisk.addEventListener('click', async () => {
      const tekst = document.getElementById(przycisk.dataset.kopiuj ?? '')?.textContent?.trim() ?? '';
      let ok = false;
      try {
        await navigator.clipboard.writeText(tekst);
        ok = true;
      } catch {
        ok = false;
      }
      if (status) status.textContent = (ok ? status.dataset.skopiowano : status.dataset.blad) ?? '';
      if (!ok) return;
      przycisk.textContent = status?.dataset.skopiowano ?? napis;
      window.clearTimeout(zegar);
      zegar = window.setTimeout(() => {
        przycisk.textContent = napis;
      }, 2000);
    });
  });
}

/* ---------------------------------------------------------------- podgląd */
/** Przyciski [data-podglad] (akcje bez strony w podglądzie) – komunikat w najbliższym [data-podglad-status]. */
export function podepnijPodglad(korzen: ParentNode = document): void {
  korzen.querySelectorAll<HTMLButtonElement>('[data-podglad]').forEach((przycisk) => {
    przycisk.addEventListener('click', () => {
      const status =
        przycisk.closest('section, form')?.querySelector<HTMLElement>('[data-podglad-status]') ??
        document.querySelector<HTMLElement>('[data-podglad-status]');
      if (status) status.textContent = przycisk.dataset.podglad ?? '';
    });
  });
}

/** Przejście na inną stronę podglądu. */
export function przejdz(adres: string | undefined): void {
  if (adres) window.location.assign(adres);
}
