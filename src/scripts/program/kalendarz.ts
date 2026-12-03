/**
 * Kalendarz programu ramowego (src/widoki/Program.astro):
 * - „dziś”, czerwona linia „teraz HH:MM” i czerwona ramka trwającego wydarzenia (czas Forum,
 *   ?teraz=RRRR-MM-DDTGG:MM do podglądu); w panelu sesji równoległych – „Teraz: referat”;
 * - zakładki dni (700–899 px) i na telefonie „‹ Dzień ›” z kropkami, dni obok siebie w poziomym
 *   kontenerze ze scroll-snap: strzałki i kropki przesuwają, przesunięcie palcem zmienia dzień
 *   w nagłówku (domyślnie dziś, poza Forum – poniedziałek), „Dziś · trwa: … (do HH:MM)”;
 * - legenda jako filtr typów (na telefonie w okienku „Legenda ▾”, popover);
 * - szczegóły wydarzenia: panel z prawej (komputer), na telefonie arkusz z dołu (mało treści,
 *   src/scripts/arkusz.ts) albo pełny ekran z „← Program”.
 *
 * Historia: otwarcie panelu albo arkusza dodaje wpis #w-… (pushState), więc gest i przycisk „wstecz”
 * zamykają panel i zostają w programie; zamknięcie (×, „← Program”, zasłona, Esc, „Zamknij”) cofa
 * ten wpis. Wejście wprost z adresem #w-… otwiera panel, a zamknięcie wtedy usuwa kotwicę (replaceState).
 */
import { oknoArkusza, otworzArkusz, zamknijArkusz } from '../arkusz';
import { minuty, ruchOgraniczony, teraz } from '../wspolne';

const kal = document.querySelector<HTMLElement>('[data-kalendarz]');

const DZIEN_MS = 86_400_000;
const PX = 1.5;
/** Telefon: 46 px na godzinę, siatka zaczyna się 8 px pod górą dnia (Program.astro). */
const PX_TEL = 46 / 60;
const GORA_TEL = 8;
const telefon = matchMedia('(max-width: 699px)');

/** Indeks dnia Forum (0–4) dla daty RRRR-MM-DD albo null. */
function indeksDnia(poczatek: string, dzien: string): number | null {
  const roznica = Math.round((Date.parse(`${dzien}T12:00:00Z`) - Date.parse(`${poczatek}T12:00:00Z`)) / DZIEN_MS);
  return roznica >= 0 && roznica <= 4 ? roznica : null;
}

const godzina = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

