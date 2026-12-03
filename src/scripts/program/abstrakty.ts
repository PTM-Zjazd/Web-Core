/**
 * Abstrakty i prelegenci (src/widoki/Abstrakty.astro): wyszukiwanie (bez polskich znaków), filtr
 * typu wystąpienia (także z adresu ?typ=edu), licznik, wybór prelegenta bez przeładowania strony
 * (adres #os-…). Gdy wybrana osoba wypada z wyników – pierwsza z kilkoma wystąpieniami albo pierwsza.
 * Telefon (< 700 px): wiersz rozwija osobę w miejscu – akordeon, otwarta jedna naraz, adres #os-…
 * otwiera tę osobę.
 */
import { liczba } from '../../lib/odmiana';
import { normalizuj } from '../../lib/szukaj';

const korzen = document.querySelector<HTMLElement>('[data-abstrakty]');

if (korzen) {
  const pole = korzen.querySelector<HTMLInputElement>('[data-szukaj]');
  const licznik = korzen.querySelector<HTMLElement>('[data-licznik-wynik]');
  const licznikTel = korzen.querySelector<HTMLElement>('[data-licznik-tel]');
  const formyP = (korzen.dataset.formyP ?? '').split('|');
  const formyW = (korzen.dataset.formyW ?? '').split('|');
  const dopisek = korzen.dataset.dopisek ?? '';
  const wystapienia = [...korzen.querySelectorAll<HTMLElement>('.b-wyst, .bm-w')];
  const telefon = matchMedia('(max-width: 699px)');
  const pusto = korzen.querySelector<HTMLElement>('[data-pusto]');
  const filtry = korzen.querySelector<HTMLElement>('.b-filtry');
  const chipy = [...korzen.querySelectorAll<HTMLButtonElement>('[data-filtr-typ]')];
  const wiersze = [...korzen.querySelectorAll<HTMLElement>('.b-lista li[data-os]')];
  const karty = [...korzen.querySelectorAll<HTMLElement>('.b-karta')];
  const wzor = korzen.dataset.licznik ?? '';
  const wszystkie = korzen.querySelector<HTMLButtonElement>('.b-wszystkie');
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
    if (licznikTel) licznikTel.textContent = `${liczba(osob, formyP)} · ${liczba(wystapien, formyW)} · ${dopisek}`;
    if (pusto) pusto.hidden = osob > 0;
    if (!widoczne.some((w) => w.dataset.os === wybrany)) {
      const nastepny = widoczne.find((w) => (w.dataset.typy ?? '').split(' ').length > 1) ?? widoczne[0];
      wybierz(nastepny?.dataset.os ?? null);
    }
    wystapienia.forEach((a) => a.classList.toggle('poza-filtrem', Boolean(typ) && a.dataset.typ !== typ));
  }

  function filtruj(nowy: string | null): void {
    typ = nowy;
    if (typ) filtry?.setAttribute('data-filtr', typ);
    else filtry?.removeAttribute('data-filtr');
    chipy.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filtrTyp === typ)));
    wszystkie?.setAttribute('aria-pressed', String(!typ));
    odswiez();
  }

  pole?.addEventListener('input', odswiez);
  chipy.forEach((c) => c.addEventListener('click', () => filtruj(typ === c.dataset.filtrTyp ? null : (c.dataset.filtrTyp ?? null))));
  korzen.querySelectorAll<HTMLButtonElement>('[data-filtr-bez]').forEach((b) =>
    b.addEventListener('click', () => {
      filtruj(null);
      // „Wszystkie typy” (komputer) znika po kliknięciu – fokus na pierwszy filtr.
      if (b !== wszystkie) chipy[0]?.focus();
    }),
  );

  /** Telefon: rozwija osobę (zwija pozostałe) albo zwija; adres #os-… tylko przy otwartej osobie. */
  function rozwin(id: string | null, przewin = false): void {
    for (const w of wiersze) {
      const otwarty = w.dataset.os === id;
      w.classList.toggle('bm-otwarty', otwarty);
      w.querySelector('.bm-os')?.setAttribute('aria-expanded', String(otwarty));
      const szcz = w.querySelector<HTMLElement>('.bm-szcz');
      if (szcz) szcz.hidden = !otwarty;
      if (otwarty && przewin) w.scrollIntoView({ block: 'start' });
    }
    if (id) wybierz(id);
    history.replaceState(history.state, '', `${location.pathname}${location.search}${id ? `#os-${id}` : ''}`);
  }

  korzen.addEventListener('click', (e) => {
    const wiersz = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button.bm-os') : null;
    if (wiersz) {
      const id = wiersz.closest<HTMLElement>('li')?.dataset.os ?? null;
      rozwin(wiersz.getAttribute('aria-expanded') === 'true' ? null : id);
      return;
    }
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
  if (zHasha && karty.some((k) => k.dataset.os === zHasha)) {
    wybierz(zHasha);
    if (telefon.matches) {
      rozwin(zHasha, true);
      // Przy odświeżeniu przeglądarka przywraca dawne przewinięcie po wczytaniu – przewiń jeszcze raz.
      if (document.readyState !== 'complete')
        addEventListener('load', () => requestAnimationFrame(() => document.querySelector(`[data-os="${CSS.escape(zHasha)}"]`)?.scrollIntoView({ block: 'start' })), { once: true });
    }
  }
  // Wybrana osoba może być daleko na liście – przewiń samą listę (nie stronę), żeby była widoczna.
  const lista = korzen.querySelector<HTMLElement>('.b-lista');
  const biezacy = wiersze.find((w) => w.dataset.os === wybrany);
  if (lista && biezacy) lista.scrollTop += biezacy.getBoundingClientRect().top - lista.getBoundingClientRect().top - 8;
  const zAdresu = new URLSearchParams(location.search).get('typ');
  if (zAdresu && chipy.some((c) => c.dataset.filtrTyp === zAdresu)) filtruj(zAdresu);
}
