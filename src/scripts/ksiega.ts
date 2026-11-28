/** Księga abstraktów: filtrowanie listy po wpisanym tekście (bez polskich znaków i wielkości liter). */
import { forma } from '../lib/odmiana';
import { normalizuj } from '../lib/szukaj';

const korzen = document.querySelector<HTMLElement>('[data-ksiega]');

if (korzen) {
  const pole = korzen.querySelector<HTMLInputElement>('[data-pole]')!;
  const licznik = korzen.querySelector<HTMLElement>('[data-licznik]')!;
  const brak = korzen.querySelector<HTMLElement>('[data-brak]')!;
  const wpisy = [...korzen.querySelectorAll<HTMLElement>('[data-szukaj]')];
  const formy = (korzen.dataset.formy ?? '').split('|');
  korzen.querySelector<HTMLElement>('[data-szukajka]')!.hidden = false;

  let czasomierz = 0;
  const filtruj = () => {
    const slowa = normalizuj(pole.value).trim().split(' ').filter(Boolean);
    let ile = 0;
    for (const w of wpisy) {
      const pasuje = slowa.every((s) => w.dataset.szukaj!.includes(s));
      w.hidden = !pasuje;
      if (pasuje) ile++;
    }
    brak.hidden = ile > 0;
    licznik.textContent = slowa.length ? `${ile} ${forma(ile, formy)}` : '';
  };
  pole.addEventListener('input', () => {
    clearTimeout(czasomierz);
    czasomierz = window.setTimeout(filtruj, 120);
  });
  if (pole.value) filtruj();
}
