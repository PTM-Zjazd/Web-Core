/**
 * Oś czasu „Fora i zjazdy od 2006 roku” (src/widoki/OForum.astro): wybór kulki kliknięciem, fokusem
 * i najechaniem, strzałki pod osią i klawisze ←/→ na kulkach; pogrubiony podpis idzie za wyborem,
 * szare podpisy, które by na niego nachodziły, chowają się. Przelicza też „już było” i linię postępu
 * na dziś (HTML z buildu jest aktualny z dokładnością do nocnej przebudowy).
 *
 * Karty: wszystkie wydarzenia obok siebie w poziomym kontenerze ze scroll-snap (najnowsze z prawej,
 * flex row-reverse – bez skryptu widać od razu wybraną, ostatnią kartę). Przesunięcie palcem zmienia
 * wybór na osi; wybór na osi albo strzałka przesuwa kontener. Niewybrane karty są inert (fokus
 * i czytnik widzą tylko wybraną), zmianę ogłasza ukryty region aria-live.
 * Położenia kart liczymy z getBoundingClientRect, a nie ze znaku scrollLeft przy row-reverse.
 */
import { czasDaty, procent, przesuniecie, x, zakryty } from '../lib/os-czasu';
import { dzisWarszawa, ruchOgraniczony } from './wspolne';

interface Wydarzenie {
  kiedy: string;
  nazwa: string;
  link: string | null;
  data: string;
  krotka: string;
}

type Przewin = 'nie' | 'od-razu' | 'plynnie';

const sekcja = document.querySelector<HTMLElement>('[data-os-czasu]');
const zrodlo = document.getElementById('oc-dane');

if (sekcja && zrodlo) {
  const { wydarzenia, xs } = JSON.parse(zrodlo.textContent ?? '{}') as { wydarzenia: Wydarzenie[]; xs: number[] };
  const krotkie = wydarzenia.map((e) => e.krotka);
  const kulki = [...sekcja.querySelectorAll<HTMLButtonElement>('.oc-pkt')];
  const szare = [...sekcja.querySelectorAll<HTMLElement>('[data-szary]')];
  const etykieta = sekcja.querySelector<HTMLElement>('[data-etykieta]');
  const kontener = sekcja.querySelector<HTMLElement>('[data-karty]');
  const karty: HTMLElement[] = [];
  sekcja.querySelectorAll<HTMLElement>('[data-karta]').forEach((k) => (karty[Number(k.dataset.karta)] = k));
  const ogloszenie = sekcja.querySelector<HTMLElement>('[data-ogloszenie]');
  const strzalki = [...sekcja.querySelectorAll<HTMLButtonElement>('[data-krok]')];
  const postep = sekcja.querySelector<HTMLElement>('[data-postep]');
  const dzis = czasDaty(dzisWarszawa());
  let wybrany = Number(sekcja.dataset.wybrany ?? wydarzenia.length - 1);

  kulki.forEach((k, i) => {
    k.disabled = false;
    k.classList.toggle('oc-pkt--bylo', czasDaty(wydarzenia[i]?.data ?? '') <= dzis);
  });
  karty.forEach((k, i) => {
    const typ = k.querySelector<HTMLElement>('[data-typ]');
    if (typ) typ.hidden = czasDaty(wydarzenia[i]?.data ?? '') <= dzis;
  });
  if (postep) postep.style.width = procent(Math.min(x(dzis), 100));

  /** Przesuwa kontener kart tak, żeby karta i wypełniała go w całości. */
  function przewinDo(i: number, plynnie: boolean): void {
    const karta = karty[i];
    if (!kontener || !karta || kontener.clientWidth === 0) return;
    const dx = karta.getBoundingClientRect().left - kontener.getBoundingClientRect().left;
    if (Math.abs(dx) < 1) return;
    // scrollTo, nie scrollBy: przewinięcie względne przy scroll-snap-stop: always staje na pierwszej karcie.
    kontener.scrollTo({ left: kontener.scrollLeft + dx, behavior: plynnie && !ruchOgraniczony() ? 'smooth' : 'instant' });
  }

  /** Karta, która najbardziej wypełnia kontener (po przesunięciu palcem). */
  function widocznaKarta(): number {
    if (!kontener) return wybrany;
    const lewa = kontener.getBoundingClientRect().left;
    let najblizsza = wybrany;
    let odl = Infinity;
    karty.forEach((k, i) => {
      const d = Math.abs(k.getBoundingClientRect().left - lewa);
      if (d < odl) {
        odl = d;
        najblizsza = i;
      }
    });
    return najblizsza;
  }

  function wybierz(i: number, przewin: Przewin = 'od-razu'): void {
    const e = wydarzenia[i];
    if (!e) return;
    const zmiana = i !== wybrany;
    wybrany = i;
    kulki.forEach((k, j) => k.setAttribute('aria-pressed', String(j === i)));
    const xi = xs[i] ?? 0;
    if (etykieta) {
      etykieta.textContent = e.krotka;
      etykieta.style.left = procent(xi);
      etykieta.style.transform = przesuniecie(xi);
    }
    szare.forEach((s) => {
      s.hidden = zakryty(xs, krotkie, Number(s.dataset.szary), i);
    });
    karty.forEach((k, j) => (k.inert = j !== i));
    if (zmiana && ogloszenie) ogloszenie.textContent = `${e.kiedy}: ${e.nazwa}`;
    strzalki.forEach((s) => {
      const cel = i + Number(s.dataset.krok);
      s.setAttribute('aria-disabled', String(cel < 0 || cel >= wydarzenia.length));
    });
    if (przewin !== 'nie') przewinDo(i, przewin === 'plynnie');
  }

  kulki.forEach((k, i) => {
    k.addEventListener('click', () => wybierz(i));
    k.addEventListener('focus', () => wybierz(i));
    k.addEventListener('mouseenter', () => wybierz(i));
    k.addEventListener('keydown', (zd) => {
      const krok = zd.key === 'ArrowRight' ? 1 : zd.key === 'ArrowLeft' ? -1 : 0;
      const cel = kulki[i + krok];
      if (krok && cel) {
        zd.preventDefault();
        cel.focus();
      }
    });
  });
  strzalki.forEach((s) =>
    s.addEventListener('click', () => {
      const cel = wybrany + Number(s.dataset.krok);
      if (cel >= 0 && cel < wydarzenia.length) wybierz(cel, 'plynnie');
    }),
  );

  // Przesunięcie palcem (scroll-snap) – wybór na osi idzie za kontenerem.
  if (kontener) {
    let klatka = 0;
    kontener.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(klatka);
        klatka = requestAnimationFrame(() => {
          if (kontener.clientWidth === 0) return;
          const i = widocznaKarta();
          if (i !== wybrany) wybierz(i, 'nie');
        });
      },
      { passive: true },
    );
    // Obrót telefonu albo zmiana szerokości: ta sama karta.
    window.addEventListener('resize', () => przewinDo(wybrany, false));
  }

  wybierz(wybrany);
}
