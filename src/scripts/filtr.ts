/**
 * Filtrowanie list (Księga abstraktów, Lista uczestników, Prelegenci): wyszukiwarka bez polskich
 * znaków i wielkości liter, opcjonalnie wybór działu MSC, licznik wyników i znikanie pustych grup.
 *
 * Znaczniki: [data-filtr] (korzeń, data-formy – formy liczebnika, opcjonalnie data-uczelnie –
 * wzór „z {u} uczelni”), [data-szukajka] (ukryta bez JS), [data-pole], [data-msc] (select),
 * [data-licznik], [data-brak], [data-grupa] (grupa wpisów), wpisy z data-szukaj (tekst
 * znormalizowany), data-msc-wpisu (działy, np. „35 46”) i data-uczelnia.
 * Bez JavaScriptu lista jest pełna, a pola są ukryte.
 */
import { forma } from '../lib/odmiana';
import { normalizuj } from '../lib/szukaj';

for (const korzen of document.querySelectorAll<HTMLElement>('[data-filtr]')) {
  const pole = korzen.querySelector<HTMLInputElement>('[data-pole]');
  const msc = korzen.querySelector<HTMLSelectElement>('[data-msc]');
  const licznik = korzen.querySelector<HTMLElement>('[data-licznik]');
  const brak = korzen.querySelector<HTMLElement>('[data-brak]');
  const wpisy = [...korzen.querySelectorAll<HTMLElement>('[data-szukaj]')];
  const grupy = [...korzen.querySelectorAll<HTMLElement>('[data-grupa]')];
  const formy = (korzen.dataset.formy ?? '').split('|');
  const wzorUczelni = korzen.dataset.uczelnie;
  for (const el of korzen.querySelectorAll<HTMLElement>('[data-szukajka]')) el.hidden = false;

  const filtruj = () => {
    const slowa = normalizuj(pole?.value ?? '').trim().split(' ').filter(Boolean);
    const dzial = msc?.value ?? '';
    let ile = 0;
    const uczelnie = new Set<string>();
    for (const w of wpisy) {
      const pasuje = slowa.every((s) => w.dataset.szukaj!.includes(s)) && (!dzial || (w.dataset.mscWpisu ?? '').split(' ').includes(dzial));
      w.hidden = !pasuje;
      if (pasuje) {
        ile++;
        if (w.dataset.uczelnia) uczelnie.add(w.dataset.uczelnia);
      }
    }
    for (const g of grupy) g.hidden = !g.querySelector('[data-szukaj]:not([hidden])');
    if (brak) brak.hidden = ile > 0;
    if (licznik) {
      const tekst = `${ile} ${forma(ile, formy)}`;
      licznik.textContent = wzorUczelni && ile > 0 ? `${tekst} ${wzorUczelni.replace('{u}', String(uczelnie.size))}` : tekst;
    }
  };

  let czasomierz = 0;
  pole?.addEventListener('input', () => {
    window.clearTimeout(czasomierz);
    czasomierz = window.setTimeout(filtruj, 120);
  });
  msc?.addEventListener('change', filtruj);
  filtruj();
}
