/**
 * Rejestracja: podgląd zakładania konta (e-mail → kod; nic nie jest wysyłane ani zapisywane)
 * oraz przeliczenie „za N dni” i obowiązującej stawki na dziś (strefa Forum, ?teraz= do podglądu).
 */
import { forma } from '../lib/odmiana';
import { dzisWarszawa } from './wspolne';

/* ------------------------------------------------ konto (tylko interfejs) */
const konto = document.querySelector<HTMLElement>('[data-konto]');
if (konto) {
  const email = konto.querySelector<HTMLFormElement>('[data-krok="email"]')!;
  const kod = konto.querySelector<HTMLFormElement>('[data-krok="kod"]')!;
  const gotowe = konto.querySelector<HTMLElement>('[data-gotowe]')!;
  konto.querySelector<HTMLElement>('[data-bez-js]')!.hidden = true;
  email.hidden = false;

  email.addEventListener('submit', (e) => {
    e.preventDefault();
    const pole = email.querySelector<HTMLInputElement>('input')!;
    const blad = email.querySelector<HTMLElement>('[data-blad]')!;
    if (!pole.checkValidity()) {
      blad.textContent = pole.validationMessage;
      pole.setAttribute('aria-invalid', 'true');
      pole.focus();
      return;
    }
    blad.textContent = '';
    pole.removeAttribute('aria-invalid');
    kod.querySelector<HTMLElement>('[data-adres]')!.textContent = pole.value.trim();
    email.hidden = true;
    kod.hidden = false;
    kod.querySelector<HTMLInputElement>('input')!.focus();
  });

  kod.addEventListener('submit', (e) => {
    e.preventDefault();
    const pole = kod.querySelector<HTMLInputElement>('input')!;
    const blad = kod.querySelector<HTMLElement>('[data-blad]')!;
    if (!/^\d{6}$/.test(pole.value.trim())) {
      blad.textContent = blad.dataset.trescBledu ?? '';
      pole.setAttribute('aria-invalid', 'true');
      pole.focus();
      return;
    }
    kod.hidden = true;
    gotowe.hidden = false;
    gotowe.focus();
  });
}

/* ------------------------------------------------ terminy i stawka na dziś */
const czas = (d: string) => Date.parse(`${d}T12:00:00Z`);
const dzis = czas(dzisWarszawa());

const terminy = document.querySelector<HTMLElement>('[data-terminy]');
if (terminy) {
  const formy = (terminy.dataset.formy ?? '').split('|');
  for (const wiersz of terminy.querySelectorAll<HTMLElement>('[data-data]')) {
    const minal = czas(wiersz.dataset.do ?? '') < dzis;
    const za = Math.round((czas(wiersz.dataset.data ?? '') - dzis) / 86_400_000);
    wiersz.classList.toggle('minal', minal);
    const pole = wiersz.querySelector<HTMLElement>('[data-ile]');
    if (pole) pole.textContent = minal ? (terminy.dataset.minelo ?? '') : za <= 0 ? (terminy.dataset.dzis ?? '') : `${terminy.dataset.za} ${za} ${forma(za, formy)}`;
  }
}

const tabela = document.querySelector<HTMLElement>('[data-oplaty]');
if (tabela?.dataset.granica) {
  const biezaca = czas(tabela.dataset.granica) >= dzis ? 'nizsza' : 'wyzsza';
  tabela.querySelector('[data-obowiazuje-teraz]')?.remove();
  for (const komorka of tabela.querySelectorAll<HTMLElement>('[data-stawka]')) {
    komorka.classList.toggle('biezaca', komorka.dataset.stawka === biezaca);
  }
  const naglowek = tabela.querySelector<HTMLElement>(`th[data-stawka="${biezaca}"]`);
  if (naglowek) {
    const opis = document.createElement('span');
    opis.className = 'sr-only';
    opis.dataset.obowiazujeTeraz = '';
    opis.textContent = ` (${tabela.dataset.obowiazuje})`;
    naglowek.append(opis);
  }
}
