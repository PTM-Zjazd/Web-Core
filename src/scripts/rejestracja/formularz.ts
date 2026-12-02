/**
 * Formularz rejestracyjny (src/widoki/rejestracja/Formularz.astro) – sam interfejs:
 * - szkic formularza czeka w tej przeglądarce (localStorage) do „Zakończ rejestrację”, także po
 *   zamknięciu karty; „Popraw adres w formularzu” wraca do wypełnionego formularza;
 * - „Potrzebuję faktury” pokazuje pola nabywcy;
 * - „Wyślij kod potwierdzający” sprawdza pola regułami z schema/pola.json (src/lib/walidacja.ts) i daty
 *   pobytu, a potem przechodzi do „Kod z e-maila”. Nic nie jest wysyłane (backend v3 – później).
 */
import { formularz as schemat, jezykKomunikatow, poprawnyEmail, sprawdzPobyt, waliduj, K, normalizujEmail } from '../../lib/walidacja';
import { czytajSzkic, pokazBledy, przejdz, zapiszPodglad, zapiszSzkic, type Szkic } from './wspolne';

const form = document.querySelector<HTMLFormElement>('[data-formularz-rejestracji]');

if (form) {
  jezykKomunikatow(form.dataset.jezyk);
  const zakres = JSON.parse(form.dataset.zakres ?? '{}') as { od: string; do: string; etykietaOd: string; etykietaDo: string };
  const fakturaPole = form.querySelector<HTMLInputElement>('[data-faktura]');
  const fakturaPola = form.querySelector<HTMLElement>('[data-faktura-pola]');
  const kontrolki = () => [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[name], textarea[name]')];

  const pokazFakture = () => {
    const tak = !!fakturaPole?.checked;
    if (fakturaPola) fakturaPola.hidden = !tak;
    fakturaPole?.setAttribute('aria-expanded', String(tak));
  };

  /* ---- szkic: odtwórz i zapisuj na bieżąco */
  const szkic = czytajSzkic();
  if (szkic) {
    for (const el of kontrolki()) {
      const v = szkic[el.name];
      if (v === undefined) continue;
      if (el instanceof HTMLInputElement && el.type === 'radio') el.checked = el.value === v;
      else if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = v === true;
      else el.value = String(v);
    }
  }
  pokazFakture();

  const stan = (): Szkic => {
    const s: Szkic = {};
    for (const el of kontrolki()) {
      if (el instanceof HTMLInputElement && el.type === 'radio') {
        if (el.checked) s[el.name] = el.value;
      } else if (el instanceof HTMLInputElement && el.type === 'checkbox') s[el.name] = el.checked;
      else s[el.name] = el.value;
    }
    return s;
  };

  let zegar = 0;
  form.addEventListener('input', (z) => {
    const cel = z.target as HTMLElement;
    if (cel === fakturaPole) pokazFakture();
    // Poprawione pole – zdejmij jego błąd.
    const id = cel.dataset.pole ?? cel.closest<HTMLElement>('[data-grupa]')?.dataset.grupa;
    if (id) {
      form.querySelectorAll(`[data-pole="${id}"], [data-grupa="${id}"] input`).forEach((el) => el.removeAttribute('aria-invalid'));
      const blad = form.querySelector<HTMLElement>(`[data-blad="${id}"]`);
      if (blad) blad.textContent = '';
    }
    window.clearTimeout(zegar);
    zegar = window.setTimeout(() => zapiszSzkic(stan()), 300);
  });
  form.addEventListener('change', (z) => {
    if (z.target === fakturaPole) pokazFakture();
    zapiszSzkic(stan());
  });

  /* ---- wysłanie */
  form.addEventListener('submit', (z) => {
    z.preventDefault();
    const s = stan();
    const tekst = (k: string) => String(s[k] ?? '');
    const dane: Record<string, unknown> = {
      imie: tekst('imie'),
      nazwisko: tekst('nazwisko'),
      afiliacja: tekst('afiliacja'),
      stopien: tekst('stopien'),
      kategoria: tekst('kategoria'),
      faktura: s.faktura === true,
      przyjazd: tekst('przyjazd'),
      wyjazd: tekst('wyjazd'),
      wymogi_zywieniowe: tekst('wymogi_zywieniowe'),
      uwagi: tekst('uwagi'),
      jezyk: form.dataset.jezyk ?? 'pl',
    };
    if (s.faktura === true) {
      dane.faktura_nabywca = tekst('faktura_nabywca');
      dane.faktura_nip = tekst('faktura_nip');
      dane.faktura_adres = tekst('faktura_adres');
    }
    // E-mail sprawdzamy osobno: w pola.json zmienia go tylko komitet (w panelu), tu podaje go uczestnik.
    const defs = schemat('uczestnik').pola.filter((d) => d.id !== 'email');
    const wynik = waliduj(defs, dane, { pelna: true });
    const bledy: Record<string, string> = { ...wynik.pola };
    const email = normalizujEmail(s.email);
    if (!email) bledy.email = K.wymagane;
    else if (!poprawnyEmail(email)) bledy.email = K.email;
    Object.assign(bledy, Object.fromEntries(Object.entries(sprawdzPobyt(tekst('przyjazd'), tekst('wyjazd'), zakres)).filter(([k]) => !bledy[k])));

    pokazBledy(form, bledy, form.dataset.bledy);
    if (Object.keys(bledy).length) return;
    zapiszSzkic(s);
    zapiszPodglad({ email, nowe: false });
    przejdz(form.dataset.cel);
  });
}
