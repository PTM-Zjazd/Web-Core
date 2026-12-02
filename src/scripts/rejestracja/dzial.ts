/**
 * Strona działu Rejestracja (src/widoki/Rejestracja.astro): zdanie o terminach i wyróżniona kolumna
 * tabeli opłat przeliczone na dziś (strefa Forum, ?teraz= do podglądu), „Kopiuj” na karcie przelewu.
 */
import { dzisWarszawa } from '../wspolne';
import { podepnijKopiowanie } from './wspolne';

const korzen = document.querySelector<HTMLElement>('[data-rejestracja]');

if (korzen) {
  const { otwarcie = '', koniec = '', nizsza = '', platnosc = '' } = korzen.dataset;
  const dzis = dzisWarszawa();
  const stan = dzis < otwarcie ? 'przed' : dzis > koniec ? 'po' : 'trwa';
  const kolumna = stan !== 'trwa' ? -1 : dzis <= nizsza ? 0 : dzis <= platnosc ? 1 : -1;

  const wstep = korzen.querySelector<HTMLElement>('[data-wstep]');
  if (wstep?.dataset.zdania) {
    const zdania = JSON.parse(wstep.dataset.zdania) as Record<string, string>;
    wstep.textContent = zdania[stan] ?? wstep.textContent;
  }
  korzen.querySelectorAll<HTMLElement>('[data-tabela-oplat] [data-kolumna]').forEach((el) => {
    const biezaca = Number(el.dataset.kolumna) === kolumna;
    el.classList.toggle('rj-biezaca', biezaca);
    const teraz = el.querySelector<HTMLElement>('[data-teraz]');
    if (teraz) teraz.hidden = !biezaca;
  });

  podepnijKopiowanie(korzen);
}
