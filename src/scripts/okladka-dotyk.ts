/**
 * Okładka strony głównej na urządzeniach dotykowych (telefon, tablet: hover: none i pointer: coarse).
 * Próg jak w IM UWr (Budowa/v5/wzory-im-uwr/przejazd.ts); okno nie jest przewijane skryptem w trakcie
 * gestu ani po nim, więc nic nie walczy z rozpędem palca i z paskiem adresu.
 *
 * - Palec w górę na okładce albo na pasku przesuwa samą okładkę: jej zawartość przewija się w środku
 *   (.okl ma na dotyku własne przewijanie, scrollTop ze skryptu), a spod niej wychodzi ciemne przedłużenie
 *   okładki (.okl__przedluzenie, glowna.css). „O wydarzeniu” stoi i nie jest widoczne. Opór 0,55 (za
 *   progiem połowa oporu). Próg: 1/3 wysokości okna drogi palca.
 * - Puszczenie za progiem – „O wydarzeniu” się odpala: okładka i sekcja pod nią dojeżdżają (400 ms, przejście
 *   transformu jak po „↓ O wydarzeniu”) aż „O wydarzeniu” stanie pod paskiem; potem okładka znika z układu
 *   (html.bez-okladki) i strona przewija się zupełnie zwyczajnie. Przed progiem – okładka wraca (300 ms).
 *   Nigdy nie zatrzymuje się w połowie.
 * - Z treści na okładkę przewijaniem się nie wraca (jak w IM): przewijanie w górę kończy się na górze
 *   „O wydarzeniu”. Logo (w pasku i w menu) – jak w IM – przywraca okładkę w tym samym dokumencie: okładka
 *   zjeżdża z góry tym samym przejściem co dojazd (400 ms), strona nie wczytuje się od nowa. Nowy dokument
 *   w tej samej karcie (Firefox) przez pierwsze sekundy sprząta poprzedni, a ruch palca liczy się w wątku
 *   głównym – po takim powrocie okładka rwała. Odświeżenie strony zostawia położenie przeglądarce.
 * - „↓ O wydarzeniu” – dojazd od razu. Przewinięcie „z zewnątrz” (szukanie w stronie, czytnik, klawiatura):
 *   w spoczynku od połowy drogi treść, wcześniej z powrotem na okładkę.
 * - Okładka nie mieści się w oknie (telefon w poziomie): bez progu, zwykłe przewijanie; okładka chowa się
 *   dopiero na krawędzi treści, w spoczynku.
 * - prefers-reduced-motion: przesunięcie za palcem zostaje, dojazd i powrót bez animacji.
 *
 * Płynność (Firefox): w ruchu palca nie zmienia się żaden styl – tylko przewinięcie okładki, które
 * przeglądarka przesuwa bez przerysowywania (transform z palca kazał Firefoksowi rysować całą okładkę z mapą
 * nieba w każdej klatce). Strzałka jaśnieje przejściem na początku ruchu i obraca grot za progiem. Od
 * dotknięcia do końca jazdy (html.okl-ruch, .okl-ruchome): mapa nieba stoi, pasek bez rozmycia tła,
 * okładka i „O wydarzeniu” mają własne warstwy, a „O wydarzeniu” jest przycięte do wysokości okna
 * (.okl-przyciete) – Firefox prowadzi dojazd w wątku kompozytora tylko dla warstw nie większych niż
 * ok. 1,125 okna. Wysokości okładki (glowna.css): 100lvh, zawartość w 100svh. Mapa nieba na telefonie
 * to gotowy obraz bez mix-blend-mode i maski CSS (glowna.css, .okl__niebo-obraz) – z nimi Firefox rwał
 * nawet przy przewijaniu okładki (testy na telefonie, grudzień 2026).
 */
