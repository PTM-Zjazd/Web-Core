/**
 * „Panel uczestnika” – logowanie kodem (src/widoki/rejestracja/Logowanie.astro) – sam interfejs:
 * krok 1 – adres (zaczynający się od „nowy” → brak zgłoszenia, inny → krok 2); krok 2 – kod 6 cyfr
 * → Mój panel. „Użyj innego adresu” wraca do kroku 1. Nic nie jest wysyłane.
 */
import { normalizujEmail, poprawnyEmail } from '../../lib/walidacja';
import { kodPoprawny, przejdz, zapiszPodglad } from './wspolne';

const korzen = document.querySelector<HTMLElement>('[data-logowanie]');

if (korzen) {
  const krok1 = korzen.querySelector<HTMLElement>('[data-krok="1"]');
  const krok2 = korzen.querySelector<HTMLElement>('[data-krok="2"]');
  const formEmail = korzen.querySelector<HTMLFormElement>('[data-logowanie-email]');
  const formKod = korzen.querySelector<HTMLFormElement>('[data-logowanie-kod]');
  const poleEmail = korzen.querySelector<HTMLInputElement>('#rf-lm');
  const poleKod = korzen.querySelector<HTMLInputElement>('#rf-lk');
  const brak = korzen.querySelector<HTMLElement>('[data-brak]');
  const wyslano = korzen.querySelector<HTMLElement>('[data-wyslano]');

  const blad = (pole: HTMLInputElement | null, tekst: string) => {
    if (!pole) return;
    const el = korzen.querySelector<HTMLElement>(`#${pole.id}-blad`);
    if (el) el.textContent = tekst;
    if (tekst) pole.setAttribute('aria-invalid', 'true');
    else pole.removeAttribute('aria-invalid');
  };

  formEmail?.addEventListener('submit', (z) => {
    z.preventDefault();
    const email = normalizujEmail(poleEmail?.value);
    if (brak) brak.hidden = true;
    if (!email || !poprawnyEmail(email)) {
      blad(poleEmail, (email ? formEmail.dataset.zly : formEmail.dataset.wymagany) ?? '');
      poleEmail?.focus();
      return;
    }
    blad(poleEmail, '');
    // Podgląd: „nowy…” udaje adres bez zgłoszenia.
    if (/^nowy/i.test(email)) {
      if (brak) brak.hidden = false;
      return;
    }
    zapiszPodglad({ email });
    if (wyslano?.dataset.wzor) {
      const [przed = '', po = ''] = wyslano.dataset.wzor.split('{email}');
      const b = document.createElement('b');
      b.textContent = email;
      wyslano.replaceChildren(przed, b, po);
    }
    if (krok1) krok1.hidden = true;
    if (krok2) krok2.hidden = false;
    poleKod?.focus();
  });

  korzen.querySelector('[data-inny-adres]')?.addEventListener('click', () => {
    if (krok2) krok2.hidden = true;
    if (krok1) krok1.hidden = false;
    blad(poleKod, '');
    poleEmail?.focus();
  });

  formKod?.addEventListener('submit', (z) => {
    z.preventDefault();
    if (!kodPoprawny(poleKod?.value ?? '')) {
      blad(poleKod, formKod.dataset.format ?? '');
      poleKod?.focus();
      return;
    }
    zapiszPodglad({ nowe: false });
    przejdz(korzen.dataset.cel);
  });
}
