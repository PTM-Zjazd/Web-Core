/**
 * Podgląd rejestracji i panelu (frontend v4, bez backendu): uczestnik testowy, którego panel widzi
 * każdy po „zalogowaniu”, i klucze pamięci przeglądarki. Bez importów Astro – używają go też skrypty.
 */
export const UCZESTNIK_PODGLADU = {
  nazwa: 'Uczestnik testowy 1',
  afiliacja: 'Uczelnia testowa 1',
  email: 'uczestnik1@example.org',
  numer: '0001',
  referat: 'Referat testowy 1',
} as const;

/** localStorage: szkic formularza rejestracji – czeka do „Zakończ rejestrację” (makieta: „nie przepadnie”). */
export const KLUCZ_SZKICU = 'fmp-rejestracja-szkic';

/** sessionStorage: stan podglądu (adres z formularza/logowania, „rejestracja zakończona”, zapisany referat). */
export const KLUCZ_PODGLADU = 'fmp-podglad';

export interface StanPodgladu {
  email?: string;
  /** Panel otwarty zaraz po rejestracji – komunikat „Rejestracja zakończona”. */
  nowe?: boolean;
  referat?: { tytul: string; pdf: boolean };
}