if (kal) {
  const korzen: HTMLElement = kal;
  const poczatek = korzen.dataset.poczatek ?? '';
  const zakladki = [...korzen.querySelectorAll<HTMLButtonElement>('.kal-dni [role="tab"]')];
  const kolumny = [...korzen.querySelectorAll<HTMLElement>('.kal-kol')];
  const glowy = [...korzen.querySelectorAll<HTMLElement>('.kal-glowa [data-dzien]')];
  const panele = [...document.querySelectorAll<HTMLElement>('.kp')];
  // Telefon.
  const dniTel = korzen.querySelector<HTMLElement>('[data-kt-dni]');
  const kolTel = [...korzen.querySelectorAll<HTMLElement>('.kt-kol')];
  const kropki = [...korzen.querySelectorAll<HTMLButtonElement>('[data-kt-kropka]')];
  const strzalki = [...korzen.querySelectorAll<HTMLButtonElement>('[data-kt-krok]')];
  const nazwaTel = korzen.querySelector<HTMLElement>('[data-kt-nazwa]');
  const dataTel = korzen.querySelector<HTMLElement>('[data-kt-data]');
  const trwaTel = korzen.querySelector<HTMLElement>('[data-kt-trwa]');
  let wybranyDzien = 0;
  let dzisIndeks: number | null = null;

  /* ------------------------------------------------------------ dni */
  /** Wybór dnia: zakładki (700–899 px), kolumna, nagłówek telefonu; `przewin` – dzień na telefonie. */
  function wybierzDzien(d: number, fokus = false, przewin: 'nie' | 'od-razu' | 'plynnie' = 'od-razu'): void {
    wybranyDzien = d;
    zakladki.forEach((z) => {
      const ten = Number(z.dataset.dzien) === d;
      z.setAttribute('aria-selected', String(ten));
      z.tabIndex = ten ? 0 : -1;
      if (ten && fokus) z.focus();
    });
    kolumny.forEach((k) => k.classList.toggle('on', Number(k.dataset.dzien) === d));
    naglowekTel();
    if (przewin !== 'nie') przewinTel(d, przewin === 'plynnie');
  }

  function naglowekTel(): void {
    const d = wybranyDzien;
    const kropka = kropki[d];
    if (nazwaTel && kropka) nazwaTel.textContent = kropka.dataset.nazwa ?? '';
    if (dataTel && kropka) dataTel.textContent = kropka.dataset.data ?? '';
    kropki.forEach((k, i) => (i === d ? k.setAttribute('aria-current', 'true') : k.removeAttribute('aria-current')));
    strzalki.forEach((s) => {
      const krok = Number(s.dataset.ktKrok);
      s.setAttribute('aria-disabled', String(d + krok < 0 || d + krok > 4));
    });
    linijkaTrwa();
  }

  /** „Dziś · trwa: … (do HH:MM)” pod nagłówkiem telefonu, gdy wybrany dzień to dziś. */
  function linijkaTrwa(): void {
    if (!trwaTel) return;
    if (dzisIndeks === null || wybranyDzien !== dzisIndeks) {
      trwaTel.hidden = true;
      return;
    }
    const ev = kolTel[dzisIndeks]?.querySelector<HTMLElement>('.kt-ev.trwa');
    const tytul = ev?.querySelector('.kt-ev-t, .kt-ev-l b')?.textContent ?? '';
    trwaTel.textContent = ev
      ? (korzen.dataset.dzisTrwa ?? '').replace('{t}', tytul).replace('{g}', godzina(Number(ev.dataset.do)))
      : (korzen.dataset.dzisDuze ?? '');
    trwaTel.hidden = false;
  }

  /** Przesuwa poziomy kontener dni telefonu do dnia d. */
  function przewinTel(d: number, plynnie: boolean): void {
    if (!dniTel || dniTel.clientWidth === 0) return;
    const left = d * dniTel.clientWidth;
    if (Math.abs(dniTel.scrollLeft - left) < 1) return;
    dniTel.scrollTo({ left, behavior: plynnie && !ruchOgraniczony() ? 'smooth' : 'instant' });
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

  strzalki.forEach((s) =>
    s.addEventListener('click', () => {
      const d = wybranyDzien + Number(s.dataset.ktKrok);
      if (d >= 0 && d <= 4) wybierzDzien(d, false, 'plynnie');
    }),
  );
  kropki.forEach((k) => k.addEventListener('click', () => wybierzDzien(Number(k.dataset.ktKropka), false, 'plynnie')));

  // Przesunięcie palcem (scroll-snap) – dzień w nagłówku idzie za kontenerem.
  if (dniTel) {
    const kontener = dniTel;
    let klatka = 0;
    kontener.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(klatka);
        klatka = requestAnimationFrame(() => {
          if (kontener.clientWidth === 0) return;
          const d = Math.min(4, Math.max(0, Math.round(kontener.scrollLeft / kontener.clientWidth)));
          if (d !== wybranyDzien) wybierzDzien(d, false, 'nie');
        });
      },
      { passive: true },
    );
    // Obrót telefonu albo zmiana szerokości: ten sam dzień.
    window.addEventListener('resize', () => przewinTel(wybranyDzien, false));
  }

  /* ------------------------------------------------------------ teraz */
  function odswiezTeraz(): void {
    const chwila = teraz();
    const d = indeksDnia(poczatek, chwila.dzien);
    const zmianaDnia = d !== dzisIndeks;
    dzisIndeks = d;
    const m = chwila.minuty;

    glowy.forEach((g) => g.classList.toggle('dzis', Number(g.dataset.dzien) === d));
    kolumny.forEach((k) => k.classList.toggle('dzis', Number(k.dataset.dzien) === d));
    kropki.forEach((k) => k.classList.toggle('dzis', Number(k.dataset.ktKropka) === d));
    zakladki.forEach((z) => {
      const nazwa = z.querySelector<HTMLElement>('[data-nazwa]');
      if (!nazwa) return;
      nazwa.dataset.oryginal ??= nazwa.textContent ?? '';
      nazwa.textContent = Number(z.dataset.dzien) === d ? `${nazwa.dataset.oryginal} · ${korzen.dataset.dzis ?? ''}` : nazwa.dataset.oryginal;
    });

    korzen.querySelectorAll('.kal-teraz').forEach((l) => l.remove());
    if (d !== null && m >= 540 && m <= 1263) {
      const linia = (top: number, klasa: string) => {
        const el = document.createElement('div');
        el.className = klasa;
        el.setAttribute('aria-hidden', 'true');
        el.style.top = `${top}px`;
        const etykieta = document.createElement('span');
        etykieta.textContent = `${korzen.dataset.teraz ?? ''} ${chwila.godzina}`;
        el.append(etykieta);
        return el;
      };
      kolumny.find((k) => Number(k.dataset.dzien) === d)?.append(linia(Math.round((m - 540) * PX + 3), 'kal-teraz'));
      if (m <= 1260) kolTel.find((k) => Number(k.dataset.dzien) === d)?.append(linia(Math.round((m - 540) * PX_TEL) + GORA_TEL, 'kal-teraz kt-teraz'));
    }

    const trwa = (el: HTMLElement) => d !== null && Number(el.dataset.dzien) === d && m >= Number(el.dataset.od) && m < Number(el.dataset.do);
    korzen.querySelectorAll<HTMLElement>('.ev, .kt-ev').forEach((ev) => ev.classList.toggle('trwa', trwa(ev)));

    panele.forEach((panel) => {
      const blokTrwa = trwa(panel);
      panel.querySelectorAll<HTMLElement>('.k-rw').forEach((wiersz) => {
        const pierwszy = wiersz.querySelector<HTMLElement>('[data-pierwszy]');
        let jest = false;
        wiersz.querySelectorAll<HTMLElement>('[data-ref-od]').forEach((r) => {
          const terazRef = blokTrwa && m >= minuty(r.dataset.refOd ?? '') && m < minuty(r.dataset.refDo ?? '');
          r.hidden = !terazRef;
          jest ||= terazRef;
        });
        if (pierwszy) pierwszy.hidden = jest || blokTrwa;
      });
    });

    if (zmianaDnia && d !== null) wybierzDzien(d);
    else naglowekTel();
  }

  odswiezTeraz();
  if (!teraz().symulowana) window.setInterval(odswiezTeraz, 30_000);

  /* ------------------------------------------------------------ legenda */
  const chipy = [...korzen.querySelectorAll<HTMLButtonElement>('[data-filtr-typ]')];
  function filtruj(typ: string | null): void {
    if (typ) korzen.setAttribute('data-filtr', typ);
    else korzen.removeAttribute('data-filtr');
    chipy.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filtrTyp === typ)));
  }
  chipy.forEach((c) => c.addEventListener('click', () => filtruj(korzen.dataset.filtr === c.dataset.filtrTyp ? null : (c.dataset.filtrTyp ?? null))));
  korzen.querySelector('[data-filtr-bez]')?.addEventListener('click', () => {
    filtruj(null);
    chipy[0]?.focus();
  });

  // Telefon: okienko legendy (popover) pod przyciskiem „Legenda ▾”; zamyka się, gdy strona przewinie się
  // o więcej niż 40 px (spóźnione zdarzenie scroll tuż po dotknięciu przycisku go nie zamyka).
  const legenda = document.getElementById('kal-leg');
  const przyciskLegendy = document.querySelector<HTMLElement>('[popovertarget="kal-leg"]');
  if (legenda && przyciskLegendy) {
    let yOtwarcia = 0;
    legenda.addEventListener('beforetoggle', (e) => {
      if ((e as ToggleEvent).newState !== 'open') return;
      const r = przyciskLegendy.getBoundingClientRect();
      legenda.style.top = `${Math.round(r.bottom + 8)}px`;
      legenda.style.right = `${Math.max(8, Math.round(document.documentElement.clientWidth - r.right))}px`;
      yOtwarcia = window.scrollY;
    });
    window.addEventListener(
      'scroll',
      () => {
        if (legenda.matches(':popover-open') && Math.abs(window.scrollY - yOtwarcia) > 40) legenda.hidePopover();
      },
      { passive: true },
    );
  }

  /* ------------------------------------------------------------ panel i arkusz */
  let otwarte: { id: string; rodzaj: 'panel' | 'arkusz'; panel: HTMLElement } | null = null;
  let wyzwalacz: HTMLElement | null = null;
  /** Otwarcie dodało wpis w historii – zamknięcie go cofa. */
  let wpis = false;

  const adresBezKotwicy = () => location.pathname + location.search;
  /** Wydarzenie widoczne w tej chwili (kafelek telefonu albo komputera) – tu wraca fokus. */
  const kafelek = (id: string) => korzen.querySelector<HTMLElement>(`${telefon.matches ? '.kt-ev' : '.ev'}[data-panel="${id}"]`);
  const widoczne = (el: HTMLElement) => el.offsetParent !== null;

  function pokaz(id: string, zrodlo: HTMLElement | null, nowyWpis: boolean): void {
    const panel = document.getElementById(id);
    if (!panel?.classList.contains('kp')) return;
    if (otwarte) schowaj(false);
    const d = Number(panel.dataset.dzien);
    if (!Number.isNaN(d) && d !== wybranyDzien) wybierzDzien(d);
    wyzwalacz = zrodlo ?? kafelek(id);
    const zrodloArkusza = document.getElementById(`a-${id.slice(2)}`);
    if (telefon.matches && zrodloArkusza && oknoArkusza && otworzArkusz(zrodloArkusza.id, wyzwalacz)) {
      otwarte = { id, rodzaj: 'arkusz', panel };
    } else {
      panel.classList.add('otwarty');
      otwarte = { id, rodzaj: 'panel', panel };
      const zamykacz = [...panel.querySelectorAll<HTMLElement>('[data-zamknij]')].find(widoczne);
      (zamykacz ?? panel).focus();
    }
    if (nowyWpis) {
      history.pushState({ w: id }, '', `#${id}`);
      wpis = true;
    } else {
      wpis = (history.state as { w?: string } | null)?.w === id;
    }
  }

  /** Chowa otwarte okno bez ruszania historii. */
  function schowaj(fokus = true): void {
    if (!otwarte) return;
    const { rodzaj, panel } = otwarte;
    otwarte = null;
    wpis = false;
    if (rodzaj === 'arkusz') zamknijArkusz(); // fokus wraca w arkusz.ts
    else {
      panel.classList.remove('otwarty');
      if (fokus) wyzwalacz?.focus();
    }
    wyzwalacz = null;
  }

  /** Zamknięcie przez użytkownika: cofnięcie dodanego wpisu albo usunięcie kotwicy z adresu. */
  function zamknij(): void {
    if (!otwarte) return;
    if (wpis) {
      history.back(); // popstate → synchronizuj → schowaj
      return;
    }
    schowaj();
    history.replaceState(history.state, '', adresBezKotwicy());
  }

  /** Stan okna zgodny z adresem (wejście z #w-…, „wstecz” i „dalej”). */
  function synchronizuj(): void {
    const kotwica = decodeURIComponent(location.hash.slice(1));
    const id = kotwica.startsWith('w-') ? kotwica : null;
    if (otwarte && otwarte.id !== id) schowaj();
    if (id && !otwarte) pokaz(id, null, false);
  }

  korzen.addEventListener('click', (e) => {
    const ev = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-panel]') : null;
    if (!ev || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    const id = ev.dataset.panel ?? '';
    if (!document.getElementById(id)) return;
    e.preventDefault();
    pokaz(id, ev, true);
  });

  document.querySelectorAll<HTMLElement>('.kp [data-zamknij], .kp-zaslona').forEach((z) =>
    z.addEventListener('click', (e) => {
      e.preventDefault();
      zamknij();
    }),
  );

  // Arkusz zamknięty przez użytkownika (×, „Zamknij”, przyciemnienie, Esc, przeciągnięcie w dół).
  oknoArkusza?.addEventListener('close', () => {
    if (!otwarte || otwarte.rodzaj !== 'arkusz' || oknoArkusza?.open) return;
    const cofnij = wpis;
    otwarte = null;
    wpis = false;
    wyzwalacz = null;
    if (cofnij) history.back();
    else history.replaceState(history.state, '', adresBezKotwicy());
  });

  document.addEventListener('keydown', (e) => {
    if (!otwarte || otwarte.rodzaj !== 'panel') return;
    const panel = otwarte.panel;
    if (e.key === 'Escape') {
      e.preventDefault();
      zamknij();
      return;
    }
    if (e.key !== 'Tab') return;
    const fokusowalne = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(widoczne);
    const pierwszy = fokusowalne[0];
    const ostatni = fokusowalne.at(-1);
    if (!pierwszy || !ostatni) return;
    if (e.shiftKey && (document.activeElement === pierwszy || document.activeElement === panel)) {
      e.preventDefault();
      ostatni.focus();
    } else if (!e.shiftKey && document.activeElement === ostatni) {
      e.preventDefault();
      pierwszy.focus();
    }
  });

  synchronizuj();
  window.addEventListener('popstate', synchronizuj);
  window.addEventListener('hashchange', synchronizuj);
}
