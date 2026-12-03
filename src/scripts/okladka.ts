/**
 * Okładka strony głównej i próg (frontend v5). Zachowanie jak funkcja prog() w prototypie
 * (Budowa/v5/prototyp-motyw.html) – tutaj kółko na komputerze też działa i nie ma skryptu w linii.
 *
 * Urządzenia dotykowe (hover: none i pointer: coarse) – osobny moduł src/scripts/okladka-dotyk.ts,
 * mechanika jak w IM UWr (Budowa/v5/wzory-im-uwr/przejazd.ts): palec przesuwa treść transformem, okno
 * się nie przewija, a po dojeździe okładka znika z układu. Ten plik niżej to komputer (kółko, gładzik,
 * klawisze, mysz): przewija się całe okno.
 *
 * Dwa stany: okładka (okno na samej górze, html.na-okladce) i treść (od „O wydarzeniu” w dół).
 * - Kółko, gładzik, przeciąganie myszą i palec na okładce przesuwają widok z oporem 0,55 (za progiem
 *   połowa oporu); strzałka „↓ O wydarzeniu” jaśnieje i podjeżdża (--postep), za progiem obraca grot
 *   (.za-progiem).
 * - Próg: 1/3 wysokości okna drogi kółka albo palca. Za progiem strona dojeżdża (400 ms) do „O wydarzeniu”
 *   (góra sekcji pod paskiem), przed progiem wraca (300 ms). Nigdy nie zatrzymuje się w połowie.
 * - Z góry treści w górę (kółko, PageUp, strzałka w górę, Shift+spacja) – na tej samej zasadzie na okładkę.
 *   Przewijanie treści w górę (rozpęd kółka, gładzika, palca, PageUp) zatrzymuje się na górze treści.
 *   Home – od razu na okładkę.
 * - PageDown, spacja, strzałka w dół i „↓ O wydarzeniu” na okładce – od razu do treści.
 * - Przewinięcie „z zewnątrz” (palec nad treścią, pasek przewijania, szukanie w stronie, czytnik): w spoczynku
 *   rozstrzyga ta sama granica – dalej niż próg od stanu wyjściowego: drugi stan, bliżej: powrót.
 * - Fokus z klawiatury przechodzący między okładką a treścią – skok bez animacji.
 * - prefers-reduced-motion: przesunięcie za kółkiem i palcem zostaje, dojazd i powrót bez animacji.
 * - Okładka nie mieści się w oknie (bardzo niskie okno, telefon w poziomie): bez progu, zwykłe przewijanie.
 * - Zmiana wysokości okna, która nie przesuwa góry treści, niczego nie poprawia.
 * Na okładce touch-action: pinch-zoom (glowna.css, klasa html.na-okladce), więc palec przesuwa okładkę
 * tylko przez ten skrypt. Bez JavaScriptu: zwykłe przewijanie, „↓ O wydarzeniu” to kotwica.
 */
import { nieboNaPlotnie } from './niebo-plotno';
import { okladkaDotyk } from './okladka-dotyk';

const okladka = document.querySelector<HTMLElement>('[data-okladka]');
const zaOkladka = document.querySelector<HTMLElement>('[data-za-okladka]');
const DOTYK = matchMedia('(hover: none) and (pointer: coarse)').matches;

/* TYMCZASOWE (grudzień 2026) – ?test=plotno: na telefonie mapa nieba obraca się na płótnie
   (niebo-plotno.ts) w docelowym tempie (pełny obrót w 8 min); ?test=plotno-szybko – w 30 s, żeby było go widać. */
const figNieba = okladka?.querySelector<HTMLElement>('.okl__niebo');
const testNieba = new URLSearchParams(location.search).get('test');
if (figNieba && (testNieba === 'plotno' || testNieba === 'plotno-szybko') && matchMedia('(max-width: 699px)').matches) {
  nieboNaPlotnie(figNieba, testNieba === 'plotno' ? 480_000 : 30_000);
}