export function okladkaDotyk(okl: HTMLElement, cel: HTMLElement): void {
  const html = document.documentElement;
  const tresc = okl.parentElement ?? document.body;
  const pasek = document.querySelector<HTMLElement>('.pasek');
  const dalej = okl.querySelector<HTMLElement>('[data-dalej]');
  const naglowekCelu = cel.querySelector<HTMLElement>('h2[tabindex]') ?? cel;
  const BEZ_RUCHU = matchMedia('(prefers-reduced-motion: reduce)');
  const PROG = 1 / 3; // drogi palca, × wysokość okna
  const OPOR = 0.55;
  const ODJAZD = 400; // ms
  const POWROT = 300; // ms
  const SPOCZYNEK = 150; // ms bez przewijania

  let schowana = html.classList.contains('bez-okladki');
  let animacja = false;
  let ciag: { y0: number; d: number; ruszyl: boolean; zaProgiem: boolean } | null = null;
  let D = 0; // droga (px) dojazdu: od okładki do „O wydarzeniu” pod paskiem
  let straz = 0;
  let ruchome: HTMLElement[] = []; // sekcje z własną warstwą w bieżącym ruchu

  /** Górna krawędź w układzie strony – bez transformów (offsetTop je pomija). */
  const krawedz = (el: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };
  const wysPaska = () => pasek?.offsetHeight ?? 0;
  const Tp = () => PROG * window.innerHeight;
  /** Okładka mieści się w oknie (strzałka „↓ O wydarzeniu” jest widoczna) – tylko wtedy jest próg. */
  const czynny = () => !dalej || krawedz(dalej) + dalej.offsetHeight <= window.innerHeight + 1;
  const menuOtwarte = () => !!document.querySelector('[data-menu].otwarta');
  const efekt = (d: number) => {
    const p = Tp();
    const e = d <= p ? d * OPOR : p * OPOR + (d - p) * OPOR * 0.5;
    return Math.min(e, D);
  };
  const wygladz = (p: number) => 1 - (1 - p) ** 3; // jak cubic-bezier(0.33, 1, 0.68, 1)

  const ustawKlasy = () => html.classList.toggle('na-okladce', !schowana && czynny());
  /** Strzałka: jaśnieje i podjeżdża, gdy palec rusza; za progiem obraca grot (przejścia w glowna.css). */
  const strzalka = (ciagnie: boolean, zaProgiem: boolean) => {
    dalej?.classList.toggle('ciagnie', ciagnie);
    dalej?.classList.toggle('za-progiem', zaProgiem);
  };

  /**
   * Początek ruchu: mapa nieba stoi, pasek bez rozmycia (html.okl-ruch); sekcje, które mogą się pojawić
   * na ekranie aż do dojazdu (góra w układzie wyżej niż dół okna z „O wydarzeniu” pod paskiem), dostają
   * .okl-ruchome – własną warstwę gotową na dojazd. Sekcja sięgająca niżej jest przycięta do tego dołu
   * (.okl-przyciete), więc żadna warstwa nie jest większa od okna. Dalsze sekcje nie są w tym czasie
   * widoczne, więc ich przesunięcie w układzie niczego nie zmienia na ekranie.
   */
  function przygotuj() {
    html.classList.add('okl-ruch');
    if (ruchome.length) return;
    const dol = krawedz(cel) + window.innerHeight;
    for (const el of tresc.children) {
      if (!(el instanceof HTMLElement) || !el.getClientRects().length) continue;
      const gora = krawedz(el);
      if (gora >= dol) continue;
      ruchome.push(el);
      el.classList.add('okl-ruchome');
      if (el !== okl && gora + el.offsetHeight > dol) {
        el.style.height = `${Math.ceil(dol - gora)}px`;
        el.classList.add('okl-przyciete');
      }
    }
  }
  /** Koniec ruchu: bez transformu, bez przycięcia, bez osobnych warstw; mapa i rozmycie paska wracają. */
  function zwolnij() {
    for (const el of ruchome) {
      el.style.transform = '';
      el.style.height = '';
      el.classList.remove('okl-ruchome', 'okl-przyciete');
    }
    ruchome = [];
    strzalka(false, false);
    html.classList.remove('okl-ruch');
  }
  const przesun = (px: number) => {
    const t = px ? `translateY(${px.toFixed(1)}px)` : '';
    for (const el of ruchome) el.style.transform = t;
  };

  /**
   * Jazda ruchomych sekcji do przesunięcia px: przejście transformu (html.okl-jedzie), zapasowo zegar.
   * Styl bieżącego położenia liczy się przed zmianą wartości, więc przejście rusza z miejsca, w którym są.
   */
  function jedz(px: number, ms: number, potem: () => void) {
    animacja = true;
    const pierwsza = ruchome[0];
    html.style.setProperty('--okl-czas', `${ms}ms`);
    void pierwsza?.offsetWidth;
    html.classList.add('okl-jedzie');
    przesun(px);
    let zrobione = false;
    const skoncz = () => {
      if (zrobione) return;
      zrobione = true;
      pierwsza?.removeEventListener('transitionend', koniec);
      html.classList.remove('okl-jedzie');
      animacja = false;
      potem();
    };
    const koniec = (e: TransitionEvent) => {
      if (e.target === pierwsza && e.propertyName === 'transform') skoncz();
    };
    pierwsza?.addEventListener('transitionend', koniec);
    window.setTimeout(skoncz, ms + 120);
  }

  /** Dojazd do „O wydarzeniu”. */
  function doTresci() {
    if (BEZ_RUCHU.matches) schowaj();
    else jedz(-D, ODJAZD, schowaj);
  }

  /** Powrót na okładkę przed progiem: przewinięcie okładki z powrotem do zera (300 ms), zapasowo zegar. */
  function wrocNaOkladke() {
    const s0 = okl.scrollTop;
    strzalka(false, false);
    let zrobione = false;
    const skoncz = () => {
      if (zrobione) return;
      zrobione = true;
      okl.scrollTop = 0;
      animacja = false;
      zwolnij();
      ustawKlasy();
    };
    if (BEZ_RUCHU.matches || s0 <= 0) {
      skoncz();
      return;
    }
    animacja = true;
    const t0 = performance.now();
    const krok = (t: number) => {
      if (zrobione) return;
      const p = Math.min(1, Math.max(0, (t - t0) / POWROT));
      okl.scrollTop = s0 * (1 - wygladz(p));
      if (p < 1) requestAnimationFrame(krok);
      else skoncz();
    };
    requestAnimationFrame(krok);
    window.setTimeout(skoncz, POWROT + 300);
  }

  /**
   * Okładka znika z układu – w tej samej klatce bez transformu i z przewinięciem, które zostawia
   * „O wydarzeniu” dokładnie tam, gdzie było na ekranie. Nic nie skacze.
   */
  function schowaj() {
    const top = cel.getBoundingClientRect().top;
    okl.scrollTop = 0; // na następny raz (powrót „wstecz”); okładka i tak znika w tej klatce
    html.classList.add('bez-okladki', 'bez-wejscia'); // po powrocie tekst okładki nie wjeżdża drugi raz
    zwolnij();
    schowana = true;
    window.scrollTo({ top: Math.max(0, krawedz(cel) - top), behavior: 'instant' });
    ustawKlasy();
  }

  /**
   * Powrót na okładkę z treści (logo): na górę „O wydarzeniu” bez animacji, okładka wraca do układu
   * w tej samej klatce przesunięta w górę (na ekranie nic się nie zmienia), a potem zjeżdża razem
   * z „O wydarzeniu” – odwrotność dojazdu.
   */
  function naOkladke() {
    if (ciag || animacja) return;
    if (!schowana) {
      window.scrollTo({ top: 0, behavior: BEZ_RUCHU.matches ? 'instant' : 'smooth' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    html.classList.remove('bez-okladki');
    schowana = false;
    okl.scrollTop = 0;
    if (BEZ_RUCHU.matches) {
      ustawKlasy();
      return;
    }
    D = Math.max(0, cel.getBoundingClientRect().top - wysPaska());
    przygotuj();
    przesun(-D);
    jedz(0, ODJAZD, () => {
      zwolnij();
      ustawKlasy();
    });
  }

  /** Odnośnik do tej samej strony (logo): bez hasha, ten sam adres, zwykłe kliknięcie. */
  const doTejStrony = (a: HTMLAnchorElement, e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
    const u = new URL(a.href, location.href);
    const sciezka = (p: string) => p.replace(/\/(index\.html)?$/, '');
    return (
      u.origin === location.origin &&
      !u.hash &&
      u.search === location.search &&
      sciezka(u.pathname) === sciezka(location.pathname)
    );
  };
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (e.defaultPrevented || !(a instanceof HTMLAnchorElement) || !doTejStrony(a, e)) return;
    e.preventDefault();
    if (menuOtwarte()) document.querySelector<HTMLElement>('[data-menu-zamknij]')?.click();
    // adres jak po wejściu przez logo – bez #o-wydarzeniu, więc odświeżenie pokaże okładkę
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    naOkladke();
  });

  /* ---------------------------------------------------------------- palec */
  function anuluj() {
    if (!ciag) return;
    const { ruszyl } = ciag;
    ciag = null;
    if (ruszyl) wrocNaOkladke();
    else zwolnij();
  }

  window.addEventListener(
    'touchstart',
    (e) => {
      if (ciag && e.touches.length > 1) {
        anuluj(); // drugi palec – szczypanie
        return;
      }
      if (schowana || animacja || menuOtwarte() || e.touches.length !== 1 || window.scrollY > 1) return;
      const t = e.target instanceof Element ? e.target : null;
      const dotyk = e.touches[0];
      if (!t || !dotyk || t.closest('[data-menu], input, textarea, select, [contenteditable]')) return;
      if (!t.closest('[data-okladka], .pasek') || !czynny()) return;
      ustawKlasy();
      D = Math.max(0, cel.getBoundingClientRect().top - wysPaska());
      ciag = { y0: dotyk.clientY, d: 0, ruszyl: false, zaProgiem: false };
      przygotuj(); // warstwy i zamrożone efekty gotowe, zanim palec ruszy
    },
    { passive: true },
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!ciag) return;
      const dotyk = e.touches[0];
      if (e.touches.length !== 1 || !dotyk) {
        anuluj();
        return;
      }
      const d = Math.max(0, ciag.y0 - dotyk.clientY); // droga palca w górę
      if (!ciag.ruszyl && d <= 2) return;
      ciag.d = d;
      okl.scrollTop = efekt(d); // jedyna zmiana w ruchu palca – bez zmian stylu
      const zaProgiem = d >= Tp();
      if (!ciag.ruszyl || zaProgiem !== ciag.zaProgiem) strzalka(true, zaProgiem);
      ciag.ruszyl = true;
      ciag.zaProgiem = zaProgiem;
    },
    { passive: true },
  );

  window.addEventListener(
    'touchend',
    () => {
      if (!ciag) return;
      const { d, ruszyl } = ciag;
      ciag = null;
      if (!ruszyl) zwolnij();
      else if (d >= Tp()) doTresci();
      else wrocNaOkladke();
    },
    { passive: true },
  );
  window.addEventListener('touchcancel', anuluj, { passive: true });

  /* ---------------------------------------------------------------- „↓ O wydarzeniu” */
  dalej?.addEventListener('click', (e) => {
    if (e.defaultPrevented || schowana || !czynny()) return; // bez progu – zwykła kotwica
    e.preventDefault();
    if (!animacja) {
      D = Math.max(0, cel.getBoundingClientRect().top - wysPaska());
      przygotuj();
      doTresci();
    }
    naglowekCelu.focus({ preventScroll: true });
  });

  /* ---------------------------------------------------------------- przewinięcie „z zewnątrz” */
  function wSpoczynku() {
    if (schowana || ciag || animacja || menuOtwarte()) return;
    const y = window.scrollY;
    if (y <= 1) return;
    const t0 = Math.max(0, krawedz(cel) - wysPaska());
    if (y >= t0 - 1) schowaj(); // głębiej niż góra treści (szukanie, kotwica) – położenie zostaje
    else if (!czynny()) return; // bez progu – zwykłe przewijanie przez okładkę
    else if (y >= t0 / 2) {
      window.scrollTo({ top: t0, behavior: 'instant' });
      schowaj();
    } else window.scrollTo({ top: 0, behavior: BEZ_RUCHU.matches ? 'instant' : 'smooth' });
  }
  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(straz);
      straz = window.setTimeout(wSpoczynku, SPOCZYNEK);
    },
    { passive: true },
  );

  /* ---------------------------------------------------------------- stan */
  const synchronizuj = () => {
    schowana = html.classList.contains('bez-okladki');
    if (!schowana && window.scrollY > 1) wSpoczynku();
    ustawKlasy();
  };
  window.addEventListener('pageshow', synchronizuj);
  window.addEventListener('resize', ustawKlasy);
  html.classList.add('okl-dotyk');
  synchronizuj();
}
