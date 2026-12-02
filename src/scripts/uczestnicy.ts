/**
 * Uczestnicy (src/widoki/Uczestnicy.astro): wyszukiwanie bez polskich znaków z podświetleniem
 * dopasowania (<mark>, tylko textContent), licznik „N osób” / „Znaleziono: N osób” i kolejność
 * według nazwiska albo afiliacji (przestawienie kafelków bez przeładowania).
 */
import { liczba } from '../lib/odmiana';
import { normalizuj } from '../lib/szukaj';

const korzen = document.querySelector<HTMLElement>('[data-uczestnicy]');
const lista = korzen?.querySelector<HTMLElement>('[data-lista]');

if (korzen && lista) {
  const pole = korzen.querySelector<HTMLInputElement>('[data-szukaj]');
  const licznik = korzen.querySelector<HTMLElement>('[data-licznik]');
  const pusto = korzen.querySelector<HTMLElement>('[data-pusto]');
  const przyciski = [...korzen.querySelectorAll<HTMLButtonElement>('[data-kolejnosc]')];
  const kafelki = [...lista.querySelectorAll<HTMLElement>('li')];
  const wgNazwiska = [...kafelki];
  const wgAfiliacji = [...kafelki].sort((a, b) => Number(a.dataset.afiliacja) - Number(b.dataset.afiliacja));
  const formy = (korzen.dataset.formy ?? '').split('|');
  const formyZnalezione = (korzen.dataset.formyZnalezione ?? '').split('|');
  const znaleziono = korzen.dataset.znaleziono ?? '{n}';
  // Oryginalne teksty pól, w których podświetlamy dopasowanie.
  const teksty = new Map([...lista.querySelectorAll<HTMLElement>('[data-podswietl]')].map((el) => [el, el.textContent ?? '']));

  function podswietl(el: HTMLElement, tekst: string, q: string): void {
    const n = normalizuj(tekst);
    // Podświetlamy tylko, gdy znormalizowany tekst ma tę samą długość (pozycje znaków się zgadzają).
    const i = q && n.length === tekst.length ? n.indexOf(q) : -1;
    if (i < 0) {
      el.textContent = tekst;
      return;
    }
    const mark = document.createElement('mark');
    mark.textContent = tekst.slice(i, i + q.length);
    el.replaceChildren(tekst.slice(0, i), mark, tekst.slice(i + q.length));
  }

  function szukaj(): void {
    const q = normalizuj(pole?.value.trim() ?? '');
    let ile = 0;
    for (const k of kafelki) {
      const pasuje = !q || (k.dataset.szukaj ?? '').includes(q);
      k.hidden = !pasuje;
      if (pasuje) ile += 1;
    }
    teksty.forEach((tekst, el) => podswietl(el, tekst, q));
    if (licznik) licznik.textContent = q ? znaleziono.replace('{n}', liczba(ile, formyZnalezione)) : liczba(kafelki.length, formy);
    if (pusto) pusto.hidden = ile > 0;
  }

  function ustaw(kolejnosc: string): void {
    przyciski.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kolejnosc === kolejnosc)));
    lista!.append(...(kolejnosc === 'afiliacja' ? wgAfiliacji : wgNazwiska));
  }

  pole?.addEventListener('input', szukaj);
  przyciski.forEach((b) => b.addEventListener('click', () => ustaw(b.dataset.kolejnosc ?? 'nazwisko')));
  // Po powrocie „wstecz” przeglądarka może przywrócić wpisany tekst.
  if (pole?.value) szukaj();
}
