/**
 * Drobne pomocniki DOM panelu. Treść wyłącznie przez textContent i atrybuty – nigdy innerHTML.
 */
type Dziecko = Node | string | null | undefined | false;

/** Element z atrybutami i dziećmi; teksty jako węzły tekstowe. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  atrybuty: Record<string, string | number | boolean | undefined> = {},
  ...dzieci: Dziecko[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atrybuty)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'text') e.textContent = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const d of dzieci) {
    if (d === null || d === undefined || d === false) continue;
    e.append(typeof d === 'string' ? document.createTextNode(d) : d);
  }
  return e;
}

export const $ = <T extends Element = HTMLElement>(sel: string, w: ParentNode = document): T => {
  const e = w.querySelector<T>(sel);
  if (!e) throw new Error(`Brak elementu ${sel}`);
  return e;
};

export const $$ = <T extends Element = HTMLElement>(sel: string, w: ParentNode = document): T[] => [...w.querySelectorAll<T>(sel)];

/** Tekst z {klucz} podmienionymi na wartości. */
export const wstaw = (wzor: string, wartosci: Record<string, string | number>): string =>
  wzor.replace(/\{(\w+)\}/g, (c, k: string) => (k in wartosci ? String(wartosci[k]) : c));

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number): (...a: A) => void {
  let t = 0;
  return (...a: A) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...a), ms);
  };
}

/** Przycisk w trakcie żądania: wyłączony, z napisem „Zapisuję…”; null – z powrotem. */
export function zajety(przycisk: HTMLButtonElement, tekst: string | null): void {
  przycisk.dataset.etykieta ??= przycisk.textContent ?? '';
  przycisk.disabled = tekst !== null;
  przycisk.textContent = tekst ?? przycisk.dataset.etykieta;
  if (tekst === null) delete przycisk.dataset.etykieta;
}
