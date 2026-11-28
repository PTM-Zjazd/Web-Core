/**
 * Menu główne.
 * Telefon: przycisk otwiera panel, Esc go zamyka, a fokus krąży w panelu, dopóki jest otwarty.
 * Komputer: grupy <details> zamykają się nawzajem, po Esc, kliknięciu obok i wyjściu fokusu.
 * Bez tego skryptu grupy nadal się rozwijają, a na telefonie działa link do mapy strony.
 */
const PROG_KOMPUTERA = '(min-width: 72rem)';

function widoczneFokusowalne(korzen: HTMLElement): HTMLElement[] {
  return [...korzen.querySelectorAll<HTMLElement>('a[href], summary, button:not([disabled])')].filter(
    (el) => el.getClientRects().length > 0,
  );
}

function inicjuj(naglowek: HTMLElement): void {
  const przycisk = naglowek.querySelector<HTMLButtonElement>('[data-menu-przycisk]');
  const zastepcze = naglowek.querySelector<HTMLElement>('[data-menu-zastepcze]');
  const menu = naglowek.querySelector<HTMLElement>('[data-menu]');
  if (!przycisk || !menu) return;
  const grupy = [...menu.querySelectorAll<HTMLDetailsElement>('[data-menu-grupa]')];
  const komputer = window.matchMedia(PROG_KOMPUTERA);

  przycisk.hidden = false;
  zastepcze?.setAttribute('hidden', '');

  const otwarte = () => naglowek.hasAttribute('data-menu-otwarte');

  function dopasujWysokosc(): void {
    const dol = naglowek.getBoundingClientRect().bottom;
    menu!.style.maxHeight = `${Math.max(200, window.innerHeight - dol)}px`;
  }

  function ustaw(otworz: boolean, oddajFokus: boolean): void {
    naglowek.toggleAttribute('data-menu-otwarte', otworz);
    przycisk!.setAttribute('aria-expanded', String(otworz));
    przycisk!.setAttribute(
      'aria-label',
      (otworz ? przycisk!.dataset.etykietaZamknij : przycisk!.dataset.etykietaOtworz) ?? '',
    );
    document.documentElement.classList.toggle('menu-otwarte', otworz);
    if (otworz) dopasujWysokosc();
    else if (oddajFokus) przycisk!.focus();
  }

  function zamknijGrupy(poza?: HTMLDetailsElement): void {
    for (const g of grupy) if (g !== poza) g.open = false;
  }

  przycisk.addEventListener('click', () => ustaw(!otwarte(), false));

  naglowek.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (otwarte()) {
        e.preventDefault();
        ustaw(false, true);
        return;
      }
      const otwarta = grupy.find((g) => g.open);
      if (otwarta) {
        e.preventDefault();
        otwarta.open = false;
        otwarta.querySelector('summary')?.focus();
      }
      return;
    }
    if (e.key === 'Tab' && otwarte()) {
      // Pułapka fokusu: przycisk i widoczne elementy panelu.
      const elementy = [przycisk, ...widoczneFokusowalne(menu)];
      const i = elementy.indexOf(document.activeElement as HTMLElement);
      const nastepny = e.shiftKey ? (i <= 0 ? elementy.length - 1 : i - 1) : (i + 1) % elementy.length;
      e.preventDefault();
      elementy[nastepny]?.focus();
    }
  });

  for (const g of grupy) {
    g.addEventListener('toggle', () => {
      if (g.open && komputer.matches) zamknijGrupy(g);
    });
    g.addEventListener('focusout', (e) => {
      const cel = e.relatedTarget as Node | null;
      if (komputer.matches && cel && !g.contains(cel)) g.open = false;
    });
  }

  document.addEventListener('click', (e) => {
    const cel = e.target as Node;
    if (komputer.matches && !grupy.some((g) => g.contains(cel))) zamknijGrupy();
  });

  // Link do miejsca na tej samej stronie zamyka panel.
  menu.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest('a');
    if (link && otwarte() && link.hash && link.pathname === location.pathname) ustaw(false, false);
  });

  komputer.addEventListener('change', () => {
    if (komputer.matches && otwarte()) ustaw(false, false);
    zamknijGrupy();
  });
  window.addEventListener('resize', () => {
    if (otwarte()) dopasujWysokosc();
  });
}

const naglowek = document.querySelector<HTMLElement>('[data-naglowek]');
if (naglowek) inicjuj(naglowek);
