/**
 * Abstrakty i prelegenci (src/widoki/Abstrakty.astro): wyszukiwanie (bez polskich znaków), filtr
 * typu wystąpienia (także z adresu ?typ=edu), licznik, wybór prelegenta bez przeładowania strony
 * (adres #os-…). Gdy wybrana osoba wypada z wyników – pierwsza z kilkoma wystąpieniami albo pierwsza.
 */
import { normalizuj } from '../../lib/szukaj';

const korzen = document.querySelector<HTMLElement>('[data-abstrakty]');

if (korzen) {
  const pole = korzen.querySelector<HTMLInputElement>('[data-szukaj]');
  const licznik = korzen.querySelector<HTMLElement>('[data-licznik-wynik]');
  const pusto = korzen.querySelector<HTMLElement>('[data-pusto]');
  const filtry = korzen.querySelector<HTMLElement>('.b-filtry');
  const chipy = [...korzen.querySelectorAll<HTMLButtonElement>('[data-filtr-typ]')];
  const wiersze = [...korzen.querySelectorAll<HTMLElement>('.b-lista li[data-os]')];
  const karty = [...korzen.querySelectorAll<HTMLElement>('.b-karta')];
  const wzor = korzen.dataset.licznik ?? '';
  let typ: string | null = null;
  let wybrany = karty.find((k) => k.classList.contains('wybrany'))?.dataset.os ?? null;

  function wybierz(id: string | null): void {
    wybrany = id;
    wiersze.forEach((w) => w.querySelector('.b-os')?.setAttribute('aria-current', String(w.dataset.os === id)));
    karty.forEach((k) => k.classList.toggle('wybrany', k.dataset.os === id));
  }

  function odswiez(): void {
    const q = normalizuj(pole?.value.trim() ?? '');
    let osob = 0;
    let wystapien = 0;
    const widoczne: HTMLElement[] = [];
    for (const w of wiersze) {
      const typy = (w.dataset.typy ?? '').split(' ');
      const pasuje = (!q || (w.dataset.szukaj ?? '').includes(q)) && (!typ || typy.includes(typ));
      w.hidden = !pasuje;
      if (!pasuje) continue;
      widoczne.push(w);
      osob += 1;
      wystapien += typ ? typy.filter((x) => x === typ).length : typy.length;
    }
    if (licznik) licznik.textContent = wzor.replace('{p}', String(osob)).replace('{w}', String(wystapien));
    if (pusto) pusto.hidden = osob > 0;
    if (!widoczne.some((w) => w.dataset.os === wybrany)) {
      const nastepny = widoczne.find((w) => (w.dataset.typy ?? '').split(' ').length > 1) ?? widoczne[0];
      wybierz(nastepny?.dataset.os ?? null);
    }
    karty.forEach((k) => k.querySelectorAll<HTMLElement>('.b-wyst').forEach((a) => a.classList.toggle('poza-filtrem', Boolean(typ) && a.dataset.typ !== typ)));
  }

  function filtruj(nowy: string | null): void {
    typ = nowy;
    if (typ) filtry?.setAttribute('data-filtr', typ);
    else filtry?.removeAttribute('data-filtr');
    chipy.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filtrTyp === typ)));
    odswiez();
  }

  pole?.addEventListener('input', odswiez);
  chipy.forEach((c) => c.addEventListener('click', () => filtruj(typ === c.dataset.filtrTyp ? null : (c.dataset.filtrTyp ?? null))));
  korzen.querySelector('[data-filtr-bez]')?.addEventListener('click', () => {
    filtruj(null);
    chipy[0]?.focus();
  });

  korzen.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a.b-os') : null;
    if (!a) return;
    e.preventDefault();
    const id = a.closest<HTMLElement>('li')?.dataset.os ?? null;
    wybierz(id);
    history.replaceState(null, '', `${location.pathname}${location.search}#os-${id}`);
    // Na telefonie karta jest nad listą – pokaż ją.
    if (matchMedia('(max-width: 860px)').matches) document.getElementById(`os-${id}`)?.scrollIntoView({ block: 'start' });
  });

  const zHasha = location.hash.startsWith('#os-') ? decodeURIComponent(location.hash.slice(4)) : null;
  if (zHasha && karty.some((k) => k.dataset.os === zHasha)) wybierz(zHasha);
  // Wybrana osoba może być daleko na liście – przewiń samą listę (nie stronę), żeby była widoczna.
  const lista = korzen.querySelector<HTMLElement>('.b-lista');
  const biezacy = wiersze.find((w) => w.dataset.os === wybrany);
  if (lista && biezacy) lista.scrollTop += biezacy.getBoundingClientRect().top - lista.getBoundingClientRect().top - 8;
  const zAdresu = new URLSearchParams(location.search).get('typ');
  if (zAdresu && chipy.some((c) => c.dataset.filtrTyp === zAdresu)) filtruj(zAdresu);
}
