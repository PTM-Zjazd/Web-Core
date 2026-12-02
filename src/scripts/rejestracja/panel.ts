/**
 * „Mój panel” (src/widoki/rejestracja/MojPanel.astro) – sam interfejs: komunikat „Rejestracja
 * zakończona” zaraz po rejestracji (raz), stan referatu zapisanego w „Mój referat”, „podgląd” przy
 * pozycjach bez strony, „Kopiuj” na karcie Opłata, „Wyloguj” (czyści podgląd).
 */
import { czytajPodglad, podepnijKopiowanie, podepnijPodglad, wyczyscPodglad, zapiszPodglad } from './wspolne';

const korzen = document.querySelector<HTMLElement>('[data-panel]');

if (korzen) {
  const stan = czytajPodglad();

  const sukces = korzen.querySelector<HTMLElement>('[data-sukces]');
  if (sukces && stan.nowe) {
    sukces.hidden = false;
    zapiszPodglad({ nowe: false });
  }

  const referat = stan.referat;
  if (referat) {
    const wiersz = korzen.querySelector<HTMLElement>('[data-stan-referatu]');
    const dd = wiersz?.querySelector('dd');
    if (wiersz && dd) {
      wiersz.classList.replace('rf-stan--brak', referat.pdf ? 'rf-stan--zgloszony' : 'rf-stan--czeka');
      dd.textContent = (referat.pdf ? wiersz.dataset.zgloszony : wiersz.dataset.szkic) ?? dd.textContent;
    }
    const pozycja = korzen.querySelector<HTMLElement>('[data-menu-referat]');
    if (pozycja) {
      const n = pozycja.querySelector('.rf-m-n');
      const o = pozycja.querySelector('.rf-m-o');
      if (n) n.textContent = pozycja.dataset.nJest ?? n.textContent;
      const wzor = referat.pdf ? pozycja.dataset.oJest : pozycja.dataset.oBezPdf;
      if (o && wzor) o.textContent = wzor.replace('{tytul}', referat.tytul);
    }
  }

  korzen.querySelector('[data-wyloguj]')?.addEventListener('click', () => wyczyscPodglad());
  podepnijPodglad(korzen);
  podepnijKopiowanie(korzen);
}
