/**
 * Licznik „N dni do Forum” na stronie głównej. Wartość z buildu bywa sprzed doby – skrypt liczy ją
 * na nowo w strefie Europe/Warsaw. Bez JavaScriptu zostaje wartość z buildu.
 */
import { forma } from '../lib/odmiana';

const licznik = document.querySelector<HTMLElement>('[data-licznik]');

function dzisWWarszawie(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const dni = (od: string, doDnia: string) => Math.round((Date.parse(`${doDnia}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000);

if (licznik?.dataset.od && licznik.dataset.do) {
  const dzis = dzisWWarszawie();
  const doStartu = dni(dzis, licznik.dataset.od);
  const doKonca = dni(dzis, licznik.dataset.do);
  licznik.replaceChildren();
  const opis = document.createElement('span');
  opis.className = 'licznik__opis';
  if (doStartu > 0) {
    const liczba = document.createElement('span');
    liczba.className = 'licznik__liczba';
    liczba.textContent = String(doStartu);
    opis.textContent = forma(doStartu, (licznik.dataset.formy ?? '').split('|'));
    licznik.append(liczba, ' ', opis);
  } else {
    opis.textContent = (doKonca >= 0 ? licznik.dataset.trwa : licznik.dataset.minelo) ?? '';
    licznik.append(opis);
  }
}
