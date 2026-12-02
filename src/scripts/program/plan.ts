/**
 * „Mój plan”: wybrane referaty i wydarzenia zapisane tylko w tej przeglądarce (localStorage),
 * bez logowania. Przełączniki: [data-plan="klucz"], [data-plan-blok="klucz klucz …"] (cały blok
 * sesji). Licznik: [data-plan-licznik] („ · 3”). Elementy [data-w-planie="klucz"] dostają klasę
 * .w-planie. Po każdej zmianie – zdarzenie „plan:zmiana” na document.
 */
const KLUCZ = 'fmp11-plan';

export function wczytajPlan(): Set<string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KLUCZ) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function zapisz(plan: Set<string>): void {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify([...plan]));
  } catch {
    /* Tryb prywatny albo pełna pamięć – plan działa do odświeżenia strony. */
  }
}

let biezacy = wczytajPlan();

function odswiez(): void {
  const plan = biezacy;
  document.querySelectorAll<HTMLElement>('[data-plan]').forEach((b) => {
    b.setAttribute('aria-pressed', String(plan.has(b.dataset.plan ?? '')));
  });
  document.querySelectorAll<HTMLElement>('[data-plan-blok]').forEach((b) => {
    const klucze = (b.dataset.planBlok ?? '').split(' ').filter(Boolean);
    b.setAttribute('aria-pressed', String(klucze.length > 0 && klucze.every((k) => plan.has(k))));
  });
  document.querySelectorAll<HTMLElement>('[data-w-planie]').forEach((el) => {
    el.classList.toggle('w-planie', plan.has(el.dataset.wPlanie ?? ''));
  });
  document.querySelectorAll<HTMLElement>('[data-plan-licznik]').forEach((el) => {
    el.textContent = plan.size > 0 ? ` · ${plan.size}` : '';
  });
  document.dispatchEvent(new CustomEvent('plan:zmiana', { detail: plan }));
}

document.addEventListener('click', (zdarzenie) => {
  const cel = zdarzenie.target instanceof Element ? zdarzenie.target.closest<HTMLElement>('[data-plan], [data-plan-blok]') : null;
  if (!cel) return;
  zdarzenie.preventDefault();
  const plan = wczytajPlan();
  if (cel.dataset.plan !== undefined) {
    const k = cel.dataset.plan;
    if (plan.has(k)) plan.delete(k);
    else plan.add(k);
  } else {
    const klucze = (cel.dataset.planBlok ?? '').split(' ').filter(Boolean);
    const wszystkie = klucze.every((k) => plan.has(k));
    for (const k of klucze) {
      if (wszystkie) plan.delete(k);
      else plan.add(k);
    }
  }
  zapisz(plan);
  biezacy = plan;
  odswiez();
});

window.addEventListener('storage', (e) => {
  if (e.key !== KLUCZ) return;
  biezacy = wczytajPlan();
  odswiez();
});

odswiez();
