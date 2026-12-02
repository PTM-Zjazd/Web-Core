/**
 * Strona „Mój plan” (src/widoki/MojPlan.astro): pokazuje wiersze z planu, dni bez wierszy chowa.
 * Wiersz usunięty przyciskiem zostaje widoczny do odświeżenia strony (można go przywrócić).
 */
import { wczytajPlan } from './plan';

const korzen = document.querySelector<HTMLElement>('[data-moj-plan]');

if (korzen) {
  const wiersze = [...korzen.querySelectorAll<HTMLElement>('.mp-w')];
  const dni = [...korzen.querySelectorAll<HTMLElement>('.mp-dzien')];
  const pusto = korzen.querySelector<HTMLElement>('[data-pusto]');
  const pokazane = new Set<string>();

  function pokaz(): void {
    const plan = wczytajPlan();
    wiersze.forEach((w) => {
      const k = w.dataset.klucz ?? '';
      if (plan.has(k)) pokazane.add(k);
      w.hidden = !pokazane.has(k);
    });
    dni.forEach((d) => (d.hidden = !d.querySelector('.mp-w:not([hidden])')));
    if (pusto) pusto.hidden = pokazane.size > 0;
  }

  pokaz();
  document.addEventListener('plan:zmiana', pokaz);
}