if (okladka && zaOkladka && DOTYK) okladkaDotyk(okladka, zaOkladka);
else if (okladka && zaOkladka) {
  const okl: HTMLElement = okladka;
  const cel: HTMLElement = zaOkladka;
  const html = document.documentElement;
  const pasek = document.querySelector<HTMLElement>('.pasek');
  const naglowekCelu = cel.querySelector<HTMLElement>('h2[tabindex]') ?? cel;
  const BEZ_RUCHU = matchMedia('(prefers-reduced-motion: reduce)');
  const PROG = 1 / 3; // drogi, × wysokość okna
  const OPOR = 0.55;
  const ODJAZD = 400; // ms
  const POWROT = 300; // ms
  const KOLKO = 180; // ms przerwy kończącej ruch kółka
  const SPOCZYNEK = 160; // ms bez przewijania
  const CISZA = 200; // ms – po dojeździe ogon rozpędu gładzika nie przewija dalej

  let naOkl = true;
  let jedzie = false;
  let raf = 0;
  let kolko: { d: number; t: number } | null = null;
  let ruch: { id: number; y0: number; d: number; aktywny: boolean } | null = null;
  let tlumKlik = false;
  let cichoDo = 0;
  let palce = 0;
  let wcisniety = false;
  let straz = 0;
  let poprzY = window.scrollY;
  let poprzT = 0;
  let klawiszT = -Infinity;

  const teraz = () => performance.now();
  /** Górna krawędź w układzie strony – bez przesunięć z animacji wejścia (offsetTop pomija transform). */
  const krawedz = (el: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };
  /** Położenie okna, w którym „O wydarzeniu” zaczyna się tuż pod paskiem. */
  const T0 = () => Math.max(0, krawedz(cel) - (pasek?.offsetHeight ?? 0));
  const Tp = () => PROG * window.innerHeight;
  const dalej = okl.querySelector<HTMLElement>('[data-dalej]');
  /** Okładka mieści się w oknie (strzałka „↓ O wydarzeniu” jest widoczna) – tylko wtedy jest próg. */
  const czynny = () => !dalej || krawedz(dalej) + dalej.offsetHeight <= window.innerHeight + 1;
  const menuOtwarte = () => !!document.querySelector('[data-menu].otwarta');
  const efekt = (d: number) => {
    const p = Tp();
    return d <= p ? d * OPOR : p * OPOR + (d - p) * OPOR * 0.5;
  };
  const przewin = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });

  const ustawStan = (tak: boolean) => {
    naOkl = tak;
    html.classList.toggle('na-okladce', tak && czynny());
  };
  const postep = (d: number) => {
    okl.style.setProperty('--postep', Math.max(0, Math.min(1, d / Tp())).toFixed(3));
    okl.classList.toggle('za-progiem', d >= Tp());
  };
  /** d – droga kółka albo palca od stanu wyjściowego (w stronę drugiego stanu). */
  const przesun = (d: number) => {
    d = Math.max(0, d);
    const t0 = T0();
    const e = Math.min(efekt(d), t0);
    przewin(naOkl ? e : t0 - e);
    postep(d);
  };

  /** Jazda (dojazd albo powrót) – w tym czasie kółko, klawisze i palec nic nie robią (html.okl-jedzie). */
  const ustawJazde = (tak: boolean) => {
    jedzie = tak;
    html.classList.toggle('okl-jedzie', tak);
  };
  function przewinDo(y: number, ms: number, gotowe?: () => void) {
    cancelAnimationFrame(raf);
    if (BEZ_RUCHU.matches || ms <= 0) {
      przewin(y);
      ustawJazde(false);
      gotowe?.();
      return;
    }
    const y0 = window.scrollY;
    const t0 = teraz();
    ustawJazde(true);
    const krok = (t: number) => {
      const u = Math.max(0, Math.min(1, (t - t0) / ms));
      przewin(y0 + (y - y0) * (1 - (1 - u) ** 3));
      if (u < 1) raf = requestAnimationFrame(krok);
      else {
        ustawJazde(false);
        gotowe?.();
      }
    };
    raf = requestAnimationFrame(krok);
  }

  function jedz(doOkl: boolean, natychmiast = false) {
    if (kolko) clearTimeout(kolko.t);
    kolko = null;
    clearTimeout(straz);
    postep(0);
    przewinDo(doOkl ? 0 : T0(), natychmiast ? 0 : ODJAZD, () => {
      ustawStan(doOkl);
      cichoDo = teraz() + CISZA;
      poprzY = window.scrollY;
    });
  }
  const wroc = () => {
    postep(0);
    przewinDo(naOkl ? 0 : T0(), POWROT);
  };
  const koniec = (d: number) => (d >= Tp() ? jedz(!naOkl) : wroc());

  /* ---------------------------------------------------------------- kółko i gładzik */
  // Czy zdarzenie przewinie najpierw coś wewnątrz (np. przewijany element).
  function przewijaWewnatrz(el: EventTarget | null, dy: number): boolean {
    for (let n = el instanceof Element ? el : null; n && n !== document.body && n !== html; n = n.parentElement) {
      if (n.scrollHeight <= n.clientHeight + 1) continue;
      const o = getComputedStyle(n).overflowY;
      if (o !== 'auto' && o !== 'scroll') continue;
      if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
    }
    return false;
  }

  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.defaultPrevented || !czynny() || menuOtwarte()) return; // Ctrl + kółko = powiększanie
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (dy === 0) return;
      const t = teraz();
      if (jedzie || ruch?.aktywny || t < cichoDo) {
        e.preventDefault();
        if (!ruch?.aktywny) cichoDo = t + CISZA;
        return;
      }
      if (przewijaWewnatrz(e.target, dy)) return;
      if (!kolko) {
        if (naOkl) {
          if (dy < 0) return; // okładka to góra strony
        } else {
          if (dy > 0) return; // treść w dół – zwykle
          const y = window.scrollY;
          const t0 = T0();
          if (y > t0 + 1) {
            // przewijanie treści w górę zatrzymuje się na górze treści; dalej – nowy ruch kółka
            if (y + dy < t0) {
              e.preventDefault();
              przewin(t0);
              cichoDo = t + CISZA;
            }
            return;
          }
        }
      }
      e.preventDefault();
      clearTimeout(straz);
      kolko ??= { d: 0, t: 0 };
      kolko.d = Math.max(0, kolko.d + (naOkl ? dy : -dy));
      clearTimeout(kolko.t);
      if (kolko.d >= Tp()) {
        jedz(!naOkl);
        return;
      }
      przesun(kolko.d);
      kolko.t = window.setTimeout(() => {
        const d = kolko?.d ?? 0;
        kolko = null;
        koniec(d);
      }, KOLKO);
    },
    { passive: false },
  );

  /* ---------------------------------------------------------------- przeciąganie (mysz, palec) */
  // Tylko na okładce: przeciągnięcie w górę o więcej niż 6 px przesuwa widok, puszczenie rozstrzyga próg.
  // Z treści na okładkę palec przewija zwyczajnie (rozstrzyga spoczynek), a mysz zaznacza tekst.
  okl.addEventListener('pointerdown', (e) => {
    if (!czynny() || !naOkl || jedzie || kolko || ruch || !e.isPrimary || e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    ruch = { id: e.pointerId, y0: e.clientY, d: 0, aktywny: false };
  });
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') wcisniety = true;
    // drugi palec – szczypanie: ruch się nie liczy
    if (ruch && e.pointerId !== ruch.id) {
      const { aktywny } = ruch;
      ruch = null;
      okl.classList.remove('ciagnie');
      if (aktywny) wroc();
    }
  });
  okl.addEventListener('pointermove', (e) => {
    if (!ruch || e.pointerId !== ruch.id) return;
    const dy = ruch.y0 - e.clientY; // w górę – w stronę treści
    if (!ruch.aktywny) {
      if (Math.abs(dy) < 6) return;
      if (dy < 0) {
        ruch = null; // w dół na okładce nic nie ma
        return;
      }
      ruch.aktywny = true;
      clearTimeout(straz);
      okl.setPointerCapture(e.pointerId);
      okl.classList.add('ciagnie');
      window.getSelection()?.removeAllRanges();
    }
    ruch.d = Math.max(0, dy);
    przesun(ruch.d);
  });
  const puszczenie = (e: PointerEvent, anulowane: boolean) => {
    if (e.pointerType === 'mouse' && wcisniety) {
      wcisniety = false;
      zaplanujSpoczynek();
    }
    if (!ruch || e.pointerId !== ruch.id) return;
    const { aktywny, d } = ruch;
    ruch = null;
    okl.classList.remove('ciagnie');
    if (!aktywny) return;
    if (anulowane) {
      wroc();
      return;
    }
    tlumKlik = true; // puszczenie na odnośniku nie jest kliknięciem
    window.setTimeout(() => (tlumKlik = false), 0);
    koniec(d);
  };
  window.addEventListener('pointerup', (e) => puszczenie(e, false));
  window.addEventListener('pointercancel', (e) => puszczenie(e, true));
  okl.addEventListener(
    'click',
    (e) => {
      if (!tlumKlik) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  okl.addEventListener('dragstart', (e) => {
    if (ruch) e.preventDefault(); // przeciąganie zdjęcia albo odnośnika zamiast przesuwania okładki
  });

  /* ---------------------------------------------------------------- klawisze */
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !czynny() || menuOtwarte()) return;
    const k = e.key;
    const dol = k === 'PageDown' || k === 'ArrowDown' || (k === ' ' && !e.shiftKey);
    const gora = k === 'PageUp' || k === 'ArrowUp' || (k === ' ' && e.shiftKey);
    if (!dol && !gora && k !== 'Home') return;
    const t = e.target instanceof Element ? e.target : null;
    if (t?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="listbox"], [role="menu"], [role="tablist"], [role="grid"]')) return;
    if (k === ' ' && t?.closest('button, summary, [role="button"]')) return; // spacja naciska przycisk
    if (jedzie || ruch?.aktywny) {
      e.preventDefault();
      return;
    }
    if (naOkl) {
      if (dol) {
        e.preventDefault();
        jedz(false);
      }
    } else if (k === 'Home' || (gora && window.scrollY <= T0() + 1)) {
      e.preventDefault();
      jedz(true);
    } else if (gora) {
      klawiszT = teraz(); // przewijanie treści w górę zatrzyma się na górze treści
    }
  });

  /* ---------------------------------------------------------------- „↓ O wydarzeniu” */
  okl.querySelector<HTMLAnchorElement>('[data-dalej]')?.addEventListener('click', (e) => {
    if (e.defaultPrevented || !czynny()) return; // bez progu – zwykła kotwica
    e.preventDefault();
    if (!jedzie) jedz(false);
    naglowekCelu.focus({ preventScroll: true });
  });

  /* ---------------------------------------------------------------- fokus */
  // Tab (albo czytnik) z okładki do treści i z powrotem – skok bez animacji. Pasek stoi w obu stanach.
  document.addEventListener('focusin', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t || !czynny() || jedzie || ruch?.aktywny || t.closest('.pasek, [data-menu]') || !t.closest('#tresc, footer') || t.id === 'tresc') return;
    const wOkl = okl.contains(t);
    if (wOkl === naOkl) return;
    requestAnimationFrame(() => {
      if (jedzie || wOkl === naOkl) return;
      if (wOkl) {
        jedz(true, true);
        return;
      }
      if (window.scrollY < T0() - 1) jedz(false, true);
      else ustawStan(false);
      const r = t.getBoundingClientRect();
      if (r.bottom > window.innerHeight) t.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  });

  /* ---------------------------------------------------------------- przewinięcie „z zewnątrz” */
  function wSpoczynku() {
    if (!czynny() || jedzie || kolko || ruch || palce || wcisniety || menuOtwarte()) return;
    const y = window.scrollY;
    const t0 = T0();
    if (naOkl) {
      if (y <= 1) return;
      if (y < Tp()) wroc();
      else if (y < t0 - 1) jedz(false);
      else ustawStan(false); // głębiej niż góra treści (szukanie, kotwica) – położenie zostaje
    } else {
      if (y >= t0 - 1) return;
      if (t0 - y >= Tp()) jedz(true);
      else przewinDo(t0, POWROT);
    }
  }
  function zaplanujSpoczynek() {
    clearTimeout(straz);
    straz = window.setTimeout(wSpoczynku, SPOCZYNEK);
  }

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const t = teraz();
      const ciagle = t - poprzT < 120 || t - klawiszT < 400;
      const py = poprzY;
      poprzY = y;
      poprzT = t;
      if (!czynny() || jedzie || kolko || ruch?.aktywny) return;
      // rozpęd (palec już puścił) albo PageUp z treści – stop na górze treści
      if (!naOkl && !palce && !wcisniety && ciagle) {
        const t0 = T0();
        if (py >= t0 - 1 && y < t0 - 1) {
          przewin(t0);
          poprzY = t0;
          cichoDo = t + CISZA;
          return;
        }
      }
      zaplanujSpoczynek();
    },
    { passive: true },
  );
  window.addEventListener(
    'touchstart',
    (e) => {
      palce = e.touches.length;
      clearTimeout(straz);
    },
    { passive: true },
  );
  const koniecDotyku = (e: TouchEvent) => {
    palce = e.touches.length;
    if (!palce) zaplanujSpoczynek();
  };
  window.addEventListener('touchend', koniecDotyku, { passive: true });
  window.addEventListener('touchcancel', koniecDotyku, { passive: true });

  /* ---------------------------------------------------------------- stan po wejściu, powrocie i zmianie okna */
  function synchronizuj() {
    if (jedzie || kolko || ruch) return;
    const y = window.scrollY;
    if (y >= T0() - 1 && y > 1) ustawStan(false);
    else {
      ustawStan(true);
      if (y > 1) zaplanujSpoczynek();
    }
  }
  window.addEventListener('pageshow', synchronizuj);
  // Poprawka położenia tylko wtedy, gdy góra treści naprawdę się przesunęła (zmiana rozmiaru okna).
  let ostatnieT0 = T0();
  window.addEventListener('resize', () => {
    html.classList.toggle('na-okladce', naOkl && czynny());
    const t0 = T0();
    if (Math.abs(t0 - ostatnieT0) < 1) return;
    ostatnieT0 = t0;
    zaplanujSpoczynek();
  });
  synchronizuj();
}
