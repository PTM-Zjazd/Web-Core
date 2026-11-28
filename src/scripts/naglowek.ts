/**
 * Nagłówek: menu w panelu z prawej, przełącznik trybu ciemnego i przezroczystość nad zdjęciem.
 * Bez JavaScriptu menu otwiera się przez :target (#menu), a nagłówek jest zawsze nieprzezroczysty.
 */
const KLUCZ_TRYBU = 'fmp11-tryb';
const root = document.documentElement;

/* ---------------------------------------------------------------- menu */
const menu = document.querySelector<HTMLElement>('[data-menu]');
const otworz = document.querySelector<HTMLAnchorElement>('[data-menu-otworz]');

if (menu && otworz) {
  const panel: HTMLElement = menu;
  const przycisk: HTMLAnchorElement = otworz;
  const zamykajace = [...document.querySelectorAll<HTMLElement>('[data-menu-zamknij]')];
  const tlo = () => [...document.body.children].filter((el) => el !== panel && !el.matches('.zaslona, dialog')) as HTMLElement[];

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
  // Po przejściu na szerszy ekran menu w panelu znika – zdejmujemy blokadę reszty strony.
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
const ciemny = () => (root.dataset.mode ? root.dataset.mode === 'dark' : systemowyCiemny.matches);

function pokazTryb(): void {
  przyciskTrybu?.setAttribute('aria-pressed', String(ciemny()));
}

przyciskTrybu?.addEventListener('click', () => {
  const nowy = ciemny() ? 'light' : 'dark';
  root.dataset.mode = nowy;
  try {
    localStorage.setItem(KLUCZ_TRYBU, nowy);
  } catch {
    // Bez zapisu wybór działa do przeładowania strony.
  }
  pokazTryb();
});
systemowyCiemny.addEventListener('change', pokazTryb);
pokazTryb();

/* ---------------------------------------------------------------- nagłówek nad zdjęciem */
const naglowek = document.querySelector<HTMLElement>('[data-naglowek]');
const zdjecie = document.querySelector<HTMLElement>('.pierwszy-ekran, .pasek');

if (naglowek?.classList.contains('naglowek--nad-zdjeciem') && zdjecie) {
  const n: HTMLElement = naglowek;
  const z: HTMLElement = zdjecie;
  let klatka = 0;
  const sprawdz = () => {
    const granica = z.getBoundingClientRect().bottom - n.offsetHeight;
    n.classList.toggle('naglowek--przewiniety', granica <= 0);
  };
  addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(sprawdz);
    },
    { passive: true },
  );
  addEventListener('resize', sprawdz);
  sprawdz();
}
