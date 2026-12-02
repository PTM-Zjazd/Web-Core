/**
 * Oś czasu „Fora i zjazdy od 2006 roku” (src/widoki/OForum.astro): wybór kulki kliknięciem, fokusem
 * i najechaniem, strzałki pod osią i klawisze ←/→ na kulkach; karta i pogrubiony podpis idą za
 * wyborem, szare podpisy, które by na niego nachodziły, chowają się. Przelicza też „już było”
 * i linię postępu na dziś (HTML z buildu jest aktualny z dokładnością do nocnej przebudowy).
 */
import { czasDaty, procent, przesuniecie, x, zakryty } from '../lib/os-czasu';
import { dzisWarszawa } from './wspolne';

interface Wydarzenie {
  kiedy: string;
  nazwa: string;
  link: string | null;
  data: string;
  krotka: string;
}

const sekcja = document.querySelector<HTMLElement>('[data-os-czasu]');
const zrodlo = document.getElementById('oc-dane');

if (sekcja && zrodlo) {
  const { wydarzenia, xs } = JSON.parse(zrodlo.textContent ?? '{}') as { wydarzenia: Wydarzenie[]; xs: number[] };
  const krotkie = wydarzenia.map((e) => e.krotka);
  const kulki = [...sekcja.querySelectorAll<HTMLButtonElement>('.oc-pkt')];
  const szare = [...sekcja.querySelectorAll<HTMLElement>('[data-szary]')];
  const etykieta = sekcja.querySelector<HTMLElement>('[data-etykieta]');
  const kiedy = sekcja.querySelector<HTMLElement>('[data-kiedy]');
  const nazwa = sekcja.querySelector<HTMLElement>('[data-nazwa]');
  const typ = sekcja.querySelector<HTMLElement>('[data-typ]');
  const link = sekcja.querySelector<HTMLAnchorElement>('[data-link]');
  const strzalki = [...sekcja.querySelectorAll<HTMLButtonElement>('[data-krok]')];
  const postep = sekcja.querySelector<HTMLElement>('[data-postep]');
  const dzis = czasDaty(dzisWarszawa());
  let wybrany = Number(sekcja.dataset.wybrany ?? wydarzenia.length - 1);

  kulki.forEach((k, i) => {
    k.disabled = false;
    k.classList.toggle('oc-pkt--bylo', czasDaty(wydarzenia[i]?.data ?? '') <= dzis);
  });
  if (postep) postep.style.width = procent(Math.min(x(dzis), 100));

  function wybierz(i: number): void {
    const e = wydarzenia[i];
    if (!e) return;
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
    if (kiedy) kiedy.textContent = e.kiedy;
    if (nazwa) nazwa.textContent = e.nazwa;
    if (typ) typ.hidden = czasDaty(e.data) <= dzis;
    if (link) {
      link.hidden = !e.link;
      link.href = e.link ?? '#';
    }
    strzalki.forEach((s) => {
      const cel = i + Number(s.dataset.krok);
      s.setAttribute('aria-disabled', String(cel < 0 || cel >= wydarzenia.length));
    });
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
      if (cel >= 0 && cel < wydarzenia.length) wybierz(cel);
    }),
  );
  wybierz(wybrany);
}
