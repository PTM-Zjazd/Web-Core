/**
 * „Mój referat” (src/widoki/rejestracja/MojReferat.astro) – sam interfejs:
 * - abstrakt w PDF: wybór albo przeciągnięcie pliku, sprawdzenie w przeglądarce (nagłówek %PDF-,
 *   do 2 MB, jedna strona – limity z schema/pola.json), potem nazwa, rozmiar, Podgląd (plik z dysku
 *   użytkownika), Zmień, Usuń. Plik nigdzie nie jest wysyłany;
 * - „Zapisz referat” sprawdza tytuł, sesję i kody MSC i wraca do panelu ze stanem referatu.
 */
import { formularz as schemat, jezykKomunikatow, sprawdzPdf, stronyPdf, waliduj } from '../../lib/walidacja';
import { UCZESTNIK_PODGLADU as U } from '../../lib/podglad';
import { pokazBledy, podepnijPodglad, przejdz, zapiszPodglad } from './wspolne';

const form = document.querySelector<HTMLFormElement>('[data-referat]');

const locale = document.documentElement.lang === 'en' ? 'en-GB' : 'pl-PL';
const rozmiarTekst = (b: number) =>
  b >= 1048576 ? `${(b / 1048576).toLocaleString(locale, { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

if (form) {
  jezykKomunikatow(document.documentElement.lang);
  const pole = form.querySelector<HTMLInputElement>('[data-pdf-pole]');
  const wybor = form.querySelector<HTMLElement>('[data-pdf-wybor]');
  const ok = form.querySelector<HTMLElement>('[data-pdf-ok]');
  const nazwa = form.querySelector<HTMLElement>('[data-pdf-nazwa]');
  const opis = form.querySelector<HTMLElement>('[data-pdf-opis]');
  const podglad = form.querySelector<HTMLAnchorElement>('[data-pdf-podglad]');
  const blad = form.querySelector<HTMLElement>('[data-blad="abstrakt"]');
  const status = form.querySelector<HTMLElement>('[data-pdf-status]');
  let plik: File | null = null;
  let adres = '';

  const pokazPlik = (f: File | null, strony = 0) => {
    plik = f;
    if (adres) URL.revokeObjectURL(adres);
    adres = f ? URL.createObjectURL(f) : '';
    if (wybor) wybor.hidden = !!f;
    if (ok) ok.hidden = !f;
    // Ukryte pole pliku nie może łapać fokusu, gdy wybrany plik zasłania strefę wyboru.
    if (pole) pole.tabIndex = f ? -1 : 0;
    if (!f) {
      podglad?.removeAttribute('href');
      if (pole) pole.value = '';
      return;
    }
    if (nazwa) nazwa.textContent = f.name;
    if (opis) {
      opis.textContent = [rozmiarTekst(f.size), strony === 1 ? form.dataset.jednaStrona : '', form.dataset.teraz]
        .filter(Boolean)
        .join(' · ');
    }
    if (podglad) podglad.href = adres;
  };

  const zly = (tekst: string) => {
    if (blad) blad.textContent = tekst;
    pole?.setAttribute('aria-invalid', 'true');
    if (pole) pole.value = '';
  };

  async function przyjmij(f: File | undefined): Promise<void> {
    if (!f) return;
    if (blad) blad.textContent = '';
    pole?.removeAttribute('aria-invalid');
    const poczatek = new TextDecoder('latin1').decode(await f.slice(0, 8).arrayBuffer());
    // Najpierw nagłówek i rozmiar – dużego pliku nie czytamy w całości.
    const wstepnie = sprawdzPdf({ rozmiar: f.size, poczatek, tekst: '' });
    if (wstepnie) return zly(wstepnie);
    const tekst = new TextDecoder('latin1').decode(await f.arrayBuffer());
    const problem = sprawdzPdf({ rozmiar: f.size, poczatek, tekst });
    if (problem) return zly(problem);
    pokazPlik(f, stronyPdf(tekst));
    if (status) status.textContent = (form?.dataset.wybrany ?? '').replace('{nazwa}', f.name);
  }

  pole?.addEventListener('change', () => void przyjmij(pole.files?.[0]));

  wybor?.addEventListener('dragover', (z) => {
    z.preventDefault();
    wybor.classList.add('rf-plik--nad');
  });
  wybor?.addEventListener('dragleave', () => wybor.classList.remove('rf-plik--nad'));
  wybor?.addEventListener('drop', (z) => {
    z.preventDefault();
    wybor.classList.remove('rf-plik--nad');
    void przyjmij(z.dataTransfer?.files?.[0]);
  });

  form.querySelector('[data-pdf-zmien]')?.addEventListener('click', () => pole?.click());
  form.querySelector('[data-pdf-usun]')?.addEventListener('click', () => {
    pokazPlik(null);
    if (status) status.textContent = form.dataset.usuniety ?? '';
    pole?.focus();
  });

  podepnijPodglad(form);

  form.addEventListener('submit', (z) => {
    z.preventDefault();
    const wartosc = (nazwaPola: string) => (form.elements.namedItem(nazwaPola) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
    const sesje = [...form.querySelectorAll<HTMLOptionElement>('select[name="sesja_id"] option')].map((o) => o.value).filter(Boolean);
    const [imie = '', ...reszta] = U.nazwa.split(' ');
    const dane = {
      tytul: wartosc('tytul'),
      autorzy: [{ imie, nazwisko: reszta.join(' '), afiliacja: U.afiliacja, kolejnosc: 1 }],
      sesja_id: wartosc('sesja_id'),
      msc: wartosc('msc'),
    };
    const wynik = waliduj(schemat('wystapienie').pola, dane, { pelna: true, kontekst: { sesje } });
    pokazBledy(form, wynik.pola, form.dataset.bledy);
    if (!wynik.ok) return;
    zapiszPodglad({ referat: { tytul: String(wynik.wartosci.tytul ?? dane.tytul), pdf: !!plik } });
    przejdz(form.dataset.cel);
  });
}
