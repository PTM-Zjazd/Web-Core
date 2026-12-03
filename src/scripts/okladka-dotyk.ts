/**
 * Okładka strony głównej na urządzeniach dotykowych (telefon, tablet: hover: none i pointer: coarse).
 * Mechanika jak w IM UWr (Budowa/v5/wzory-im-uwr/przejazd.ts): palec nie przewija okna, tylko przesuwa
 * transformem okładkę i sekcję pod nią; po dojeździe okładka znika z układu (html.bez-okladki) i dalej
 * strona przewija się zupełnie zwyczajnie. Okno nie jest przewijane skryptem w trakcie gestu ani po nim,
 * więc nic nie walczy z rozpędem palca i z paskiem adresu.
 * Przesuwane są tylko sekcje, które w trakcie ruchu mogą się pojawić na ekranie (okładka, „O wydarzeniu”,
 * na niskim ekranie także następna – .okl-ruchome), nie cały <main>: Firefox płynnie przesuwa tylko
 * warstwy niewiele większe od ekranu, a <main> strony głównej ma kilka ekranów. Na czas ruchu mapa nieba
 * stoi (glowna.css), bo jej obrót Firefox liczy w tym samym wątku, który prowadzi okładkę za palcem.
 *
 * - Z okładki do treści: palec w górę na okładce albo na pasku przesuwa treść z oporem 0,55 (za progiem
 *   połowa oporu), strzałka jaśnieje i podjeżdża (--postep). Próg: 1/3 wysokości okna drogi palca.
 *   Puszczenie za progiem – dojazd (400 ms) do „O wydarzeniu” pod paskiem, przed progiem – powrót (300 ms).
 *   Nigdy nie zatrzymuje się w połowie.
 * - Z góry treści na okładkę „na tej samej zasadzie”: na samej górze strony palec w dół wysuwa okładkę
 *   z góry (okładka wraca do układu nad treścią, a treść jest przesunięta transformem tak, że widok się
 *   nie zmienia). Za progiem okładka dojeżdża na cały ekran, przed progiem chowa się z powrotem.
 *   Na górze strony overscroll-behavior: none (glowna.css) – bez gumki iOS i bez „przeciągnij, by
 *   odświeżyć”, więc przeglądarka nie przewija niczego równolegle.
 * - „↓ O wydarzeniu” – dojazd od razu. Przewinięcie „z zewnątrz” (szukanie w stronie, czytnik, klawiatura):
 *   w spoczynku od połowy drogi treść, wcześniej z powrotem na okładkę.
 * - Okładka nie mieści się w oknie (telefon w poziomie): bez progu, zwykłe przewijanie; okładka chowa się
 *   dopiero na krawędzi treści, w spoczynku.
 * - prefers-reduced-motion: przesunięcie za palcem zostaje, dojazd i powrót bez animacji.
 * Wysokości okładki (glowna.css): 100lvh, zawartość w 100svh, więc pasek adresu niczego nie przesuwa.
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
  let ciag: { y0: number; d: number; wGore: boolean; ruszyl: boolean } | null = null;
  let D = 0; // droga treści (px) w bieżącym ruchu: od okładki do „O wydarzeniu” pod paskiem
  let miesciSie = true; // ostatni pomiar czynny(), gdy okładka była w układzie
  let straz = 0;
  let ruchome: HTMLElement[] = []; // sekcje przesuwane w bieżącym ruchu

  /** Górna krawędź w układzie strony – bez transformów (offsetTop je pomija). */
  const krawedz = (el: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };
  const wysPaska = () => pasek?.offsetHeight ?? 0;
  const Tp = () => PROG * window.innerHeight;
  /** Okładka mieści się w oknie (strzałka „↓ O wydarzeniu” jest widoczna) – tylko wtedy jest próg. */
  const czynny = () => {
    if (schowana) return miesciSie;
    miesciSie = !dalej || krawedz(dalej) + dalej.offsetHeight <= window.innerHeight + 1;
    return miesciSie;
  };
  const menuOtwarte = () => !!document.querySelector('[data-menu].otwarta');
  const efekt = (d: number) => {
    const p = Tp();
    const e = d <= p ? d * OPOR : p * OPOR + (d - p) * OPOR * 0.5;
    return Math.min(e, D);
  };

  const ustawKlasy = () => html.classList.toggle('na-okladce', !schowana && czynny());
  /** --postep na samej strzałce: zmiana na całej okładce przeliczałaby co klatkę styl całej mapy nieba. */
  const postep = (d: number) => {
    (dalej ?? okl).style.setProperty('--postep', Math.max(0, Math.min(1, d / Tp())).toFixed(3));
    okl.classList.toggle('za-progiem', d >= Tp());
  };

  /**
   * Początek ruchu: sekcje, które mogą się pojawić na ekranie aż do dojazdu (góra w układzie wyżej niż dół
   * okna z „O wydarzeniu” pod paskiem), dostają .okl-ruchome – własną warstwę (will-change) i stojącą mapę nieba.
   */
  function przygotuj() {
    if (ruchome.length) return;
    const dol = krawedz(cel) + window.innerHeight;
    ruchome = [...tresc.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.getClientRects().length > 0 && krawedz(el) < dol,
    );
    for (const el of ruchome) el.classList.add('okl-ruchome');
  }
  /** Koniec ruchu: bez transformu i bez osobnych warstw. */
  function zwolnij() {
    for (const el of ruchome) {
      el.style.transform = '';
      el.classList.remove('okl-ruchome');
    }
    ruchome = [];
  }
  const przesun = (px: number) => {
    const t = px ? `translateY(${px.toFixed(1)}px)` : '';
    for (const el of ruchome) el.style.transform = t;
  };

  /** Dojście transformem (przejście CSS, html.okl-jedzie), zapasowo zegar. */
  function dojedz(px: number, ms: number, potem: () => void) {
    if (BEZ_RUCHU.matches || ms <= 0) {
      przesun(px);
      potem();
      return;
    }
    animacja = true;
    const pierwsza = ruchome[0];
    html.style.setProperty('--okl-czas', `${ms}ms`);
    void pierwsza?.offsetWidth; // styl bieżącego położenia, zanim zmieni się wartość – przejście rusza stąd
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

  /**
   * Okładka znika z układu – w tej samej klatce bez transformu i z przewinięciem, które zostawia
   * „O wydarzeniu” dokładnie tam, gdzie było na ekranie. Nic nie skacze.
   */
  function schowaj() {
    const top = cel.getBoundingClientRect().top;
    czynny();
    html.classList.add('bez-okladki');
    zwolnij();
    postep(0);
    schowana = true;
    window.scrollTo({ top: Math.max(0, krawedz(cel) - top), behavior: 'instant' });
    ustawKlasy();
  }
  /** Okładka wraca do układu nad treścią; treść przesunięta w górę tak, że widok się nie zmienia. */
  function wysun() {
    const top = cel.getBoundingClientRect().top;
    html.classList.remove('bez-okladki');
    schowana = false;
    D = Math.max(0, krawedz(cel) - window.scrollY - top);
    przygotuj();
    przesun(-D);
  }
  const naOkladke = () =>
    dojedz(0, ODJAZD, () => {
      zwolnij();
      postep(0);
      ustawKlasy();
    });
  const doTresci = (ms = ODJAZD) => dojedz(-D, ms, schowaj);
  const wrocNaOkladke = () =>
    dojedz(0, POWROT, () => {
      zwolnij();
      postep(0);
      ustawKlasy();
    });
  const wrocDoTresci = () => dojedz(-D, POWROT, schowaj);

  /* ---------------------------------------------------------------- palec */
  function anuluj() {
    if (!ciag) return;
    const { wGore, ruszyl } = ciag;
    ciag = null;
    if (!ruszyl) {
      zwolnij();
      return;
    }
    if (wGore) wrocDoTresci();
    else wrocNaOkladke();
  }

  window.addEventListener(
    'touchstart',
    (e) => {
      if (ciag && e.touches.length > 1) {
        anuluj(); // drugi palec – szczypanie
        return;
      }
      if (animacja || menuOtwarte() || e.touches.length !== 1 || window.scrollY > 1) return;
      const t = e.target instanceof Element ? e.target : null;
      const dotyk = e.touches[0];
      if (!t || !dotyk || t.closest('[data-menu], input, textarea, select, [contenteditable]')) return;
      if (!schowana) {
        if (!czynny() || !t.closest('[data-okladka], .pasek')) return;
        D = Math.max(0, cel.getBoundingClientRect().top - wysPaska());
        ciag = { y0: dotyk.clientY, d: 0, wGore: false, ruszyl: false };
        przygotuj(); // warstwy gotowe, zanim palec ruszy
      } else if (miesciSie) {
        ciag = { y0: dotyk.clientY, d: 0, wGore: true, ruszyl: false };
      }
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
      const dy = dotyk.clientY - ciag.y0; // > 0: palec w dół
      if (ciag.wGore) {
        if (!ciag.ruszyl) {
          if (dy < -2) {
            ciag = null; // palec w górę na treści – zwykłe przewijanie
            return;
          }
          if (dy <= 2) return;
          if (window.scrollY > 1) {
            ciag = null;
            return;
          }
          wysun();
          ciag.ruszyl = true;
        } else if (window.scrollY > 1) {
          // przeglądarka jednak przewinęła (palec zawrócił) – okładka znika bez ruchu widoku, dalej zwyczajnie
          ciag = null;
          schowaj();
          return;
        }
        ciag.d = Math.max(0, dy);
        przesun(-D + efekt(ciag.d));
        postep(ciag.d);
      } else {
        const d = Math.max(0, -dy);
        if (!ciag.ruszyl && d <= 2) return;
        ciag.ruszyl = true;
        ciag.d = d;
        przesun(-efekt(d));
        postep(d);
      }
    },
    { passive: true },
  );

  window.addEventListener(
    'touchend',
    () => {
      if (!ciag) return;
      const { d, wGore, ruszyl } = ciag;
      ciag = null;
      if (!ruszyl) {
        zwolnij();
        return;
      }
      if (wGore) {
        if (d >= Tp()) naOkladke();
        else wrocDoTresci();
      } else if (d >= Tp()) doTresci();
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
