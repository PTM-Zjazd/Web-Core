/**
 * Strona sesji: bloki przesuwane palcem, strzałkami (komputer) i klawiszami ← →.
 * Start: blok z kotwicy (#blok-3), inaczej pierwszy, który jeszcze się nie skończył.
 * W trwającym bloku: minione referaty przygaszone, bieżący z czerwoną kreską, linia „teraz”.
 */
import { minuty, ruchOgraniczony, teraz } from './wspolne';

const korzen = document.querySelector<HTMLElement>('[data-bloki]');
const pasEl = korzen?.querySelector<HTMLElement>('[data-pas]');

if (korzen && pasEl) {
  const pas: HTMLElement = pasEl;
  const bloki = [...pas.querySelectorAll<HTMLElement>('[data-blok]')];
  const wstecz = korzen.querySelector<HTMLButtonElement>('[data-blok-wstecz]')!;
  const dalej = korzen.querySelector<HTMLButtonElement>('[data-blok-dalej]')!;
  const chwila = teraz();
  const koniec = (b: HTMLElement) => `${b.dataset.dzien}T${b.dataset.do}`;
  const terazKlucz = `${chwila.dzien}T${chwila.godzina.padStart(5, '0')}`;

  /* ------------------------------------------------ „teraz” w trwającym bloku */
  for (const blok of bloki) {
    if (blok.dataset.dzien !== chwila.dzien) continue;
    const od = minuty(blok.dataset.od ?? '');
    const doM = minuty(blok.dataset.do ?? '');
    if (chwila.minuty < od || chwila.minuty >= doM) continue;
    for (const r of blok.querySelectorAll<HTMLElement>('[data-referat]')) {
      const a = minuty(r.dataset.od ?? '');
      const b = minuty(r.dataset.do ?? '');
      r.classList.toggle('referat--minal', b <= chwila.minuty);
      r.classList.toggle('referat--trwa', a <= chwila.minuty && chwila.minuty < b);
    }
    const etykieta = blok.querySelector<HTMLElement>('[data-etykieta]');
    if (etykieta) etykieta.textContent = `${etykieta.dataset.etykieta} · ${korzen.dataset.trwa}`;
    const kal = blok.querySelector<HTMLElement>('[data-kal]');
    if (kal) {
      const linia = document.createElement('div');
      linia.className = 'kal__teraz';
      linia.style.setProperty('--od', String(chwila.minuty - od));
      const napis = document.createElement('span');
      napis.textContent = `${korzen.dataset.teraz} ${chwila.godzina}`;
      linia.append(napis);
      kal.append(linia);
    }
  }

  /* ------------------------------------------------ przesuwanie */
  const szerokosc = () => bloki[0]?.getBoundingClientRect().width || pas.clientWidth || 1;
  const indeks = () => Math.round(pas.scrollLeft / szerokosc());
  const strzalki = () => {
    wstecz.disabled = pas.scrollLeft <= 2;
    dalej.disabled = pas.scrollLeft + pas.clientWidth >= pas.scrollWidth - 2;
  };
  const idz = (i: number, plynnie = true) => {
    const cel = Math.max(0, Math.min(bloki.length - 1, i));
    pas.scrollTo({ left: cel * szerokosc(), behavior: plynnie && !ruchOgraniczony() ? 'smooth' : 'auto' });
  };
  let klatka = 0;
  pas.addEventListener('scroll', () => {
    cancelAnimationFrame(klatka);
    klatka = requestAnimationFrame(strzalki);
  }, { passive: true });
  wstecz.addEventListener('click', () => idz(indeks() - 1));
  dalej.addEventListener('click', () => idz(indeks() + 1));
  pas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    idz(indeks() + (e.key === 'ArrowRight' ? 1 : -1));
  });

  const zKotwicy = bloki.findIndex((b) => `#${b.id}` === location.hash);
  const nastepny = bloki.findIndex((b) => koniec(b) > terazKlucz);
  const start = zKotwicy >= 0 ? zKotwicy : nastepny >= 0 ? nastepny : bloki.length - 1;
  let wybrany = start;
  const wyrownaj = () => {
    pas.scrollLeft = wybrany * szerokosc();
    strzalki();
  };
  pas.addEventListener('scrollend', () => (wybrany = indeks()));
  requestAnimationFrame(wyrownaj);
  addEventListener('resize', wyrownaj);
}
