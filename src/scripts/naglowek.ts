/**
 * Pasek: menu w panelu z prawej (telefon), przełącznik trybu ciemnego i krótkie komunikaty
 * (np. EN – wersja angielska wkrótce, „podgląd” w Rejestracji).
 * Bez JavaScriptu menu otwiera się przez :target (#menu), a EN prowadzi na stronę zastępczą /en/.
 */
const KLUCZ_MOTYWU = 'fmp11-motyw';
const root = document.documentElement;

/* ---------------------------------------------------------------- menu (telefon) */
const menu = document.querySelector<HTMLElement>('[data-menu]');
const otworz = document.querySelector<HTMLAnchorElement>('[data-menu-otworz]');

if (menu && otworz) {
  const panel: HTMLElement = menu;
  const przycisk: HTMLAnchorElement = otworz;
  const zamykajace = [...document.querySelectorAll<HTMLElement>('[data-menu-zamknij]')];
  const tlo = () => [...document.body.children].filter((el) => el !== panel && !el.matches('.zaslona, dialog, script')) as HTMLElement[];

  const ustaw = (otwarte: boolean, fokusNaPrzycisk = true) => {
    panel.classList.toggle('otwarta', otwarte);
    przycisk.setAttribute('aria-expanded', String(otwarte));
    for (const el of tlo()) el.inert = otwarte;
    if (otwarte) {
      window.setTimeout(() => zamykajace[0]?.focus(), 50);
    } else if (fokusNaPrzycisk) {
      przycisk.focus();
    }
  };

  przycisk.addEventListener('click', (e) => {
    e.preventDefault();
    ustaw(true);
  });
  for (const el of zamykajace) {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      ustaw(false);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('otwarta')) ustaw(false);
  });
  // Po przejściu na szerszy ekran panel znika – zdejmujemy blokadę reszty strony.
  matchMedia('(min-width: 900px)').addEventListener('change', (e) => {
    if (e.matches && panel.classList.contains('otwarta')) ustaw(false, false);
  });
  // Otwarte bez JS przez #menu: zamieniamy na stan z klasą (fokus i Esc działają tak samo).
  if (location.hash === '#menu') {
    history.replaceState(null, '', location.pathname + location.search);
    ustaw(true);
  }
}

/* ---------------------------------------------------------------- tryb ciemny */
const przyciskTrybu = document.querySelector<HTMLButtonElement>('[data-tryb]');
const systemowyCiemny = matchMedia('(prefers-color-scheme: dark)');
const ciemny = () => (root.dataset.motyw ? root.dataset.motyw === 'ciemny' : systemowyCiemny.matches);

function pokazTryb(): void {
  przyciskTrybu?.setAttribute('aria-pressed', String(ciemny()));
}

przyciskTrybu?.addEventListener('click', () => {
  const nowy = ciemny() ? 'jasny' : 'ciemny';
  root.dataset.motyw = nowy;
  try {
    localStorage.setItem(KLUCZ_MOTYWU, nowy);
  } catch {
    // Bez zapisu wybór działa do przeładowania strony.
  }
  pokazTryb();
});
systemowyCiemny.addEventListener('change', pokazTryb);
pokazTryb();

/* ---------------------------------------------------------------- „Do góry” w stopce */
document.querySelector<HTMLAnchorElement>('[data-do-gory]')?.addEventListener('click', (e) => {
  e.preventDefault();
  const plynnie = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: plynnie ? 'smooth' : 'auto' });
  // Fokus wraca na początek strony (pierwszy element: „Przejdź do treści”).
  document.querySelector<HTMLElement>('.pomin')?.focus({ preventScroll: true });
});

/* ---------------------------------------------------------------- komunikaty (dymek na dole) */
const dymek = document.querySelector<HTMLElement>('[data-dymek]');
let zegar = 0;

/** Krótki komunikat na dole ekranu (role=status), znika po 3 s. */
export function pokazKomunikat(tekst: string): void {
  if (!dymek) return;
  dymek.textContent = tekst;
  dymek.classList.add('widoczny');
  window.clearTimeout(zegar);
  zegar = window.setTimeout(() => dymek.classList.remove('widoczny'), 3000);
}

document.addEventListener('click', (e) => {
  const cel = (e.target as Element | null)?.closest<HTMLElement>('[data-komunikat]');
  if (!cel?.dataset.komunikat) return;
  e.preventDefault();
  pokazKomunikat(cel.dataset.komunikat);
});
