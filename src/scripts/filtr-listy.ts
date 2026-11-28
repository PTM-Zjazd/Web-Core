/**
 * Wyszukiwarka nad listą (wystąpienia, uczestnicy). Lista jest w HTML; skrypt ukrywa elementy
 * i puste grupy, liczy wynik i trzyma zapytanie w adresie (?q=).
 *
 * [data-filtr-listy]       – korzeń; formularz z polem input[name=q] (ukryty bez JS)
 * [data-filtr-element]     – element listy (tekst do szukania: jego treść)
 * [data-filtr-grupa]       – grupa elementów (np. litera, dzień), ukrywana gdy pusta
 * [data-filtr-wynik]       – komunikat o liczbie wyników (data-formy „1|2–4|5+”, data-pokazano)
 * [data-filtr-brak]        – komunikat „nic nie pasuje”
 */
import { forma } from '../lib/odmiana';
import { normalizuj } from '../lib/szukaj';

for (const korzen of document.querySelectorAll<HTMLElement>('[data-filtr-listy]')) {
  const formularz = korzen.querySelector('form');
  const pole = formularz?.querySelector<HTMLInputElement>('input[name=q]');
  if (!formularz || !pole) continue;

  const elementy = [...korzen.querySelectorAll<HTMLElement>('[data-filtr-element]')].map((el) => ({
    el,
    tekst: normalizuj(el.textContent ?? ''),
  }));
  const grupy = [...korzen.querySelectorAll<HTMLElement>('[data-filtr-grupa]')];
  const wynik = korzen.querySelector<HTMLElement>('[data-filtr-wynik]');
  const brak = korzen.querySelector<HTMLElement>('[data-filtr-brak]');
  let ostatni = '';

  const zastosuj = () => {
    const slowa = normalizuj(pole.value).split(' ').filter(Boolean);
    let widoczne = 0;
    for (const { el, tekst } of elementy) {
      const pasuje = slowa.every((s) => tekst.includes(s));
      el.hidden = !pasuje;
      if (pasuje) widoczne++;
    }
    for (const g of grupy) g.hidden = !g.querySelector('[data-filtr-element]:not([hidden])');
    if (brak) brak.hidden = widoczne > 0;
    if (wynik) {
      const tekst = `${wynik.dataset.pokazano}: ${widoczne} ${forma(widoczne, (wynik.dataset.formy ?? '').split('|'))}`;
      if (tekst !== ostatni) wynik.textContent = ostatni = tekst;
    }
    const adres = new URL(location.href);
    if (pole.value.trim()) adres.searchParams.set('q', pole.value.trim());
    else adres.searchParams.delete('q');
    history.replaceState(null, '', adres);
  };

  let opoznienie: number | undefined;
  pole.addEventListener('input', () => {
    window.clearTimeout(opoznienie);
    opoznienie = window.setTimeout(zastosuj, 200);
  });
  formularz.addEventListener('submit', (e) => {
    e.preventDefault();
    zastosuj();
  });

  pole.value = new URLSearchParams(location.search).get('q') ?? '';
  formularz.hidden = false;
  if (pole.value) zastosuj();
}
