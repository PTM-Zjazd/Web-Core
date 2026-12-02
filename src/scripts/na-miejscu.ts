/**
 * Pobyt › Na miejscu (src/widoki/pobyt/NaMiejscu.astro): w dniach Forum karta „Teraz” i „Co teraz
 * w salach” pokazują bieżący czas (Europe/Warsaw, ?teraz=RRRR-MM-DDTGG:MM do podglądu), odświeżane
 * co pół minuty. Poza Forum zostaje podgląd z buildu.
 */
import { godzina, karta, type NapisyKarty, type WpisDnia } from '../lib/na-miejscu';
import { teraz } from './wspolne';

interface Dane {
  poczatek: string;
  dni: WpisDnia[][];
  nazwyDni: string[];
  napisy: NapisyKarty & { teraz: string };
}

const DZIEN_MS = 86_400_000;
const zrodlo = document.getElementById('nm-dane');
const kartaEl = document.querySelector<HTMLElement>('[data-nm]');
const saleEl = document.querySelector<HTMLElement>('[data-nm-sale]');

if (zrodlo && kartaEl && saleEl) {
  const dane = JSON.parse(zrodlo.textContent ?? '{}') as Dane;
  const el = <T extends HTMLElement = HTMLElement>(s: string, w: ParentNode = kartaEl) => w.querySelector<T>(s);
  const wiersze = el('[data-nm-wiersze]', saleEl);
  // Tekst linku „Sesja” z wiersza z buildu (bez części tylko dla czytników).
  const sesjaTekst = saleEl.querySelector('.pd-a')?.firstChild?.textContent?.trim() || 'Sesja';

  const dzienForum = (dzien: string): number | null => {
    const d = Math.round((Date.parse(`${dzien}T12:00:00Z`) - Date.parse(`${dane.poczatek}T12:00:00Z`)) / DZIEN_MS);
    return d >= 0 && d < dane.dni.length ? d : null;
  };

  const ustaw = (s: string, tekst: string) => {
    const x = el(s);
    if (!x) return;
    x.textContent = tekst;
    x.hidden = !tekst;
  };

  function odswiez(): void {
    const chwila = teraz();
    const d = dzienForum(chwila.dzien);
    if (d === null) return;
    const k = karta(dane.dni[d] ?? [], chwila.minuty, dane.napisy);
    ustaw('[data-nm-kiedy]', `${dane.napisy.teraz} · ${dane.nazwyDni[d] ?? ''}, ${godzina(chwila.minuty)}`);
    ustaw('[data-nm-t]', k.tytul);
    ustaw('[data-nm-g]', k.gdzie);
    ustaw('[data-nm-z]', k.zostalo);
    const pasek = el('[data-nm-pasek]');
    if (pasek) {
      pasek.hidden = k.proc === null;
      pasek.setAttribute('aria-label', k.procOpis);
      const wypelnienie = pasek.firstElementChild as HTMLElement | null;
      if (wypelnienie) wypelnienie.style.width = `${k.proc ?? 0}%`;
    }
    const nast = el('[data-nm-n]');
    const nastB = nast?.querySelector('b');
    if (nast && nastB) {
      nastB.textContent = k.nastepne ?? '';
      nast.hidden = !k.nastepne;
    }

    saleEl!.hidden = k.sale.length === 0;
    wiersze?.replaceChildren(
      ...k.sale.map((s) => {
        const li = document.createElement('li');
        li.className = 'pd-w';
        const sala = document.createElement('span');
        sala.className = 'pd-k';
        sala.textContent = s.sala;
        const tresc = document.createElement('span');
        const v = document.createElement('span');
        v.className = 'pd-v';
        v.textContent = s.t;
        tresc.append(v);
        if (s.d) {
          const dd = document.createElement('span');
          dd.className = 'pd-d';
          dd.textContent = s.d;
          tresc.append(dd);
        }
        const akcje = document.createElement('span');
        akcje.className = 'pd-akcje';
        const a = document.createElement('a');
        a.className = 'pd-a';
        a.href = s.href;
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = `: ${s.sesja}`;
        a.append(sesjaTekst, sr);
        akcje.append(a);
        li.append(sala, tresc, akcje);
        return li;
      }),
    );
  }

  odswiez();
  if (dzienForum(teraz().dzien) !== null && !new URLSearchParams(location.search).has('teraz')) {
    setInterval(odswiez, 30_000);
  }
}
