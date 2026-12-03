/**
 * Mapa nieba na stronie głównej (frontend v5): tylko najechanie i fokus – rysunek, obrót i odnośniki
 * działają bez JavaScriptu (src/lib/niebo.ts, glowna.css).
 *
 * Najechanie myszą (okno ≥ 700 px) na gwiazdozbiór działu, jego podpis albo pozycję działu w menu
 * paska – i fokus z klawiatury na gwiazdozbiorze – wyróżnia dział: gwiazdozbiór się powiększa,
 * reszta mapy przygasa, w miejscu dziedziny pojawia się „Program →” z nazwą gwiazdozbioru, pozycja
 * w menu dostaje podkreślenie, a mapa przestaje się obracać (klasa .jest-wyroz na <svg>).
 * Elementy jednego działu łączy atrybut data-dzial-niebo.
 */
const svg = document.querySelector<SVGSVGElement>('[data-niebo]');

if (svg) {
  const SZEROKI = matchMedia('(min-width: 700px)');
  /** Źródła wyróżnienia (najechane albo z fokusem) i ich dział – ostatnie wygrywa. */
  const zrodla = new Map<Element, string>();
  let biezacy: string | null = null;

  const ustaw = (dzial: string, tak: boolean) => {
    for (const e of document.querySelectorAll(`[data-dzial-niebo="${dzial}"]`)) e.classList.toggle('wyroz', tak);
  };
  const odswiez = () => {
    const dzial = [...zrodla.values()].pop() ?? null;
    if (dzial === biezacy) return;
    if (biezacy) ustaw(biezacy, false);
    biezacy = dzial;
    if (dzial) ustaw(dzial, true);
    svg.classList.toggle('jest-wyroz', dzial !== null);
  };
  const wlacz = (zrodlo: Element, dzial: string | undefined) => {
    if (!dzial) return;
    zrodla.set(zrodlo, dzial);
    odswiez();
  };
  const wylacz = (zrodlo: Element) => {
    if (zrodla.delete(zrodlo)) odswiez();
  };

  const najechanie = (el: HTMLElement | SVGElement) => {
    el.addEventListener('pointerenter', (e) => {
      if ((e as PointerEvent).pointerType !== 'mouse' || !SZEROKI.matches) return;
      wlacz(el, el.dataset.dzialNiebo);
    });
    el.addEventListener('pointerleave', () => wylacz(el));
  };
  svg.querySelectorAll<SVGElement>('.gwz--dzial, .podpis--dzial').forEach(najechanie);
  document.querySelectorAll<HTMLElement>('.pasek [data-dzial-niebo]').forEach(najechanie);

  // Fokus z klawiatury na odnośniku gwiazdozbioru (i na pozycji menu) daje to samo co najechanie.
  const fokus = (e: FocusEvent, tak: boolean) => {
    const cel = e.target instanceof Element ? e.target : null;
    const zrodlo = cel?.closest('.gwz-odn') ?? cel?.closest('.pasek [data-dzial-niebo]');
    if (!zrodlo) return;
    const dzial = zrodlo instanceof HTMLElement ? zrodlo.dataset.dzialNiebo : zrodlo.querySelector<SVGElement>('[data-dzial-niebo]')?.dataset.dzialNiebo;
    if (tak) wlacz(zrodlo, dzial);
    else wylacz(zrodlo);
  };
  document.addEventListener('focusin', (e) => fokus(e, true));
  document.addEventListener('focusout', (e) => fokus(e, false));

  // Węższe okno albo dotyk: bez wyróżnienia.
  SZEROKI.addEventListener('change', () => {
    if (SZEROKI.matches) return;
    zrodla.clear();
    odswiez();
  });
}
