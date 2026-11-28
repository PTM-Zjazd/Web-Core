/**
 * Program: dni przesuwane palcem, strzałkami w nagłówku dnia i klawiszami ← →; linia „teraz”
 * na dzisiejszym dniu; w panelu sesji – bieżący referat zamiast pierwszego, gdy blok trwa.
 * Czas: Europe/Warsaw albo ?teraz=2027-09-06T11:47 (podgląd).
 */
import { oznaczTrwajaceBloki } from './bloki-teraz';
import { komputer, ruchOgraniczony, teraz } from './wspolne';

const korzen = document.querySelector<HTMLElement>('[data-program]');
const pas = korzen?.querySelector<HTMLElement>('[data-dni]');

if (korzen && pas) {
  const dniPas: HTMLElement = pas;
  const dni = [...dniPas.querySelectorAll<HTMLElement>('[data-dzien]')];
  const naglowek = korzen.querySelector<HTMLElement>('[data-dzien-naglowek]')!;
  const nazwa = korzen.querySelector<HTMLElement>('[data-dzien-nazwa]')!;
  const wstecz = korzen.querySelector<HTMLButtonElement>('[data-dzien-wstecz]')!;
  const dalej = korzen.querySelector<HTMLButtonElement>('[data-dzien-dalej]')!;
  const chwila = teraz();
  let biezacy = -1;

  /* ------------------------------------------------ linia „teraz” */
  const dzis = dni.findIndex((d) => d.dataset.dzien === chwila.dzien);
  if (dzis >= 0) {
    const dzien = dni[dzis]!;
    dzien.classList.add('dzien--dzis');
    const kal = dzien.querySelector<HTMLElement>('[data-kal]');
    const poczatek = Number(kal?.dataset.os ?? 540);
    const minutOsi = Number(getComputedStyle(kal!).getPropertyValue('--minut')) || 720;
    const odOsi = chwila.minuty - poczatek;
    if (kal && odOsi >= 0 && odOsi <= minutOsi) {
      const linia = document.createElement('div');
      linia.className = 'kal__teraz';
      linia.style.setProperty('--od', String(odOsi));
      const napis = document.createElement('span');
      napis.textContent = `${korzen.dataset.teraz} ${chwila.godzina}`;
      linia.append(napis);
      kal.append(linia);
    }
  }

  oznaczTrwajaceBloki(chwila);

  /* ------------------------------------------------ przesuwanie dni (telefon) */
  naglowek.hidden = false;
  const ustaw = (i: number) => {
    if (i === biezacy) return;
    biezacy = i;
    nazwa.textContent = dni[i]?.dataset.nazwa ?? '';
    wstecz.disabled = i === 0;
    dalej.disabled = i === dni.length - 1;
  };
  const idz = (i: number) => {
    const cel = Math.max(0, Math.min(dni.length - 1, i));
    ustaw(cel);
    dniPas.scrollTo({ left: cel * dniPas.clientWidth, behavior: ruchOgraniczony() ? 'auto' : 'smooth' });
  };
  let klatka = 0;
  dniPas.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(() => {
        if (!komputer() && dniPas.clientWidth) ustaw(Math.round(dniPas.scrollLeft / dniPas.clientWidth));
      });
    },
    { passive: true },
  );
  wstecz.addEventListener('click', () => idz(biezacy - 1));
  dalej.addEventListener('click', () => idz(biezacy + 1));
  dniPas.addEventListener('keydown', (e) => {
    if (komputer() || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    idz(biezacy + (e.key === 'ArrowRight' ? 1 : -1));
  });

  // Start: dzień z kotwicy (#dzien-2027-09-07), dzisiejszy w czasie Forum albo pierwszy.
  const zKotwicy = dni.findIndex((d) => `#${d.id}` === location.hash);
  const start = zKotwicy >= 0 ? zKotwicy : Math.max(0, dzis);
  const wyrownaj = () => {
    if (!komputer() && dniPas.clientWidth) dniPas.scrollLeft = Math.max(0, biezacy) * dniPas.clientWidth;
  };
  ustaw(start);
  requestAnimationFrame(wyrownaj);
  addEventListener('resize', wyrownaj);
}
