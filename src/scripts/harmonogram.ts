/**
 * Filtry harmonogramu. Cały program jest w HTML; skrypt tylko ukrywa wpisy i trzyma stan w adresie
 * (?dzien=&sala=&sesja=&msc=&typ=&q=&od=&do=), więc przefiltrowany widok można wysłać linkiem.
 */
import { forma } from '../lib/odmiana';
import { normalizuj } from '../lib/szukaj';

interface Filtry {
  dzien: string;
  sala: string;
  sesja: string;
  msc: string;
  typ: string;
  q: string;
  od: string;
  do: string;
}

const KLUCZE: (keyof Filtry)[] = ['dzien', 'sala', 'sesja', 'msc', 'typ', 'q', 'od', 'do'];
const GODZINA = /^([01]\d|2[0-3]):[0-5]\d$/;

const korzen = document.querySelector<HTMLElement>('[data-filtry-harmonogramu]');
const formularz = korzen?.querySelector<HTMLFormElement>('[data-formularz]');

if (korzen && formularz) {
  const program = document.getElementById('program')!;
  const dni = [...program.querySelectorAll<HTMLElement>('section[data-dzien]')];
  const zakladki = [...korzen.querySelectorAll<HTMLAnchorElement>('a[data-dzien]')];
  const wynik = korzen.querySelector<HTMLElement>('[data-wynik]')!;
  const brak = program.querySelector<HTMLElement>('[data-brak-wynikow]')!;
  const godziny = korzen.querySelector<HTMLElement>('[data-godziny]')!;
  const pole = (nazwa: string) => formularz.elements.namedItem(nazwa) as HTMLInputElement | HTMLSelectElement;

  // Tekst do wyszukiwania: treść karty i nagłówek kolumny (sala, sesja).
  const wpisy = [...program.querySelectorAll<HTMLElement>('[data-wpis]')].map((el) => ({
    el,
    tekst: normalizuj(`${el.textContent ?? ''} ${el.closest('[data-kolumna]')?.querySelector('h3')?.textContent ?? ''}`),
  }));

  const poprawnyDzien = (d: string) => dni.some((s) => s.dataset.dzien === d);

  function zAdresu(): Filtry {
    const q = new URLSearchParams(location.search);
    const f = Object.fromEntries(KLUCZE.map((k) => [k, (q.get(k) ?? '').trim()])) as unknown as Filtry;
    if (!poprawnyDzien(f.dzien)) f.dzien = '';
    if (!GODZINA.test(f.od) || !GODZINA.test(f.do) || f.od >= f.do) f.od = f.do = '';
    return f;
  }

  let filtry = zAdresu();

  /** Ustawia pole; wartość spoza listy (np. ze starego linku) wraca do „wszystkie”. */
  function ustaw(nazwa: string, wartosc: string): string {
    const p = pole(nazwa);
    p.value = wartosc;
    if (p.value !== wartosc) p.value = '';
    return p.value;
  }

  function doFormularza(): void {
    pole('q').value = filtry.q;
    filtry.sala = ustaw('sala', filtry.sala);
    filtry.typ = ustaw('typ', filtry.typ);
    if (!ustaw('sesja', filtry.msc ? `msc:${filtry.msc}` : filtry.sesja)) filtry.sesja = filtry.msc = '';
  }

  function zFormularza(): void {
    const sesja = pole('sesja').value;
    filtry = {
      ...filtry,
      q: pole('q').value.trim(),
      sala: pole('sala').value,
      typ: pole('typ').value,
      sesja: sesja.startsWith('msc:') ? '' : sesja,
      msc: sesja.startsWith('msc:') ? sesja.slice(4) : '',
    };
  }

  function doAdresu(): void {
    const q = new URLSearchParams();
    for (const k of KLUCZE) if (filtry[k]) q.set(k, filtry[k]);
    const szukanie = q.toString();
    const nowy = `${location.pathname}${szukanie ? `?${szukanie}` : ''}${location.hash}`;
    history.replaceState(null, '', nowy);
  }

  const wGodzinach = (el: HTMLElement) =>
    !filtry.od || ((el.dataset.od ?? '') < filtry.do && (el.dataset.do ?? '') > filtry.od);

  let ostatniWynik = '';

  function zastosuj(): void {
    const szukane = normalizuj(filtry.q).split(/\s+/).filter(Boolean);
    const filtrWpisow = Boolean(filtry.sala || filtry.sesja || filtry.msc || filtry.typ || szukane.length);
    let widoczne = 0;

    for (const { el, tekst } of wpisy) {
      const d = el.dataset;
      const pasuje =
        (!filtry.sala || d.sala === filtry.sala) &&
        (!filtry.sesja || d.sesja === filtry.sesja) &&
        (!filtry.msc || (d.msc ?? '').split(' ').includes(filtry.msc)) &&
        (!filtry.typ || d.typ === filtry.typ) &&
        szukane.every((s) => tekst.includes(s)) &&
        wGodzinach(el) &&
        (!filtry.dzien || el.closest<HTMLElement>('section[data-dzien]')?.dataset.dzien === filtry.dzien);
      el.hidden = !pasuje;
      if (pasuje) widoczne++;
    }
    for (const kolumna of program.querySelectorAll<HTMLElement>('[data-kolumna]')) {
      kolumna.hidden = !kolumna.querySelector('[data-wpis]:not([hidden])');
    }
    for (const blok of program.querySelectorAll<HTMLElement>('[data-blok]')) {
      blok.hidden = !blok.querySelector('[data-kolumna]:not([hidden])');
    }
    for (const wydarzenie of program.querySelectorAll<HTMLElement>('[data-wydarzenie]')) {
      wydarzenie.hidden = filtrWpisow || !wGodzinach(wydarzenie);
    }
    for (const dzien of dni) {
      const wybrany = !filtry.dzien || dzien.dataset.dzien === filtry.dzien;
      dzien.hidden = !wybrany || !dzien.querySelector('.wiersz:not([hidden])');
    }
    for (const z of zakladki) {
      const aktywna = z.dataset.dzien === filtry.dzien;
      if (aktywna) z.setAttribute('aria-current', 'true');
      else z.removeAttribute('aria-current');
    }

    godziny.hidden = !filtry.od;
    const zakres = godziny.querySelector('[data-godziny-zakres]');
    if (zakres) zakres.textContent = filtry.od ? `${filtry.od.replace(/^0/, '')}–${filtry.do.replace(/^0/, '')}` : '';

    brak.hidden = widoczne > 0;
    const formy = (wynik.dataset.formy ?? '').split('|');
    const tekst = `${wynik.dataset.pokazano}: ${widoczne} ${forma(widoczne, formy)}`;
    // Komunikat dla czytników ekranu tylko przy zmianie.
    if (tekst !== ostatniWynik) wynik.textContent = ostatniWynik = tekst;
    doAdresu();
  }

  let opoznienie: number | undefined;
  formularz.addEventListener('input', (e) => {
    zFormularza();
    window.clearTimeout(opoznienie);
    if ((e.target as HTMLElement).id === 'f-q') opoznienie = window.setTimeout(zastosuj, 250);
    else zastosuj();
  });
  formularz.addEventListener('submit', (e) => {
    e.preventDefault();
    zFormularza();
    zastosuj();
  });
  formularz.querySelector('[data-wyczysc]')?.addEventListener('click', () => {
    filtry = { dzien: filtry.dzien, sala: '', sesja: '', msc: '', typ: '', q: '', od: '', do: '' };
    doFormularza();
    zastosuj();
    pole('q').focus();
  });
  godziny.querySelector('[data-usun-godziny]')?.addEventListener('click', () => {
    filtry = { ...filtry, od: '', do: '' };
    zastosuj();
  });
  for (const z of zakladki) {
    z.addEventListener('click', (e) => {
      e.preventDefault();
      filtry = { ...filtry, dzien: z.dataset.dzien ?? '' };
      zastosuj();
      const cel = filtry.dzien ? document.getElementById(`dzien-${filtry.dzien}`) : program;
      cel?.scrollIntoView({ block: 'start' });
    });
  }

  formularz.hidden = false;
  for (const el of document.querySelectorAll<HTMLElement>('[data-tylko-js], a[data-dzien=""]')) el.hidden = false;
  doFormularza();
  zastosuj();
}
