/**
 * Kalendarz programu ramowego (src/widoki/Program.astro):
 * - „dziś”, czerwona linia „teraz HH:MM” i czerwona ramka trwającego wydarzenia (czas Forum,
 *   ?teraz=RRRR-MM-DDTGG:MM do podglądu); w panelu sesji równoległych – „Teraz: referat”;
 * - zakładki dni na telefonie (domyślnie dziś, poza Forum – poniedziałek);
 * - legenda jako filtr typów;
 * - panel szczegółów jako okno dialogowe (fokus, Esc, zasłona), także z adresu #w-….
 */
import { minuty, teraz } from '../wspolne';

const kal = document.querySelector<HTMLElement>('[data-kalendarz]');

const DZIEN_MS = 86_400_000;
const PX = 1.5;

/** Indeks dnia Forum (0–4) dla daty RRRR-MM-DD albo null. */
function indeksDnia(poczatek: string, dzien: string): number | null {
  const roznica = Math.round((Date.parse(`${dzien}T12:00:00Z`) - Date.parse(`${poczatek}T12:00:00Z`)) / DZIEN_MS);
  return roznica >= 0 && roznica <= 4 ? roznica : null;
}

if (kal) {
  const poczatek = kal.dataset.poczatek ?? '';
  const zakladki = [...kal.querySelectorAll<HTMLButtonElement>('.kal-dni [role="tab"]')];
  const kolumny = [...kal.querySelectorAll<HTMLElement>('.kal-kol')];
  const glowy = [...kal.querySelectorAll<HTMLElement>('.kal-glowa [data-dzien]')];
  const panele = [...document.querySelectorAll<HTMLElement>('.kp')];
  let wybranyDzien = 0;
  let dzisIndeks: number | null = null;

  /* ------------------------------------------------------------ zakładki dni */
  function wybierzDzien(d: number, fokus = false): void {
    wybranyDzien = d;
    zakladki.forEach((z) => {
      const ten = Number(z.dataset.dzien) === d;
      z.setAttribute('aria-selected', String(ten));
      z.tabIndex = ten ? 0 : -1;
      if (ten && fokus) z.focus();
    });
    kolumny.forEach((k) => k.classList.toggle('on', Number(k.dataset.dzien) === d));
  }

  zakladki.forEach((z) => {
    z.addEventListener('click', () => wybierzDzien(Number(z.dataset.dzien)));
    z.addEventListener('keydown', (e) => {
      const ruch = { ArrowRight: 1, ArrowLeft: -1, Home: -10, End: 10 }[e.key];
      if (ruch === undefined) return;
      e.preventDefault();
      wybierzDzien(Math.min(4, Math.max(0, wybranyDzien + ruch)), true);
    });
  });

  /* ------------------------------------------------------------ teraz */
  function odswiezTeraz(): void {
    const chwila = teraz();
    const d = indeksDnia(poczatek, chwila.dzien);
    const zmianaDnia = d !== dzisIndeks;
    dzisIndeks = d;
    const m = chwila.minuty;

    glowy.forEach((g) => g.classList.toggle('dzis', Number(g.dataset.dzien) === d));
    kolumny.forEach((k) => k.classList.toggle('dzis', Number(k.dataset.dzien) === d));
    zakladki.forEach((z) => {
      const nazwa = z.querySelector<HTMLElement>('[data-nazwa]');
      if (!nazwa) return;
      nazwa.dataset.oryginal ??= nazwa.textContent ?? '';
      nazwa.textContent = Number(z.dataset.dzien) === d ? `${nazwa.dataset.oryginal} · ${kal?.dataset.dzis ?? ''}` : nazwa.dataset.oryginal;
    });
    if (zmianaDnia) wybierzDzien(d ?? 0);

    kal?.querySelectorAll('.kal-teraz').forEach((l) => l.remove());
    if (d !== null && m >= 540 && m <= 1263) {
      const kolumna = kolumny.find((k) => Number(k.dataset.dzien) === d);
      const linia = document.createElement('div');
      linia.className = 'kal-teraz';
      linia.setAttribute('aria-hidden', 'true');
      linia.style.top = `${Math.round((m - 540) * PX + 3)}px`;
      const etykieta = document.createElement('span');
      etykieta.textContent = `${kal?.dataset.teraz ?? ''} ${chwila.godzina}`;
      linia.append(etykieta);
      kolumna?.append(linia);
    }

    const trwa = (el: HTMLElement) => d !== null && Number(el.dataset.dzien) === d && m >= Number(el.dataset.od) && m < Number(el.dataset.do);
    kal?.querySelectorAll<HTMLElement>('.ev').forEach((ev) => ev.classList.toggle('trwa', trwa(ev)));

    panele.forEach((panel) => {
      const blokTrwa = trwa(panel);
      panel.querySelectorAll<HTMLElement>('.k-rw').forEach((wiersz) => {
        const pierwszy = wiersz.querySelector<HTMLElement>('[data-pierwszy]');
        let jest = false;
        wiersz.querySelectorAll<HTMLElement>('[data-ref-od]').forEach((r) => {
          const teraz = blokTrwa && m >= minuty(r.dataset.refOd ?? '') && m < minuty(r.dataset.refDo ?? '');
          r.hidden = !teraz;
          jest ||= teraz;
        });
        if (pierwszy) pierwszy.hidden = jest || blokTrwa;
      });
    });
  }

  odswiezTeraz();
  if (!teraz().symulowana) window.setInterval(odswiezTeraz, 30_000);

  /* ------------------------------------------------------------ legenda */
  const chipy = [...kal.querySelectorAll<HTMLButtonElement>('[data-filtr-typ]')];
  function filtruj(typ: string | null): void {
    if (typ) kal?.setAttribute('data-filtr', typ);
    else kal?.removeAttribute('data-filtr');
    chipy.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filtrTyp === typ)));
  }
  chipy.forEach((c) => c.addEventListener('click', () => filtruj(kal?.dataset.filtr === c.dataset.filtrTyp ? null : (c.dataset.filtrTyp ?? null))));
  kal.querySelector('[data-filtr-bez]')?.addEventListener('click', () => {
    filtruj(null);
    chipy[0]?.focus();
  });

  /* ------------------------------------------------------------ panel */
  let otwarty: HTMLElement | null = null;
  let wyzwalacz: HTMLElement | null = null;

  function otworz(panel: HTMLElement, zrodlo: HTMLElement | null): void {
    if (otwarty && otwarty !== panel) otwarty.classList.remove('otwarty');
    otwarty = panel;
    wyzwalacz = zrodlo;
    panel.classList.add('otwarty');
    const d = Number(panel.dataset.dzien);
    if (!Number.isNaN(d)) wybierzDzien(d);
    if (location.hash !== `#${panel.id}`) history.replaceState(null, '', `#${panel.id}`);
    (panel.querySelector<HTMLElement>('[data-zamknij]') ?? panel).focus();
  }

  function zamknij(): void {
    if (!otwarty) return;
    const panel = otwarty;
    otwarty = null;
    panel.classList.remove('otwarty');
    history.replaceState(null, '', location.pathname + location.search);
    const cel = wyzwalacz ?? kal?.querySelector<HTMLElement>(`[data-panel="${panel.id}"]`) ?? null;
    wyzwalacz = null;
    cel?.focus();
  }

  kal.addEventListener('click', (e) => {
    const ev = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a.ev[data-panel]') : null;
    if (!ev) return;
    const panel = document.getElementById(ev.dataset.panel ?? '');
    if (!panel) return;
    e.preventDefault();
    otworz(panel, ev);
  });

  document.querySelectorAll<HTMLElement>('.kp [data-zamknij], .kp-zaslona').forEach((z) =>
    z.addEventListener('click', (e) => {
      e.preventDefault();
      zamknij();
    }),
  );

  document.addEventListener('keydown', (e) => {
    if (!otwarty) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      zamknij();
      return;
    }
    if (e.key !== 'Tab') return;
    const fokusowalne = [...otwarty.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null);
    const pierwszy = fokusowalne[0];
    const ostatni = fokusowalne.at(-1);
    if (!pierwszy || !ostatni) return;
    if (e.shiftKey && (document.activeElement === pierwszy || document.activeElement === otwarty)) {
      e.preventDefault();
      ostatni.focus();
    } else if (!e.shiftKey && document.activeElement === ostatni) {
      e.preventDefault();
      pierwszy.focus();
    }
  });

  function zAdresu(): void {
    const id = decodeURIComponent(location.hash.slice(1));
    const panel = id.startsWith('w-') ? document.getElementById(id) : null;
    if (panel?.classList.contains('kp')) otworz(panel, kal?.querySelector<HTMLElement>(`[data-panel="${id}"]`) ?? null);
  }
  zAdresu();
  window.addEventListener('hashchange', zAdresu);
}
