/**
 * Przyciski „Mój plan” (gwiazdki) i licznik planu. Bez JavaScriptu przyciski zostają ukryte.
 *
 * button[data-plan="w001"] – przełącznik z aria-pressed (gwiazdka na karcie).
 * button[data-plan="w001"][data-plan-tekst] – przycisk z widocznym napisem, który się zmienia
 *   (data-etykieta-dodaj / data-etykieta-usun), bez aria-pressed.
 * [data-plan-licznik] – liczba wystąpień w planie (formy w data-formy, oddzielone „|”).
 */
import { forma } from '../lib/odmiana';
import { poZmianie, przelacz, wczytajPlan } from './plan';

function odswiez(): void {
  const plan = new Set(wczytajPlan());
  for (const przycisk of document.querySelectorAll<HTMLButtonElement>('button[data-plan]')) {
    const jest = plan.has(przycisk.dataset.plan ?? '');
    przycisk.hidden = false;
    przycisk.classList.toggle('w-planie', jest);
    if (przycisk.hasAttribute('data-plan-tekst')) {
      const napis = przycisk.querySelector<HTMLElement>('[data-napis]');
      const tekst = jest ? przycisk.dataset.etykietaUsun : przycisk.dataset.etykietaDodaj;
      if (napis && tekst) napis.textContent = tekst;
    } else {
      przycisk.setAttribute('aria-pressed', String(jest));
    }
    przycisk.closest('[data-wpis]')?.classList.toggle('w-planie', jest);
  }
  for (const licznik of document.querySelectorAll<HTMLElement>('[data-plan-licznik]')) {
    const formy = (licznik.dataset.formy ?? '').split('|');
    licznik.textContent = `${plan.size} ${forma(plan.size, formy)}`;
    licznik.hidden = false;
  }
}

document.addEventListener('click', (e) => {
  const przycisk = (e.target as Element | null)?.closest<HTMLButtonElement>('button[data-plan]');
  if (!przycisk?.dataset.plan) return;
  przelacz(przycisk.dataset.plan);
});

poZmianie(odswiez);
// Panel (src/scripts/arkusz.ts) wstawia kopie przycisków – odświeżamy ich stan po otwarciu.
document.addEventListener('arkusz:otwarty', odswiez);
odswiez();
